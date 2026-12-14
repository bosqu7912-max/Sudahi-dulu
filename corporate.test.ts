import { describe, expect, it } from 'vitest'
import { defaultCorporateState, sanitizeCorporateState, takeLoan, repayLoan, processCorporateDay, invest, divest, claimTarget, creditLimit, quoteLoan, outstandingDebt, portfolioValue, CORPORATE_TARGETS } from '../corporate'
import { defaultMarketState, parseMarketSave } from '../market'
import { netWorthBreakdown, computeNetWorth, runEmpireDayFull } from '../empire-finance'

const mk = (cash = 1000) => ({ w: { cash }, c: defaultCorporateState() })
const day = (w: { cash: number }, c: ReturnType<typeof defaultCorporateState>, d: number, phase: 'boom' | 'stable' | 'recession' = 'stable', nw = 5000) => processCorporateDay(w, c, { day: d, phase, netWorth: () => nw })

describe('Checkpoint 47 — loans', () => {
  it('credits proceeds minus fee and books the full repayable balance', () => {
    const { w, c } = mk(100); const q = quoteLoan(c, 1000, 14)
    const r = takeLoan(w, c, 1000, 14, 5000, 1)
    expect(r.ok).toBe(true)
    expect(w.cash).toBe(100 + 1000 - q.fee)
    expect(c.loans[0].balance).toBe(q.total); expect(q.total).toBeGreaterThan(1000)
    expect(c.feesPaid).toBe(q.fee)
  })
  it('limits borrowing by net worth, credit score, loan count and minimum', () => {
    const { w, c } = mk(0)
    expect(takeLoan(w, c, 50, 14, 5000, 1).ok).toBe(false)
    expect(takeLoan(w, c, 999999, 14, 5000, 1).ok).toBe(false)
    expect(creditLimit(c, 100000, 1)).toBeGreaterThan(creditLimit(c, 1000, 1))
    c.creditScore = 400; const low = creditLimit(c, 20000, 1); c.creditScore = 800
    expect(creditLimit(c, 20000, 1)).toBeGreaterThan(low)
    c.creditScore = 600
    for (let i = 0; i < 3; i++) expect(takeLoan(w, c, 100, 7, 50000, 1).ok).toBe(true)
    expect(takeLoan(w, c, 100, 7, 50000, 1).ok).toBe(false)
    expect(takeLoan(w, c, 100, 99 as any, 50000, 1).ok).toBe(false)
  })
  it('charges cheaper rates to better credit and longer tenors cost more', () => {
    const c = defaultCorporateState(); c.creditScore = 800; const good = quoteLoan(c, 1000, 14).interest
    c.creditScore = 400; expect(quoteLoan(c, 1000, 14).interest).toBeGreaterThan(good)
    expect(quoteLoan(c, 1000, 30).interest).toBeGreaterThan(quoteLoan(c, 1000, 7).interest)
  })
  it('pays instalments daily, clears the loan and raises the credit score; total outflow equals balance', () => {
    const { w, c } = mk(0); takeLoan(w, c, 1000, 7, 5000, 1)
    const startCash = w.cash, total = c.loans[0].balance; w.cash += 5000
    for (let d = 2; d <= 20 && c.loans.length; d++) day(w, c, d)
    expect(c.loans.length).toBe(0)
    expect(startCash + 5000 - w.cash).toBe(total)
    expect(c.creditScore).toBeGreaterThan(600); expect(c.interestPaid).toBeGreaterThan(0)
  })
  it('does not apply the same day twice', () => {
    const { w, c } = mk(0); takeLoan(w, c, 1000, 14, 5000, 1); w.cash = 9999
    day(w, c, 2); const cash = w.cash; day(w, c, 2); expect(w.cash).toBe(cash)
  })
  it('applies late fees and score penalties, then defaults without forgiving debt', () => {
    const { w, c } = mk(0); takeLoan(w, c, 1000, 7, 5000, 1); w.cash = 0
    const before = c.loans[0].balance
    for (let d = 2; d <= 6; d++) day(w, c, d)
    expect(c.loans[0].defaulted).toBe(true); expect(c.loans[0].balance).toBeGreaterThan(before)
    expect(c.creditScore).toBeLessThan(600); expect(c.blockedUntilDay).toBeGreaterThan(5)
    expect(takeLoan(w, c, 100, 7, 99999, 6).ok).toBe(false); expect(creditLimit(c, 99999, 6)).toBe(0)
    w.cash = 1_000_000; for (let d = 7; d <= 40 && c.loans.length; d++) day(w, c, d)
    expect(c.loans.length).toBe(0)
  })
  it('lets the player repay early and rejects invalid repayments', () => {
    const { w, c } = mk(0); takeLoan(w, c, 1000, 14, 5000, 1); const id = c.loans[0].id
    expect(repayLoan(w, c, 'nope', 10).ok).toBe(false)
    w.cash = 0; expect(repayLoan(w, c, id, 10).ok).toBe(false)
    w.cash = 5000; const r = repayLoan(w, c, id, Infinity)
    expect(r.ok).toBe(true); expect(c.loans.length).toBe(0)
    expect(w.cash).toBe(5000 - r.paid)
  })
})

describe('Checkpoint 47 — investments, targets, net worth', () => {
  it('moves cash into holdings and out again with a 1% exit fee', () => {
    const { w, c } = mk(1000)
    expect(invest(w, c, 'index', 10, 1).ok).toBe(false); expect(invest(w, c, 'index', 5000, 1).ok).toBe(false)
    expect(invest(w, c, 'index', 500, 1).ok).toBe(true); expect(w.cash).toBe(500); expect(portfolioValue(c)).toBe(500)
    const r = divest(w, c, 'index', Infinity)
    expect(r.proceeds).toBe(495); expect(w.cash).toBe(995); expect(c.investments.length).toBe(0)
    expect(divest(w, c, 'index', 10).ok).toBe(false)
  })
  it('keeps one holding per instrument and changes value with the economy phase', () => {
    const a = mk(5000), b = mk(5000)
    for (const x of [a, b]) { invest(x.w, x.c, 'crypto', 1000, 1); invest(x.w, x.c, 'crypto', 1000, 1) }
    expect(a.c.investments.length).toBe(1); expect(a.c.investments[0].value).toBe(2000)
    for (let d = 2; d <= 40; d++) { day(a.w, a.c, d, 'boom'); day(b.w, b.c, d, 'recession') }
    expect(portfolioValue(a.c)).toBeGreaterThan(portfolioValue(b.c))
    for (const i of a.c.investments) expect(Number.isFinite(i.value)).toBe(true)
  })
  it('claims net-worth targets exactly once and only when reached', () => {
    const { w, c } = mk(0); const t = CORPORATE_TARGETS[0]
    expect(claimTarget(w, c, t.id, t.netWorth - 1).ok).toBe(false)
    expect(claimTarget(w, c, t.id, t.netWorth).ok).toBe(true); expect(w.cash).toBe(t.reward)
    expect(claimTarget(w, c, t.id, 1e9).ok).toBe(false); expect(claimTarget(w, c, 'x', 1e9).ok).toBe(false); expect(w.cash).toBe(t.reward)
  })
  it('computes net worth from real assets and subtracts debt', () => {
    const s = defaultMarketState(); const base = computeNetWorth(s)
    expect(base).toBeGreaterThanOrEqual(s.cash)
    takeLoan(s, s.empire.corporate, 400, 14, base, 1)
    const b = netWorthBreakdown(s)
    expect(b.debt).toBe(outstandingDebt(s.empire.corporate)); expect(b.total).toBeLessThan(base + 400)
    s.warehouse.starter = (s.warehouse.starter ?? 0) + 10
    expect(computeNetWorth(s)).toBeGreaterThan(b.total)
  })
  it('daily empire hook services loans from the player cash and is safe for the economy', () => {
    const s = defaultMarketState(); s.cash = 5000; takeLoan(s, s.empire.corporate, 500, 7, 5000, 1)
    const cash = s.cash; s.operations.day = 2
    runEmpireDayFull(s)
    expect(s.cash).toBeLessThan(cash); expect(s.empire.corporate.netWorthHistory.length).toBe(1)
    expect(s.empire.log.some(l => l.text.includes('Cicilan'))).toBe(true)
  })
})

describe('Checkpoint 47 — persistence', () => {
  it('round-trips corporate state through the market save', () => {
    const s = defaultMarketState(); s.cash = 3000; invest(s, s.empire.corporate, 'tech', 400, 1); takeLoan(s, s.empire.corporate, 600, 14, 5000, 1)
    const l = parseMarketSave(JSON.stringify(s))
    expect(l.empire.corporate.loans[0].balance).toBe(s.empire.corporate.loans[0].balance)
    expect(portfolioValue(l.empire.corporate)).toBe(portfolioValue(s.empire.corporate))
  })
  it('migrates saves from Checkpoint 46 (no corporate slice) and rejects garbage', () => {
    const s = defaultMarketState() as any; delete s.empire.corporate
    expect(parseMarketSave(JSON.stringify(s)).empire.corporate.creditScore).toBe(600)
    const bad = sanitizeCorporateState({ creditScore: 99999, loans: [{ id: 'x', balance: -5 }, { id: 'y', balance: 'z' }], investments: [{ kind: 'nope', value: 9 }, { kind: 'index', value: 'q' }], claimedTargets: ['nw-2500', 'nw-2500', 'bad'] })
    expect(bad.creditScore).toBe(850); expect(bad.loans.length).toBe(0); expect(bad.investments.length).toBe(0); expect(bad.claimedTargets).toEqual(['nw-2500'])
  })
})
