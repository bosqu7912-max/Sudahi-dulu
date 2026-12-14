// V4.0 Empire layer: aggregates every Checkpoint 46+ system into one versioned, backward-compatible save slice
// (MarketState.empire). Each sub-system owns its own sanitize/default; missing slices in legacy saves fall back to defaults.
import { defaultEconomyState, sanitizeEconomyState, simulateEconomyDay, type EconomyState, type RivalDayReport } from './economy'
import { defaultCorporateState, sanitizeCorporateState, type CorporateState } from './corporate'
import type { RivalStore } from './operations'

export type EmpireState = {
  version: 1
  economy: EconomyState
  corporate: CorporateState
  log: Array<{ day: number; text: string }>
}

export function defaultEmpireState(rivals: RivalStore[] = []): EmpireState {
  return { version: 1, economy: defaultEconomyState(rivals), corporate: defaultCorporateState(), log: [] }
}

export function sanitizeEmpireState(raw: unknown, rivals: RivalStore[] = []): EmpireState {
  const x = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>
  return {
    version: 1,
    economy: sanitizeEconomyState(x.economy, rivals),
    corporate: sanitizeCorporateState(x.corporate),
    log: Array.isArray(x.log) ? x.log.slice(-40).filter((l: any) => l && typeof l.text === 'string').map((l: any) => ({ day: Math.floor(Math.min(999999, Math.max(1, Number(l.day) || 1))), text: String(l.text).slice(0, 120) })) : [],
  }
}

export function pushEmpireLog(e: EmpireState, day: number, text: string): void {
  e.log.push({ day, text: text.slice(0, 120) }); if (e.log.length > 40) e.log.splice(0, e.log.length - 40)
}

/** Run all daily Empire simulations. Call exactly when the business day advances (idempotent per day number). */
export function runEmpireDay(empire: EmpireState, ops: { rivals: RivalStore[]; day: number }, playerMarkup: number): { rivalReports: RivalDayReport[] } {
  const wasClosed = new Set(ops.rivals.filter(r => r.closed).map(r => r.id))
  const before = new Set(ops.rivals.map(r => r.id))
  const rivalReports = simulateEconomyDay(empire.economy, ops, ops.day, playerMarkup)
  for (const r of ops.rivals) {
    if (r.closed && !wasClosed.has(r.id)) pushEmpireLog(empire, ops.day, `${r.name} bangkrut dan menutup toko.`)
    if (!before.has(r.id)) pushEmpireLog(empire, ops.day, `${r.name} membuka toko baru di distrik.`)
  }
  for (const ev of empire.economy.events) if (ev.remainingDays >= 1 && !empire.log.some(l => l.day === ops.day && l.text.includes(ev.label))) pushEmpireLog(empire, ops.day, `Peristiwa ekonomi: ${ev.label}.`)
  return { rivalReports }
}
