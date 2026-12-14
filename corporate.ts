// V4.0 Checkpoint 47 — Corporate Empire: loans with instalments + interest, investments, credit score,
// net-worth targets. Pure rules over a minimal wallet ({cash}) so every cash movement is explicit and testable.
import { seededRandom, type EconomyPhase } from './economy'

export type Wallet = { cash: number }
export type LoanTerm = 7 | 14 | 30
export const LOAN_TERMS: LoanTerm[] = [7, 14, 30]
export const MAX_LOANS = 3
export type Loan = {
  id: string; principal: number; interestTotal: number; balance: number; dailyRate: number; termDays: number
  dailyPayment: number; takenDay: number; daysLeft: number; missed: number; lateFees: number; defaulted: boolean
}
export type InvestmentKind = 'index' | 'tech' | 'realestate' | 'crypto'
export const INVESTMENT_KINDS: Record<InvestmentKind, { label: string; drift: number; vol: number; phaseBias: Record<EconomyPhase, number> }> = {
  index: { label: 'Neon Index Fund', drift: .0015, vol: .012, phaseBias: { boom: .002, stable: 0, recession: -.003 } },
  tech: { label: 'Cyber Tech Stocks', drift: .003, vol: .035, phaseBias: { boom: .006, stable: 0, recession: -.009 } },
  realestate: { label: 'District Real Estate', drift: .002, vol: .008, phaseBias: { boom: .002, stable: 0, recession: -.002 } },
  crypto: { label: 'CryptoCredits', drift: .004, vol: .08, phaseBias: { boom: .012, stable: 0, recession: -.018 } },
}
export type Investment = { id: string; kind: InvestmentKind; value: number; contributed: number; openedDay: number }
export const CORPORATE_TARGETS = [
  { id: 'nw-2500', netWorth: 2500, reward: 150, label: 'Startup Corp' },
  { id: 'nw-10000', netWorth: 10000, reward: 500, label: 'Regional Business' },
  { id: 'nw-50000', netWorth: 50000, reward: 2500, label: 'District Player' },
  { id: 'nw-250000', netWorth: 250000, reward: 10000, label: 'Mega Retailer' },
  { id: 'nw-1000000', netWorth: 1000000, reward: 50000, label: 'Cyber Empire' },
] as const
export type CorporateState = {
  version: 1; loans: Loan[]; investments: Investment[]; creditScore: number; blockedUntilDay: number
  interestPaid: number; feesPaid: number; lateFeesPaid: number; claimedTargets: string[]
  netWorthHistory: Array<{ day: number; value: number }>; peakNetWorth: number; lastDay: number; serial: number
}

const clamp = (v: unknown, lo: number, hi: number, d: number): number => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d }
const int = (v: unknown, lo: number, hi: number, d: number): number => Math.floor(clamp(v, lo, hi, d))

export function defaultCorporateState(): CorporateState {
  return { version: 1, loans: [], investments: [], creditScore: 600, blockedUntilDay: 0, interestPaid: 0, feesPaid: 0, lateFeesPaid: 0, claimedTargets: [], netWorthHistory: [], peakNetWorth: 0, lastDay: 1, serial: 0 }
}
export function sanitizeCorporateState(raw: unknown): CorporateState {
  const base = defaultCorporateState()
  if (!raw || typeof raw !== 'object') return base
  const x = raw as Record<string, any>
  const loans: Loan[] = Array.isArray(x.loans) ? x.loans.slice(0, MAX_LOANS).filter((l: any) => l && typeof l.id === 'string').map((l: any) => ({
    id: String(l.id).slice(0, 24), principal: int(l.principal, 1, 5e6, 100), interestTotal: Math.round(clamp(l.interestTotal, 0, 5e6, 0)), balance: Math.round(clamp(l.balance, 0, 1e7, 0)),
    dailyRate: clamp(l.dailyRate, 0, .05, .008), termDays: [7, 14, 30].includes(l.termDays) ? l.termDays : 14, dailyPayment: int(l.dailyPayment, 1, 1e7, 1), takenDay: int(l.takenDay, 1, 999999, 1),
    daysLeft: int(l.daysLeft, 0, 400, 0), missed: int(l.missed, 0, 99, 0), lateFees: Math.round(clamp(l.lateFees, 0, 1e7, 0)), defaulted: l.defaulted === true,
  })).filter(l => l.balance > 0) : []
  const kinds = Object.keys(INVESTMENT_KINDS) as InvestmentKind[]
  const seen = new Set<string>()
  const investments: Investment[] = Array.isArray(x.investments) ? x.investments.slice(0, 8).filter((i: any) => i && kinds.includes(i.kind) && !seen.has(i.kind) && seen.add(i.kind)).map((i: any) => ({
    id: String(i.id ?? `inv-${i.kind}`).slice(0, 24), kind: i.kind as InvestmentKind, value: Math.round(clamp(i.value, 0, 1e9, 0) * 100) / 100, contributed: Math.round(clamp(i.contributed, 0, 1e9, 0) * 100) / 100, openedDay: int(i.openedDay, 1, 999999, 1),
  })).filter(i => i.value > 0) : []
  return {
    version: 1, loans, investments, creditScore: int(x.creditScore, 300, 850, 600), blockedUntilDay: int(x.blockedUntilDay, 0, 999999, 0),
    interestPaid: Math.round(clamp(x.interestPaid, 0, 1e9, 0)), feesPaid: Math.round(clamp(x.feesPaid, 0, 1e9, 0)), lateFeesPaid: Math.round(clamp(x.lateFeesPaid, 0, 1e9, 0)),
    claimedTargets: Array.isArray(x.claimedTargets) ? [...new Set(x.claimedTargets.filter((t: unknown) => CORPORATE_TARGETS.some(c => c.id === t)))].slice(0, 10) as string[] : [],
    netWorthHistory: Array.isArray(x.netWorthHistory) ? x.netWorthHistory.slice(-30).map((h: any) => ({ day: int(h?.day, 1, 999999, 1), value: Math.round(clamp(h?.value, -1e9, 1e10, 0)) })) : [],
    peakNetWorth: Math.round(clamp(x.peakNetWorth, -1e9, 1e10, 0)), lastDay: int(x.lastDay, 1, 999999, 1), serial: int(x.serial, 0, 99999, 0),
  }
}

export const outstandingDebt = (c: CorporateState): number => c.loans.reduce((n, l) => n + l.balance, 0)
export const portfolioValue = (c: CorporateState): number => Math.round(c.investments.reduce((n, i) => n + i.value, 0))

/** Borrowing capacity grows with net worth and credit score. Zero while blocked or any loan is defaulted. */
export function creditLimit(c: CorporateState, netWorth: number, day: number): number {
  if (day < c.blockedUntilDay || c.loans.some(l => l.defaulted)) return 0
  const scoreFactor = (c.creditScore - 300) / 550
  const gross = 400 + Math.max(0, netWorth) * .7 * scoreFactor
  return Math.max(0, Math.min(250000, Math.floor(gross)) - outstandingDebt(c))
}
export function loanRate(c: CorporateState, term: LoanTerm): number {
  return Math.round((.004 + ((850 - c.creditScore) / 550) * .008 + (term === 30 ? .001 : term === 14 ? .0004 : 0)) * 100000) / 100000
}
export function quoteLoan(c: CorporateState, amount: number, term: LoanTerm): { principal: number; fee: number; interest: number; total: number; dailyPayment: number; dailyRate: number } {
  const principal = Math.floor(amount), dailyRate = loanRate(c, term)
  const interest = Math.ceil(principal * dailyRate * term), total = principal + interest
  return { principal, fee: Math.max(5, Math.ceil(principal * .02)), interest, total, dailyPayment: Math.ceil(total / term), dailyRate }
}
export function takeLoan(w: Wallet, c: CorporateState, amount: number, term: LoanTerm, netWorth: number, day: number): { ok: boolean; message: string; loan?: Loan } {
  if (!LOAN_TERMS.includes(term)) return { ok: false, message: 'Tenor pinjaman tidak valid.' }
  if (!Number.isFinite(amount) || amount < 100) return { ok: false, message: 'Pinjaman minimum $100.' }
  if (c.loans.length >= MAX_LOANS) return { ok: false, message: `Maksimal ${MAX_LOANS} pinjaman aktif.` }
  if (day < c.blockedUntilDay || c.loans.some(l => l.defaulted)) return { ok: false, message: 'Kredit diblokir karena gagal bayar.' }
  const available = creditLimit(c, netWorth, day)
  if (Math.floor(amount) > available) return { ok: false, message: `Melebihi limit kredit (tersedia $${available}).` }
  const q = quoteLoan(c, amount, term)
  c.serial++
  const loan: Loan = { id: `loan-${c.serial}`, principal: q.principal, interestTotal: q.interest, balance: q.total, dailyRate: q.dailyRate, termDays: term, dailyPayment: q.dailyPayment, takenDay: day, daysLeft: term, missed: 0, lateFees: 0, defaulted: false }
  c.loans.push(loan); c.feesPaid += q.fee
  w.cash += q.principal - q.fee
  return { ok: true, message: `Pinjaman $${q.principal} disetujui · biaya admin $${q.fee} · cicilan $${q.dailyPayment}/hari selama ${term} hari.`, loan }
}
export function repayLoan(w: Wallet, c: CorporateState, id: string, amount: number): { ok: boolean; message: string; paid: number } {
  const loan = c.loans.find(l => l.id === id)
  if (!loan) return { ok: false, message: 'Pinjaman tidak ditemukan.', paid: 0 }
  const pay = Math.floor(Math.min(amount, loan.balance, w.cash))
  if (!Number.isFinite(pay) || pay < 1) return { ok: false, message: 'Kas tidak cukup atau jumlah tidak valid.', paid: 0 }
  applyPayment(c, loan, pay); w.cash -= pay
  const cleared = loan.balance <= 0
  if (cleared) { c.loans = c.loans.filter(l => l.id !== id); if (!loan.defaulted) c.creditScore = Math.min(850, c.creditScore + 8) }
  return { ok: true, message: cleared ? 'Pinjaman lunas.' : `Pembayaran $${pay} diterima · sisa $${loan.balance}.`, paid: pay }
}
function applyPayment(c: CorporateState, loan: Loan, pay: number): void {
  const interestShare = loan.principal + loan.interestTotal > 0 ? loan.interestTotal / (loan.principal + loan.interestTotal) : 0
  c.interestPaid += Math.round(pay * interestShare)
  loan.balance = Math.max(0, loan.balance - pay)
}

export function invest(w: Wallet, c: CorporateState, kind: InvestmentKind, amount: number, day: number): { ok: boolean; message: string } {
  if (!INVESTMENT_KINDS[kind]) return { ok: false, message: 'Jenis investasi tidak dikenal.' }
  const a = Math.floor(amount)
  if (!Number.isFinite(a) || a < 50) return { ok: false, message: 'Investasi minimum $50.' }
  if (a > w.cash) return { ok: false, message: 'Kas tidak cukup.' }
  w.cash -= a
  let h = c.investments.find(i => i.kind === kind)
  if (!h) { h = { id: `inv-${kind}`, kind, value: 0, contributed: 0, openedDay: day }; c.investments.push(h) }
  h.value += a; h.contributed += a
  return { ok: true, message: `Investasi $${a} di ${INVESTMENT_KINDS[kind].label}.` }
}
/** Selling costs a 1% exit fee (min $1). Returns proceeds credited to cash. */
export function divest(w: Wallet, c: CorporateState, kind: InvestmentKind, amount: number): { ok: boolean; message: string; proceeds: number } {
  const h = c.investments.find(i => i.kind === kind)
  if (!h || h.value <= 0) return { ok: false, message: 'Tidak ada aset di instrumen ini.', proceeds: 0 }
  const sell = Math.min(h.value, Math.max(0, Number(amount)))
  if (!Number.isFinite(sell) || sell < 1) return { ok: false, message: 'Jumlah tidak valid.', proceeds: 0 }
  const fee = Math.max(1, Math.ceil(sell * .01)), proceeds = Math.max(0, Math.floor(sell - fee))
  const ratio = sell / h.value
  h.contributed = Math.max(0, h.contributed * (1 - ratio)); h.value -= sell
  c.feesPaid += fee; w.cash += proceeds
  if (h.value < .5) c.investments = c.investments.filter(i => i !== h)
  return { ok: true, message: `Menjual $${Math.floor(sell)} · biaya $${fee} · diterima $${proceeds}.`, proceeds }
}

export type CorporateDayInput = { day: number; netWorth: () => number; phase: EconomyPhase; reputationHook?: (delta: number) => void }
export type CorporateDayReport = { paid: number; missed: number; defaults: number; investmentChange: number }
/** One business day: instalments, late fees, defaults, investment returns, targets bookkeeping. Idempotent per day. */
export function processCorporateDay(w: Wallet, c: CorporateState, input: CorporateDayInput): CorporateDayReport {
  const rep: CorporateDayReport = { paid: 0, missed: 0, defaults: 0, investmentChange: 0 }
  if (input.day <= c.lastDay) return rep
  const steps = Math.min(5, input.day - c.lastDay)
  for (let i = 0; i < steps; i++) {
    const day = input.day - steps + 1 + i
    for (const loan of [...c.loans]) {
      if (loan.defaulted) loan.balance += Math.ceil(loan.balance * .01) // default penalty interest, never forgiven
      const due = Math.min(loan.dailyPayment, loan.balance)
      if (w.cash >= due) {
        w.cash -= due; applyPayment(c, loan, due); rep.paid += due
        if (loan.daysLeft > 0) loan.daysLeft--
      } else {
        loan.missed++; rep.missed++
        const late = Math.ceil(due * .05); loan.lateFees += late; loan.balance += late; c.lateFeesPaid += late
        c.creditScore = Math.max(300, c.creditScore - 12)
        if (!loan.defaulted && loan.missed >= 4) {
          loan.defaulted = true; rep.defaults++; c.creditScore = Math.max(300, c.creditScore - 60); c.blockedUntilDay = day + 14
          const seized = Math.floor(Math.min(Math.max(0, w.cash), loan.balance)); w.cash -= seized; applyPayment(c, loan, seized); rep.paid += seized
          input.reputationHook?.(-5)
        }
      }
      if (loan.balance <= 0) { c.loans = c.loans.filter(l => l.id !== loan.id); if (!loan.defaulted && loan.missed === 0) c.creditScore = Math.min(850, c.creditScore + 15) }
    }
    for (const inv of c.investments) {
      const spec = INVESTMENT_KINDS[inv.kind], rnd = seededRandom(`inv:${inv.kind}:${day}`)
      const shock = (rnd() + rnd() + rnd() - 1.5) * 2 // roughly bell-shaped in [-3,3]
      const change = Math.max(-.25, Math.min(.25, spec.drift + spec.phaseBias[input.phase] + spec.vol * shock / 1.5))
      const before = inv.value; inv.value = Math.round(inv.value * (1 + change) * 100) / 100; rep.investmentChange += inv.value - before
    }
    c.lastDay = day
  }
  const nw = Math.round(input.netWorth())
  c.netWorthHistory.push({ day: input.day, value: nw }); c.netWorthHistory = c.netWorthHistory.slice(-30)
  c.peakNetWorth = Math.max(c.peakNetWorth, nw)
  return rep
}
export function claimTarget(w: Wallet, c: CorporateState, id: string, netWorth: number): { ok: boolean; message: string } {
  const t = CORPORATE_TARGETS.find(x => x.id === id)
  if (!t) return { ok: false, message: 'Target tidak ditemukan.' }
  if (c.claimedTargets.includes(id)) return { ok: false, message: 'Target sudah diklaim.' }
  if (netWorth < t.netWorth) return { ok: false, message: `Butuh kekayaan bersih $${t.netWorth}.` }
  c.claimedTargets.push(id); w.cash += t.reward
  return { ok: true, message: `Target "${t.label}" tercapai · bonus $${t.reward}.` }
}
