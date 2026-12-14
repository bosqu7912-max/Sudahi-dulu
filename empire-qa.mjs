// Static integration QA for Checkpoints 46-47 (district economy, rival books, corporate finance).
// Source-level only: it proves wiring exists; runtime behaviour is covered by tests/economy.test.ts and tests/corporate.test.ts.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = f => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')
const [market, game, ui, ops, empire, finance, view, pkg, vite, tsconfig] = ['market.ts', 'game.ts', 'ui.ts', 'operations.ts', 'empire.ts', 'empire-finance.ts', 'empire-view.ts', 'package.json', 'vite.config.ts', 'tsconfig.json'].map(read)
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++ }
ok(market.includes('empire: EmpireState') && market.includes('sanitizeEmpireState(s.empire'), 'MarketState persists and migrates the empire slice')
ok(market.includes('cardTrendMultiplier(s.empire.economy'), 'card market quote uses district card trends')
ok(game.includes('districtTrafficFactor(') && game.includes('districtPurchasingPower('), 'customer traffic and budgets use district economy')
ok(ui.includes('runEmpireDayFull(s)') && ui.includes('corporatePanelHtml(s)') && ui.includes('economyPanelHtml(s)'), 'daily hook and panels are wired into the UI')
for (const a of ['corp-loan', 'corp-repay', 'corp-invest', 'corp-divest', 'corp-claim']) ok(ui.includes(`startsWith('corp-')`) && view.includes(`data-action="${a}"`), `UI action ${a} exists in the view and is routed`)
ok(ops.includes('closed?:boolean') && ops.includes('recomputeMarketShare(s.rivals)'), 'bankrupt rivals are excluded from competition')
ok(empire.includes('corporate: CorporateState') && finance.includes('processCorporateDay'), 'corporate finance participates in the daily simulation')
ok(pkg.includes('qa:empire46') && pkg.includes('test:offline'), 'npm scripts registered')
ok(vite.includes("'*.test.{ts,mjs}'") && vite.includes("tests/**/*.test"), 'vitest includes root-level suites')
const tsc = JSON.parse(tsconfig)
ok(tsc.include.includes('*.ts') && tsc.include.includes('tests/**/*.ts') && ['economy.ts', 'empire.ts', 'corporate.ts', 'empire-finance.ts', 'empire-view.ts', 'tests/economy.test.ts', 'tests/corporate.test.ts'].every(f => !tsc.exclude.includes(f)), 'tsconfig globs cover the empire modules and their tests (none excluded)')
console.log(`Empire QA (Checkpoint 46-47) PASS (${n} checks).`)
