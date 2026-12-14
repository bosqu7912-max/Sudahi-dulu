// Cross-system finance helpers that need market.ts (kept separate to avoid circular imports with save code).
import { RACK_COST, SHOP_PRODUCTS, TABLE_COST, cardTradeValue, type MarketState } from './market'
import { PC_CLASSES } from './operations'
import { outstandingDebt, portfolioValue, processCorporateDay } from './corporate'
import { pushEmpireLog, runEmpireDay } from './empire'

const wholesaleOf = (sku: string): number => SHOP_PRODUCTS.find(p => p.id === sku)?.wholesale ?? 10

export type NetWorthBreakdown = { cash: number; stock: number; fixtures: number; pcs: number; cards: number; investments: number; debt: number; total: number }
/** Net worth = liquid cash + stock at wholesale + fixtures/PCs at 60% book value + cards at 80% of trade value + portfolio − debt. */
export function netWorthBreakdown(s: MarketState): NetWorthBreakdown {
  let stock = 0
  for (const [sku, n] of Object.entries(s.warehouse)) stock += (n ?? 0) * wholesaleOf(sku)
  for (const f of s.furniture) for (const [sku, n] of Object.entries(f.stock)) stock += (n ?? 0) * wholesaleOf(sku)
  for (const [sku, n] of Object.entries(s.operations.shadowStock)) stock += (n ?? 0) * wholesaleOf(sku) * .5
  const fixtures = s.furniture.reduce((n, f) => n + (f.kind === 'rack' ? RACK_COST : TABLE_COST) * .6, 0)
  const pcs = s.operations.booths.reduce((n, b) => n + (PC_CLASSES[b.pcClass]?.cost ?? 220) * .6, 0)
  let cards = 0
  for (const [id, n] of Object.entries(s.collection)) if (n > 0) cards += cardTradeValue(id) * n * .8
  const investments = portfolioValue(s.empire.corporate), debt = outstandingDebt(s.empire.corporate)
  const parts = { cash: s.cash, stock: Math.round(stock), fixtures: Math.round(fixtures), pcs: Math.round(pcs), cards: Math.round(cards), investments, debt }
  return { ...parts, total: parts.cash + parts.stock + parts.fixtures + parts.pcs + parts.cards + parts.investments - parts.debt }
}
export const computeNetWorth = (s: MarketState): number => netWorthBreakdown(s).total

/** All daily Empire simulation in one call: district economy + rivals, then corporate finance. */
export function runEmpireDayFull(s: MarketState): void {
  runEmpireDay(s.empire, s.operations, s.business.priceMarkup)
  const day = s.operations.day
  const rep = processCorporateDay(s, s.empire.corporate, {
    day, phase: s.empire.economy.phase, netWorth: () => computeNetWorth(s),
    reputationHook: delta => { s.operations.reputation = Math.max(0, s.operations.reputation + delta) },
  })
  if (rep.paid > 0) pushEmpireLog(s.empire, day, `Cicilan pinjaman dibayar $${rep.paid}.`)
  if (rep.missed > 0) pushEmpireLog(s.empire, day, `Cicilan terlewat ${rep.missed}x · denda dikenakan.`)
  if (rep.defaults > 0) pushEmpireLog(s.empire, day, 'Gagal bayar! Aset kas disita dan kredit diblokir 14 hari.')
}
