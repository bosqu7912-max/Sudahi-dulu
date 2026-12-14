// V4.0 Checkpoint 46 — District Economy AI + independent Rival Store economy.
// Pure, deterministic (seeded by day + id), offline and fully serialisable. No imports of runtime game code
// except card rarity names, so this module can be unit-tested without Three.js.
import { RARITIES, type Rarity } from './cards'
import type { OperationsState, RivalStore } from './operations'

export type DistrictId = 'neon-core' | 'data-docks' | 'chrome-heights' | 'undercity' | 'tech-bazaar'
export const DISTRICT_IDS: DistrictId[] = ['neon-core', 'data-docks', 'chrome-heights', 'undercity', 'tech-bazaar']
export const HOME_DISTRICT: DistrictId = 'neon-core'

export type EconomyPhase = 'boom' | 'stable' | 'recession'
export type DistrictEconomy = {
  id: DistrictId; name: string
  demand: number          // 0.6–1.6  appetite for cards/packs
  purchasingPower: number // 0.6–1.6  customer budget multiplier
  customerFlow: number    // 0.6–1.5  footfall multiplier
  priceLevel: number      // 0.8–1.3  prevailing price level
}
export type EconomyEvent = {
  id: string; label: string; districtId: DistrictId | null; remainingDays: number
  demand: number; power: number; flow: number; trend?: Partial<Record<Rarity, number>>
}
export type SkuId = 'starter' | 'basic' | 'advanced' | 'rare' | 'premium'
export const RIVAL_SKUS: SkuId[] = ['starter', 'basic', 'advanced', 'rare', 'premium']
/** Wholesale and retail baseline per SKU used by the rival simulation (mirrors the player's shop scale). */
export const RIVAL_SKU_PRICES: Record<SkuId, { wholesale: number; retail: number }> = {
  starter: { wholesale: 8, retail: 20 }, basic: { wholesale: 13, retail: 32 }, advanced: { wholesale: 22, retail: 55 },
  rare: { wholesale: 33, retail: 80 }, premium: { wholesale: 52, retail: 125 },
}
export const DISTRICT_RENT: Record<DistrictId, number> = { 'neon-core': 40, 'data-docks': 28, 'chrome-heights': 85, 'undercity': 20, 'tech-bazaar': 50 }
export const RIVAL_PC_CLASSES = { standard: { cost: 220, income: 1, power: 1 }, gaming: { cost: 500, income: 1.75, power: 1.6 }, premium: { cost: 1000, income: 2.8, power: 2.4 } } as const
export const RIVAL_RACK_COST = 120, RIVAL_RACK_CAPACITY = 12
let multiplayerRivals: RivalStore[] | null = null
export function setMultiplayerEconomyRivals(rivals: RivalStore[] | null): void {
  multiplayerRivals = rivals?.map(rival => ({ ...rival })) ?? null
}
// Defensive serialization ceiling only; this is not a gameplay/expansion cap. Rival growth is affordability-driven.
const RIVAL_SERIALIZATION_LIMIT = 9999

export type PriceStrategy = 'discount' | 'balanced' | 'premium'
export type PromoStrategy = 'none' | 'seasonal' | 'aggressive'
export type RivalBook = {
  id: string; districtId: DistrictId
  cash: number; inventory: Record<SkuId, number>
  racks: number; pcs: number; pcClassMix: { standard: number; gaming: number; premium: number }
  capacity: number                    // derived: racks * RIVAL_RACK_CAPACITY (stored for save inspection)
  revenueToday: number; expensesToday: number; lastNet: number
  lifetimeRevenue: number; lifetimeProfit: number
  lossStreak: number; profitStreak: number
  priceStrategy: PriceStrategy; promoStrategy: PromoStrategy
  bankruptcyRisk: number              // 0–100
  closed: boolean; closedDay: number
  foundedDay: number
}
export type EconomyState = {
  version: 1; lastDay: number; phase: EconomyPhase; phaseDaysLeft: number
  districts: Record<DistrictId, DistrictEconomy>
  cardTrend: Record<Rarity, number>   // 0.7–1.5
  events: EconomyEvent[]
  books: Record<string, RivalBook>
  history: Array<{ day: number; phase: EconomyPhase; avgDemand: number; avgPower: number; rivalsOpen: number }>
  entrantSerial: number
}

const clamp = (v: unknown, lo: number, hi: number, d: number): number => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d }
const int = (v: unknown, lo: number, hi: number, d: number): number => Math.floor(clamp(v, lo, hi, d))

/** Small deterministic PRNG (mulberry32) seeded from strings/numbers. */
export function seededRandom(seed: string | number): () => number {
  let h = 1779033703 ^ String(seed).length
  for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19) }
  let a = (h ^ (h >>> 16)) >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const DISTRICT_BASE: Record<DistrictId, Omit<DistrictEconomy, 'id'>> = {
  'neon-core': { name: 'Neon Core', demand: 1, purchasingPower: 1, customerFlow: 1, priceLevel: 1 },
  'data-docks': { name: 'Data Docks', demand: 1.12, purchasingPower: .84, customerFlow: 1.18, priceLevel: .92 },
  'chrome-heights': { name: 'Chrome Heights', demand: .9, purchasingPower: 1.36, customerFlow: .86, priceLevel: 1.16 },
  'undercity': { name: 'Undercity', demand: 1.05, purchasingPower: .8, customerFlow: 1.05, priceLevel: .9 },
  'tech-bazaar': { name: 'Tech Bazaar', demand: 1, purchasingPower: 1.1, customerFlow: 1.1, priceLevel: 1.04 },
}
const EVENT_POOL: Array<Omit<EconomyEvent, 'remainingDays'> & { days: number; anyDistrict?: boolean }> = [
  { id: 'collector-convention', label: 'Collector Convention', districtId: null, days: 3, demand: .12, power: .05, flow: .15, trend: { Rare: .1, Epic: .12, Legendary: .1 } },
  { id: 'power-outage', label: 'Blackout Wave', districtId: null, days: 2, demand: -.06, power: 0, flow: -.2, anyDistrict: true },
  { id: 'corporate-grant', label: 'Corporate Grant Wave', districtId: null, days: 4, demand: .04, power: .18, flow: .05, anyDistrict: true },
  { id: 'data-crash', label: 'Data Market Crash', districtId: null, days: 3, demand: -.14, power: -.12, flow: -.05, trend: { Epic: -.08, Legendary: -.1, Mythic: -.12 } },
  { id: 'tournament-hype', label: 'Tournament Hype', districtId: null, days: 3, demand: .1, power: .02, flow: .1, trend: { Uncommon: .06, Epic: .1 } },
  { id: 'crackdown', label: 'Cyber Police Crackdown', districtId: null, days: 2, demand: -.04, power: -.04, flow: -.16, anyDistrict: true },
  { id: 'mythic-rumor', label: 'Mythic Card Rumor', districtId: null, days: 3, demand: .06, power: 0, flow: .04, trend: { Mythic: .16, Legendary: .08 } },
]

export function defaultRivalBook(id: string, day = 1, districtId: DistrictId = HOME_DISTRICT, scale = 1): RivalBook {
  const racks = Math.max(2, Math.round(3 * scale)), pcs = Math.max(1, Math.round(2 * scale))
  const inventory = { starter: 14, basic: 12, advanced: 8, rare: 4, premium: 2 } as Record<SkuId, number>
  return {
    id, districtId, cash: Math.round(900 * scale), inventory, racks, pcs, pcClassMix: { standard: pcs, gaming: 0, premium: 0 },
    capacity: racks * RIVAL_RACK_CAPACITY, revenueToday: 0, expensesToday: 0, lastNet: 0, lifetimeRevenue: 0, lifetimeProfit: 0,
    lossStreak: 0, profitStreak: 0, priceStrategy: 'balanced', promoStrategy: 'seasonal', bankruptcyRisk: 5,
    closed: false, closedDay: 0, foundedDay: day,
  }
}
const RIVAL_PROFILES: Record<string, { district: DistrictId; scale: number; price: PriceStrategy; promo: PromoStrategy }> = {
  'rival-neon': { district: 'neon-core', scale: 1.15, price: 'balanced', promo: 'seasonal' },
  'rival-arcade': { district: 'data-docks', scale: 1, price: 'discount', promo: 'aggressive' },
  'rival-void': { district: 'chrome-heights', scale: 1.3, price: 'premium', promo: 'none' },
}

export function defaultEconomyState(rivals: RivalStore[] = []): EconomyState {
  const districts = Object.fromEntries(DISTRICT_IDS.map(id => [id, { id, ...DISTRICT_BASE[id] }])) as Record<DistrictId, DistrictEconomy>
  const books: Record<string, RivalBook> = {}
  for (const r of rivals) books[r.id] = bookForRival(r, 1)
  return {
    version: 1, lastDay: 1, phase: 'stable', phaseDaysLeft: 6, districts,
    cardTrend: Object.fromEntries(RARITIES.map(r => [r, 1])) as Record<Rarity, number>,
    events: [], books, history: [], entrantSerial: 0,
  }
}
function bookForRival(r: RivalStore, day: number): RivalBook {
  const p = RIVAL_PROFILES[r.id]
  const b = defaultRivalBook(r.id, day, p?.district ?? HOME_DISTRICT, p?.scale ?? 1)
  if (p) { b.priceStrategy = p.price; b.promoStrategy = p.promo }
  return b
}

export function sanitizeEconomyState(raw: unknown, rivals: RivalStore[] = []): EconomyState {
  const base = defaultEconomyState(rivals)
  if (!raw || typeof raw !== 'object') return base
  const x = raw as Partial<EconomyState> & Record<string, any>
  const districts = { ...base.districts }
  for (const id of DISTRICT_IDS) {
    const d = x.districts?.[id]
    if (d && typeof d === 'object') districts[id] = { id, name: DISTRICT_BASE[id].name, demand: clamp(d.demand, .6, 1.6, 1), purchasingPower: clamp(d.purchasingPower, .6, 1.6, 1), customerFlow: clamp(d.customerFlow, .6, 1.5, 1), priceLevel: clamp(d.priceLevel, .8, 1.3, 1) }
  }
  const cardTrend = { ...base.cardTrend }
  for (const r of RARITIES) cardTrend[r] = clamp(x.cardTrend?.[r], .7, 1.5, 1)
  const events: EconomyEvent[] = Array.isArray(x.events) ? x.events.slice(0, 6).filter((e: any) => e && typeof e.id === 'string').map((e: any) => ({
    id: String(e.id).slice(0, 32), label: String(e.label ?? e.id).slice(0, 48), districtId: DISTRICT_IDS.includes(e.districtId) ? e.districtId : null,
    remainingDays: int(e.remainingDays, 0, 30, 1), demand: clamp(e.demand, -.4, .4, 0), power: clamp(e.power, -.4, .4, 0), flow: clamp(e.flow, -.5, .5, 0),
    trend: e.trend && typeof e.trend === 'object' ? Object.fromEntries(RARITIES.filter(r => Number.isFinite(e.trend[r])).map(r => [r, clamp(e.trend[r], -.3, .3, 0)])) : undefined,
  })).filter(e => e.remainingDays > 0) : []
  const books: Record<string, RivalBook> = {}
  for (const r of rivals) books[r.id] = sanitizeBook(x.books?.[r.id], r.id, bookForRival(r, 1))
  return {
    version: 1, lastDay: int(x.lastDay, 1, 999999, 1), phase: (['boom', 'stable', 'recession'] as const).includes(x.phase as EconomyPhase) ? x.phase as EconomyPhase : 'stable',
    phaseDaysLeft: int(x.phaseDaysLeft, 0, 60, 6), districts, cardTrend, events, books,
    history: Array.isArray(x.history) ? x.history.slice(-30).map((h: any) => ({ day: int(h?.day, 1, 999999, 1), phase: (['boom', 'stable', 'recession'] as const).includes(h?.phase) ? h.phase : 'stable', avgDemand: clamp(h?.avgDemand, .5, 2, 1), avgPower: clamp(h?.avgPower, .5, 2, 1), rivalsOpen: int(h?.rivalsOpen, 0, 10, 0) })) : [],
    entrantSerial: int(x.entrantSerial, 0, 999, 0),
  }
}
function sanitizeBook(raw: any, id: string, fallback: RivalBook): RivalBook {
  if (!raw || typeof raw !== 'object') return fallback
  const racks = int(raw.racks, 1, RIVAL_SERIALIZATION_LIMIT, fallback.racks), pcs = int(raw.pcs, 0, RIVAL_SERIALIZATION_LIMIT, fallback.pcs)
  const inventory = {} as Record<SkuId, number>
  for (const k of RIVAL_SKUS) inventory[k] = int(raw.inventory?.[k], 0, 999, fallback.inventory[k])
  const mix = { standard: int(raw.pcClassMix?.standard, 0, RIVAL_SERIALIZATION_LIMIT, pcs), gaming: int(raw.pcClassMix?.gaming, 0, RIVAL_SERIALIZATION_LIMIT, 0), premium: int(raw.pcClassMix?.premium, 0, RIVAL_SERIALIZATION_LIMIT, 0) }
  if (mix.standard + mix.gaming + mix.premium !== pcs) { mix.gaming = Math.min(mix.gaming, pcs); mix.premium = Math.min(mix.premium, pcs - mix.gaming); mix.standard = pcs - mix.gaming - mix.premium }
  return {
    id, districtId: DISTRICT_IDS.includes(raw.districtId) ? raw.districtId : fallback.districtId, cash: Math.round(clamp(raw.cash, -99999, 9_999_999, fallback.cash)), inventory, racks, pcs, pcClassMix: mix,
    capacity: racks * RIVAL_RACK_CAPACITY, revenueToday: clamp(raw.revenueToday, 0, 9e7, 0), expensesToday: clamp(raw.expensesToday, 0, 9e7, 0), lastNet: clamp(raw.lastNet, -9e7, 9e7, 0),
    lifetimeRevenue: clamp(raw.lifetimeRevenue, 0, 9e9, 0), lifetimeProfit: clamp(raw.lifetimeProfit, -9e9, 9e9, 0), lossStreak: int(raw.lossStreak, 0, 9999, 0), profitStreak: int(raw.profitStreak, 0, 9999, 0),
    priceStrategy: (['discount', 'balanced', 'premium'] as const).includes(raw.priceStrategy) ? raw.priceStrategy : fallback.priceStrategy,
    promoStrategy: (['none', 'seasonal', 'aggressive'] as const).includes(raw.promoStrategy) ? raw.promoStrategy : fallback.promoStrategy,
    bankruptcyRisk: clamp(raw.bankruptcyRisk, 0, 100, 5), closed: raw.closed === true, closedDay: int(raw.closedDay, 0, 999999, 0), foundedDay: int(raw.foundedDay, 1, 999999, 1),
  }
}

// ---------- District economy queries used by the player's shop ----------
export function eventModifier(e: EconomyState, districtId: DistrictId): { demand: number; power: number; flow: number } {
  const m = { demand: 0, power: 0, flow: 0 }
  for (const ev of e.events) if (ev.remainingDays > 0 && (ev.districtId === null || ev.districtId === districtId)) { m.demand += ev.demand; m.power += ev.power; m.flow += ev.flow }
  return { demand: Math.max(-.4, Math.min(.4, m.demand)), power: Math.max(-.4, Math.min(.4, m.power)), flow: Math.max(-.5, Math.min(.5, m.flow)) }
}
/** Footfall multiplier for a district (bounded, deterministic from state). */
export function districtTrafficFactor(e: EconomyState, districtId: DistrictId = HOME_DISTRICT): number {
  const d = e.districts[districtId], m = eventModifier(e, districtId)
  return clamp(d.customerFlow * (1 + m.flow) * (.9 + .1 * d.demand), .55, 1.6, 1)
}
/** Customer budget multiplier for a district. */
export function districtPurchasingPower(e: EconomyState, districtId: DistrictId = HOME_DISTRICT): number {
  const d = e.districts[districtId], m = eventModifier(e, districtId)
  return clamp(d.purchasingPower * (1 + m.power), .55, 1.7, 1)
}
export function districtDemand(e: EconomyState, districtId: DistrictId = HOME_DISTRICT): number {
  return clamp(e.districts[districtId].demand * (1 + eventModifier(e, districtId).demand), .5, 1.8, 1)
}
/** Rarity price trend including events. Used by the card market quote. */
export function cardTrendMultiplier(e: EconomyState, rarity: string): number {
  const base = e.cardTrend[rarity as Rarity] ?? 1
  let bump = 0
  for (const ev of e.events) if (ev.remainingDays > 0) bump += ev.trend?.[rarity as Rarity] ?? 0
  return clamp(base * (1 + bump), .6, 1.7, 1)
}
export function describeEconomy(e: EconomyState): string {
  return e.phase === 'boom' ? 'BOOM · permintaan naik' : e.phase === 'recession' ? 'RESESI · daya beli turun' : 'STABIL'
}

// ---------- Daily simulation ----------
function stepDistricts(e: EconomyState, rnd: () => number): void {
  if (e.phaseDaysLeft <= 0) {
    const roll = rnd(); e.phase = roll < .24 ? 'boom' : roll < .46 ? 'recession' : 'stable'; e.phaseDaysLeft = 4 + Math.floor(rnd() * 6)
  } else e.phaseDaysLeft--
  const drift = e.phase === 'boom' ? .012 : e.phase === 'recession' ? -.014 : 0
  for (const id of DISTRICT_IDS) {
    const d = e.districts[id], base = DISTRICT_BASE[id]
    const revert = (v: number, target: number) => v + (target - v) * .12
    d.demand = clamp(revert(d.demand, base.demand) + drift + (rnd() - .5) * .06, .6, 1.6, 1)
    d.purchasingPower = clamp(revert(d.purchasingPower, base.purchasingPower) + drift * .8 + (rnd() - .5) * .05, .6, 1.6, 1)
    d.customerFlow = clamp(revert(d.customerFlow, base.customerFlow) + drift * .6 + (rnd() - .5) * .06, .6, 1.5, 1)
    d.priceLevel = clamp(revert(d.priceLevel, base.priceLevel) + drift * .3 + (rnd() - .5) * .02, .8, 1.3, 1)
  }
  for (const r of RARITIES) e.cardTrend[r] = clamp(e.cardTrend[r] + (1 - e.cardTrend[r]) * .15 + (rnd() - .5) * .08, .7, 1.5, 1)
}
function stepEvents(e: EconomyState, rnd: () => number): void {
  for (const ev of e.events) ev.remainingDays--
  e.events = e.events.filter(ev => ev.remainingDays > 0)
  if (e.events.length < 3 && rnd() < .28) {
    const tpl = EVENT_POOL[Math.floor(rnd() * EVENT_POOL.length)]
    if (!e.events.some(ev => ev.id === tpl.id)) {
      const districtId = tpl.anyDistrict ? DISTRICT_IDS[Math.floor(rnd() * DISTRICT_IDS.length)] : null
      e.events.push({ id: tpl.id, label: districtId ? `${tpl.label} · ${DISTRICT_BASE[districtId].name}` : tpl.label, districtId, remainingDays: tpl.days, demand: tpl.demand, power: tpl.power, flow: tpl.flow, trend: tpl.trend })
    }
  }
}

function skuMixPrice(book: RivalBook, which: 'retail' | 'wholesale'): number {
  let units = 0, value = 0
  for (const k of RIVAL_SKUS) { units += book.inventory[k]; value += book.inventory[k] * RIVAL_SKU_PRICES[k][which] }
  return units ? value / units : (which === 'retail' ? 38 : 15)
}
function stockOf(book: RivalBook): number { return RIVAL_SKUS.reduce((n, k) => n + book.inventory[k], 0) }

export type RivalDayReport = { id: string; revenue: number; expenses: number; net: number; unitsSold: number; action: string }

/** Simulate one business day for a single rival. Mutates the book and the rival's public strategy fields. */
export function simulateRivalDay(e: EconomyState, rival: RivalStore, book: RivalBook, day: number, playerMarkup: number): RivalDayReport {
  const rnd = seededRandom(`${rival.id}:${day}`)
  const d = e.districts[book.districtId], m = eventModifier(e, book.districtId)
  const flow = d.customerFlow * (1 + m.flow), demand = d.demand * (1 + m.demand), power = d.purchasingPower * (1 + m.power)
  const promoOn = rival.promotionSeconds > 0
  const discount = promoOn ? rival.promotionDiscount / 100 : 0
  const markup = rival.priceMarkup / 100
  // Customers scale with footfall, reputation, market share and competition from the player's price position.
  const playerPressure = clamp(1 - (rival.priceMarkup - playerMarkup) / 250 * (rival.reputation > 70 ? .6 : 1), .68, 1.1, 1) // undercutting rivals costs them footfall
  const customers = Math.max(0, Math.round(13 * flow * (.55 + rival.reputation / 110) * (.85 + rival.marketShare / 220) * playerPressure * (.9 + rnd() * .2)))
  const priceAppeal = clamp(1.2 - (markup * (1 - discount) - 1) * .9, .45, 1.35, 1)
  const buyRate = clamp(.5 * priceAppeal * demand * (.7 + power * .3), .08, .95, .4)
  const wantUnits = Math.round(customers * buyRate * (1.35 + rnd() * .5))
  const have = stockOf(book), sold = Math.min(have, wantUnits)
  // Sell proportionally across SKUs.
  let remaining = sold
  const unitRetail = skuMixPrice(book, 'retail') * markup * d.priceLevel * (1 - discount), unitCost = skuMixPrice(book, 'wholesale')
  for (const k of RIVAL_SKUS) { if (remaining <= 0 || have <= 0) break; const take = Math.min(book.inventory[k], Math.ceil(sold * (book.inventory[k] / have))); const t = Math.min(take, remaining); book.inventory[k] -= t; remaining -= t }
  for (const k of RIVAL_SKUS) { if (remaining <= 0) break; const t = Math.min(book.inventory[k], remaining); book.inventory[k] -= t; remaining -= t }
  const unitsSold = sold - remaining
  const retailRevenue = unitsSold * unitRetail, cogs = unitsSold * unitCost
  const pcBlend = book.pcClassMix.standard * RIVAL_PC_CLASSES.standard.income + book.pcClassMix.gaming * RIVAL_PC_CLASSES.gaming.income + book.pcClassMix.premium * RIVAL_PC_CLASSES.premium.income
  const pcPower = book.pcClassMix.standard * RIVAL_PC_CLASSES.standard.power + book.pcClassMix.gaming * RIVAL_PC_CLASSES.gaming.power + book.pcClassMix.premium * RIVAL_PC_CLASSES.premium.power
  const pcSeats = Math.min(book.pcs, Math.round(customers * .22))
  const pcRevenue = pcBlend * (pcSeats / Math.max(1, book.pcs)) * book.pcs * 11 * (.75 + demand * .25) * (.8 + rival.reputation / 250)
  const electricity = pcPower * 7.5 + book.racks * 1.6, rent = DISTRICT_RENT[book.districtId] + book.racks * 5, upkeep = 24 + rent + book.racks * 3 + book.pcs * 5, wages = 30 + book.racks * 5 + book.pcs * 3
  const promoCost = promoOn ? Math.round(retailRevenue * .03) : 0
  const overhead = book.cash > 12000 ? Math.round(book.cash * .006) : 0 // corporate overhead stops unbounded cash hoarding
  const shock = rnd() < .05 ? Math.round(retailRevenue * (.4 + rnd() * .8)) : 0 // theft, fines, equipment failure
  const opex = Math.round(electricity + upkeep + wages + promoCost + overhead + shock)
  const revenue = Math.round(retailRevenue + pcRevenue)
  const preTax = revenue - Math.round(cogs) - opex
  const tax = preTax > 0 ? Math.round(preTax * .08) : 0
  const expenses = Math.round(cogs) + opex + tax          // accounting expenses incl. cost of goods sold
  const net = revenue - expenses                           // accounting profit
  // Cash flow: stock was paid for when restocked, so COGS is not deducted from cash again at the time of sale.
  book.cash = Math.round(book.cash + revenue - opex - tax)
  const payout = net > 0 && book.cash > 8000 ? Math.round(net * .4) : 0 // owner withdrawals leave the business
  book.cash -= payout
  book.revenueToday = revenue; book.expensesToday = expenses; book.lastNet = net
  book.lifetimeRevenue += revenue; book.lifetimeProfit += net
  if (net < 0) { book.lossStreak++; book.profitStreak = 0 } else { book.profitStreak++; book.lossStreak = 0 }
  book.capacity = book.racks * RIVAL_RACK_CAPACITY
  // --- decisions ---
  let action = 'Operasional normal'
  const stockNow = stockOf(book), fill = stockNow / Math.max(1, book.capacity * 4)
  const reorderNeeded = stockNow < book.capacity * 1.6
  if (reorderNeeded && book.cash > 120) {
    const budget = Math.max(0, Math.min(book.cash * .55, 40 * book.racks * 3))
    let spent = 0
    for (const k of ['starter', 'basic', 'advanced', 'rare', 'premium'] as SkuId[]) {
      const target = Math.round(book.capacity * (k === 'starter' ? .5 : k === 'basic' ? .45 : k === 'advanced' ? .3 : k === 'rare' ? .16 : .08))
      while (book.inventory[k] < target && spent + RIVAL_SKU_PRICES[k].wholesale <= budget && stockOf(book) < book.capacity * 4) { book.inventory[k]++; spent += RIVAL_SKU_PRICES[k].wholesale }
    }
    if (spent > 0) { book.cash -= spent; action = `Restok grosir $${spent}` }
  }
  // strategy adaptation
  const target = book.priceStrategy === 'premium' ? 128 : book.priceStrategy === 'discount' ? 92 : 108
  if (fill > .85 && unitsSold < wantUnits * .5) { rival.priceMarkup = Math.max(80, rival.priceMarkup - 2); action = 'Menurunkan harga (stok menumpuk)' }
  else if (stockNow < book.capacity * .4 && wantUnits > have) { rival.priceMarkup = Math.min(155, rival.priceMarkup + 2); action = 'Menaikkan harga (stok menipis)' }
  else rival.priceMarkup = Math.round(rival.priceMarkup + (target - rival.priceMarkup) * .08)
  if (book.cash < 250 && rival.reputation > 20) rival.reputation = Math.max(15, rival.reputation - 1)
  if (net > 40 && book.lossStreak === 0 && rival.reputation < 95 && rnd() < .5) rival.reputation = Math.min(100, rival.reputation + 1)
  const wantsPromo = book.promoStrategy === 'aggressive' ? .45 : book.promoStrategy === 'seasonal' ? .18 : 0
  if (!promoOn && book.cash > 400 && rnd() < wantsPromo * (fill > .6 ? 1.4 : .7)) { rival.promotionSeconds = 120; rival.promotionDiscount = book.promoStrategy === 'aggressive' ? 12 : 7; rival.lastMove = `Promosi ${rival.promotionDiscount}%`; action = `Promosi ${rival.promotionDiscount}%` }
  // expansion (requires sustained profit and a cash reserve; always paid from the rival's own cash)
  if (book.profitStreak >= 3 && book.closed === false) {
    if (book.cash > RIVAL_RACK_COST * 3 && (book.racks <= book.pcs * 1.6 || book.pcs === 0)) { book.cash -= RIVAL_RACK_COST; book.racks++; book.capacity = book.racks * RIVAL_RACK_CAPACITY; action = 'Membeli rak tambahan'; book.profitStreak = 1 }
    else {
      const cls = book.cash > 3200 ? 'premium' : book.cash > 1500 ? 'gaming' : 'standard'
      const cost = RIVAL_PC_CLASSES[cls].cost
      if (book.cash > cost * 2.2) { book.cash -= cost; book.pcs++; book.pcClassMix[cls]++; action = `Membeli PC ${cls}`; book.profitStreak = 1 }
    }
  }
  // bankruptcy risk
  const runway = book.cash / Math.max(1, expenses - Math.round(cogs) + 1)
  book.bankruptcyRisk = Math.round(clamp(40 - runway * 9 + book.lossStreak * 9 + (book.cash < 0 ? 30 : 0), 0, 100, 0))
  if (!book.closed && ((book.cash < -150) || (book.lossStreak >= 7 && book.cash < 220))) {
    book.closed = true; book.closedDay = day; book.bankruptcyRisk = 100; rival.closed = true; rival.marketShare = 0; rival.promotionSeconds = 0; rival.promotionDiscount = 0; rival.lastMove = 'BANGKRUT'; action = 'Bangkrut'
  } else if (action !== 'Operasional normal' && !rival.lastMove.startsWith('Promosi')) rival.lastMove = action
  return { id: rival.id, revenue, expenses: book.expensesToday, net: book.lastNet, unitsSold, action }
}

export function ensureRivalBooks(e: EconomyState, rivals: RivalStore[], day: number): void {
  for (const r of rivals) if (!e.books[r.id]) e.books[r.id] = bookForRival(r, day)
}

/** Recompute public market share from solvent rivals only (closed stores hold 0%). */
export function recomputeMarketShare(rivals: RivalStore[]): void {
  const open = rivals.filter(r => !r.closed)
  // Reputation and price competitiveness (lower effective markup = more appealing) decide share; promotions add a boost.
  const w = (r: RivalStore) => {
    const effective = r.priceMarkup * (r.promotionSeconds > 0 ? 1 - r.promotionDiscount / 100 : 1)
    const appeal = Math.min(1.5, Math.max(.5, 1.25 - (effective - 100) / 180))
    return Math.max(.05, Math.pow(r.reputation / 100, 1.2) * appeal * (r.promotionSeconds > 0 ? 1.12 : 1))
  }
  const total = open.reduce((n, r) => n + w(r), 0)
  for (const r of rivals) r.marketShare = r.closed || !total ? 0 : Math.round((w(r) / total) * 100)
}

const ENTRANT_NAMES = ['Glitch Garage', 'Pixel Pawn', 'Quantum Cards', 'Binary Bazaar', 'Ghost Deck', 'Overclock Hobby']
/** Advance the whole economy by one business day. Safe to call once per new day (idempotent per day number). */
export function simulateEconomyDay(e: EconomyState, ops: Pick<OperationsState, 'rivals'>, day: number, playerMarkup = 100): RivalDayReport[] {
  if (!Number.isFinite(day) || day <= e.lastDay) return []
  const steps = Math.min(5, day - e.lastDay)
  const reports: RivalDayReport[] = []
  const competitors = multiplayerRivals?.map(rival => ({ ...rival })) ?? ops.rivals
  ensureRivalBooks(e, competitors, day)
  for (let i = 0; i < steps; i++) {
    const d = day - steps + 1 + i, rnd = seededRandom(`econ:${d}`)
    stepDistricts(e, rnd); stepEvents(e, rnd)
    for (const rival of competitors) {
      const book = e.books[rival.id]; if (!book || book.closed) continue
      reports.push(simulateRivalDay(e, rival, book, d, playerMarkup))
    }
    // a new entrant replaces a rival that closed at least 8 days ago, keeping the market alive
    const dead = multiplayerRivals ? -1 : competitors.findIndex(r => r.closed && e.books[r.id]?.closed && d - e.books[r.id].closedDay >= 8)
    if (dead >= 0) {
      const old = competitors[dead]; e.entrantSerial++
      const name = ENTRANT_NAMES[(e.entrantSerial - 1) % ENTRANT_NAMES.length]
      const nr: RivalStore = { id: `rival-n${e.entrantSerial}`, name, priceMarkup: 100, reputation: 40, promotionSeconds: 0, promotionDiscount: 0, marketShare: 10, lastMove: `Pendatang baru menggantikan ${old.name}` }
      delete e.books[old.id]
      competitors[dead] = nr
      e.books[nr.id] = defaultRivalBook(nr.id, d, DISTRICT_IDS[(e.entrantSerial + 1) % DISTRICT_IDS.length], .7)
    }
    recomputeMarketShare(competitors)
    const ds = DISTRICT_IDS.map(id => e.districts[id])
    e.history.push({ day: d, phase: e.phase, avgDemand: +(ds.reduce((n, x) => n + x.demand, 0) / ds.length).toFixed(3), avgPower: +(ds.reduce((n, x) => n + x.purchasingPower, 0) / ds.length).toFixed(3), rivalsOpen: competitors.filter(r => !r.closed).length })
    e.history = e.history.slice(-30)
  }
  e.lastDay = day
  return reports
}
