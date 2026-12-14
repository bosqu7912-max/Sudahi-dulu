import { describe, expect, it } from 'vitest'
import { defaultOperationsState } from './operations'
import { defaultEconomyState, sanitizeEconomyState, simulateEconomyDay, districtTrafficFactor, districtPurchasingPower, cardTrendMultiplier, recomputeMarketShare, seededRandom, RIVAL_SKUS, DISTRICT_IDS, setMultiplayerEconomyRivals } from './economy'
import { defaultEmpireState, sanitizeEmpireState, runEmpireDay } from './empire'
import { defaultMarketState, parseMarketSave, getCardMarketQuote } from './market'

const fresh = () => { const ops = defaultOperationsState(); return { ops, econ: defaultEconomyState(ops.rivals) } }
const run = (days: number, markup = 100) => { const f = fresh(); for (let d = 2; d <= days + 1; d++) simulateEconomyDay(f.econ, f.ops, d, markup); return f }

describe('Checkpoint 46 — rival economy', () => {
  it('gives every rival an independent financial book', () => {
    const { ops, econ } = fresh()
    expect(Object.keys(econ.books).sort()).toEqual(ops.rivals.map(r => r.id).sort())
    const a = econ.books['rival-neon'], b = econ.books['rival-void']
    expect(a).not.toBe(b)
    expect(a.districtId).not.toBe(b.districtId)
    for (const book of Object.values(econ.books)) { expect(book.cash).toBeGreaterThan(0); expect(book.racks).toBeGreaterThan(0); expect(book.capacity).toBe(book.racks * 12) }
  })
  it('is deterministic for the same history and does not double-run a day', () => {
    const a = run(30), b = run(30)
    expect(JSON.stringify(a.econ)).toBe(JSON.stringify(b.econ))
    const before = JSON.stringify(a.econ)
    expect(simulateEconomyDay(a.econ, a.ops, 31, 100)).toEqual([])
    expect(JSON.stringify(a.econ)).toBe(before)
  })
  it('keeps invariants over a long simulation (no NaN, no negative stock, bounded districts)', () => {
    const { ops, econ } = run(150)
    for (const book of Object.values(econ.books)) {
      expect(Number.isFinite(book.cash)).toBe(true)
      for (const k of RIVAL_SKUS) { expect(book.inventory[k]).toBeGreaterThanOrEqual(0) }
      expect(book.racks).toBeGreaterThanOrEqual(1); expect(book.pcs).toBeGreaterThanOrEqual(0)
      expect(book.pcClassMix.standard + book.pcClassMix.gaming + book.pcClassMix.premium).toBe(book.pcs)
    }
    for (const id of DISTRICT_IDS) { const d = econ.districts[id]; expect(d.demand).toBeGreaterThanOrEqual(.6); expect(d.demand).toBeLessThanOrEqual(1.6); expect(d.purchasingPower).toBeGreaterThanOrEqual(.6); expect(d.purchasingPower).toBeLessThanOrEqual(1.6) }
    const share = ops.rivals.reduce((n, r) => n + r.marketShare, 0)
    expect(share).toBeGreaterThanOrEqual(97); expect(share).toBeLessThanOrEqual(103)
  })
  it('lets healthy rivals expand by paying with their own cash', () => {
    const { econ } = run(60)
    const grown = Object.values(econ.books).some(b => b.racks > 4 || b.pcs > 3)
    expect(grown).toBe(true)
  })
  it('bankrupts a failing rival, zeroes its share and redistributes it to survivors', () => {
    const { ops, econ } = fresh()
    const victim = ops.rivals[1]
    econ.books[victim.id].cash = -900; econ.books[victim.id].lossStreak = 9
    simulateEconomyDay(econ, ops, 2, 100)
    expect(econ.books[victim.id].closed).toBe(true)
    expect(victim.closed).toBe(true); expect(victim.marketShare).toBe(0); expect(victim.lastMove).toBe('BANGKRUT')
    const others = ops.rivals.filter(r => !r.closed).reduce((n, r) => n + r.marketShare, 0)
    expect(others).toBeGreaterThanOrEqual(98)
  })
  it('replaces a long-closed rival with a new entrant', () => {
    const { ops, econ } = fresh()
    const victim = ops.rivals[0]; econ.books[victim.id].cash = -900; econ.books[victim.id].lossStreak = 9
    for (let d = 2; d <= 14; d++) simulateEconomyDay(econ, ops, d, 100)
    expect(ops.rivals.length).toBe(3)
    expect(ops.rivals.some(r => r.id.startsWith('rival-n'))).toBe(true)
    expect(econ.books[victim.id]).toBeUndefined()
  })
  it('simulates multiplayer competitors without advancing or replacing saved single-player rivals', () => {
    const { ops, econ } = fresh()
    const savedRivals = JSON.stringify(ops.rivals)
    const friend = { ...ops.rivals[0], id: 'friend-business-1', name: 'Friend Business' }
    setMultiplayerEconomyRivals([friend])
    try {
      simulateEconomyDay(econ, ops, 2, 100)
      expect(econ.books['friend-business-1']).toBeDefined()
      expect(JSON.stringify(ops.rivals)).toBe(savedRivals)
      expect(econ.history.at(-1)?.rivalsOpen).toBe(1)
    } finally {
      setMultiplayerEconomyRivals(null)
    }
  })
  it('makes undercutting the market hurt a rival footfall', () => {
    const a = run(10, 60), b = run(10, 160)
    const sum = (f: ReturnType<typeof run>) => f.ops.rivals.reduce((n, r) => n + f.econ.books[r.id].lifetimeRevenue, 0)
    expect(sum(a)).toBeLessThan(sum(b))
  })
})

describe('Checkpoint 46 — district economy AI', () => {
  it('exposes bounded traffic, purchasing power and card trends', () => {
    const { econ } = run(40)
    for (const id of DISTRICT_IDS) { expect(districtTrafficFactor(econ, id)).toBeGreaterThanOrEqual(.55); expect(districtTrafficFactor(econ, id)).toBeLessThanOrEqual(1.6); expect(districtPurchasingPower(econ, id)).toBeGreaterThanOrEqual(.55) }
    expect(cardTrendMultiplier(econ, 'Mythic')).toBeGreaterThanOrEqual(.6); expect(cardTrendMultiplier(econ, 'Unknown')).toBeGreaterThan(0)
  })
  it('applies dynamic events to demand and card prices', () => {
    const { econ } = fresh()
    const base = cardTrendMultiplier(econ, 'Mythic')
    econ.events.push({ id: 'mythic-rumor', label: 'x', districtId: null, remainingDays: 2, demand: .06, power: 0, flow: .04, trend: { Mythic: .16 } })
    expect(cardTrendMultiplier(econ, 'Mythic')).toBeGreaterThan(base)
    const t0 = districtTrafficFactor(fresh().econ)
    expect(districtTrafficFactor(econ)).toBeGreaterThan(t0)
  })
  it('generates and expires events and cycles through phases over time', () => {
    const { econ } = run(120)
    const phases = new Set(econ.history.map(h => h.phase))
    expect(phases.size).toBeGreaterThanOrEqual(2)
    expect(econ.events.length).toBeLessThanOrEqual(3)
    expect(econ.history.length).toBeLessThanOrEqual(30)
  })
  it('feeds the player card market quote', () => {
    const s = defaultMarketState(); const id = Object.keys(s.collection)[0]
    const base = getCardMarketQuote(s, id, 1_700_000_000_000)
    s.empire.economy.cardTrend.Common = 1.4; s.empire.economy.cardTrend.Uncommon = 1.4; s.empire.economy.cardTrend.Rare = 1.4; s.empire.economy.cardTrend.Epic = 1.4; s.empire.economy.cardTrend.Legendary = 1.4; s.empire.economy.cardTrend.Mythic = 1.4
    expect(getCardMarketQuote(s, id, 1_700_000_000_000).sell).toBeGreaterThanOrEqual(base.sell)
  })
})

describe('Checkpoint 46 — persistence and migration', () => {
  it('round-trips the economy through the market save', () => {
    const s = defaultMarketState()
    runEmpireDay(s.empire, { rivals: s.operations.rivals, day: 2 }, 100)
    s.operations.day = 2
    for (let d = 3; d <= 12; d++) simulateEconomyDay(s.empire.economy, s.operations, d, 100)
    const loaded = parseMarketSave(JSON.stringify(s))
    expect(loaded.empire.economy.lastDay).toBe(12)
    expect(loaded.empire.economy.books['rival-void'].cash).toBe(s.empire.economy.books['rival-void'].cash)
    expect(loaded.empire.economy.history.length).toBe(s.empire.economy.history.length)
  })
  it('migrates legacy saves that have no empire slice', () => {
    const s = defaultMarketState() as any; delete s.empire
    const loaded = parseMarketSave(JSON.stringify(s))
    expect(loaded.empire.version).toBe(1)
    expect(Object.keys(loaded.empire.economy.books).length).toBe(3)
  })
  it('does not impose the former arbitrary rack and PC gameplay caps', () => {
    const { ops } = fresh()
    const e = sanitizeEconomyState({ books: { 'rival-neon': { racks: 25, pcs: 30, pcClassMix: { standard: 10, gaming: 10, premium: 10 } } } }, ops.rivals)
    const b = e.books['rival-neon']
    expect(b.racks).toBe(25); expect(b.pcs).toBe(30)
    expect(b.capacity).toBe(25 * 12)
    expect(b.pcClassMix.standard + b.pcClassMix.gaming + b.pcClassMix.premium).toBe(30)
  })
  it('sanitizes malformed economy data', () => {
    const { ops } = fresh()
    const e = sanitizeEconomyState({ phase: 'chaos', districts: { 'neon-core': { demand: 99, purchasingPower: -5 } }, books: { 'rival-neon': { cash: 'x', racks: 9999, inventory: { starter: -4 } } }, events: [{ id: 'a', remainingDays: 'x' }] }, ops.rivals)
    expect(e.phase).toBe('stable'); expect(e.districts['neon-core'].demand).toBe(1.6); expect(e.districts['neon-core'].purchasingPower).toBe(.6)
    expect(e.books['rival-neon'].racks).toBe(9999); expect(e.books['rival-neon'].inventory.starter).toBe(0); expect(Number.isFinite(e.books['rival-neon'].cash)).toBe(true)
    const emp = sanitizeEmpireState('garbage', ops.rivals); expect(emp.economy.version).toBe(1); expect(emp.log).toEqual([])
  })
  it('seeded PRNG is stable', () => { const a = seededRandom('x'), b = seededRandom('x'); expect([a(), a(), a()]).toEqual([b(), b(), b()]) })
  it('market share recompute excludes closed rivals', () => {
    const { ops } = fresh(); ops.rivals[0].closed = true; recomputeMarketShare(ops.rivals)
    expect(ops.rivals[0].marketShare).toBe(0)
    expect(ops.rivals[1].marketShare + ops.rivals[2].marketShare).toBeGreaterThanOrEqual(98)
  })
  it('daily empire hook logs bankruptcies without touching player cash', () => {
    const s = defaultMarketState(); const cash = s.cash
    s.empire.economy.books['rival-arcade'].cash = -900; s.empire.economy.books['rival-arcade'].lossStreak = 9; s.operations.day = 2
    runEmpireDay(s.empire, s.operations, 100)
    expect(s.cash).toBe(cash)
    expect(s.empire.log.some(l => l.text.includes('bangkrut'))).toBe(true)
  })
})
