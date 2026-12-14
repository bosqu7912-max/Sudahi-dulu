import fs from 'node:fs'
import assert from 'node:assert/strict'
const ops=fs.readFileSync('operations.ts','utf8'),game=fs.readFileSync('game.ts','utf8'),ui=fs.readFileSync('ui.ts','utf8'),tests=fs.readFileSync('operations.test.ts','utf8')
for(const [label,ok] of [
 ['loyalty save schema',/loyalty:Record/.test(ops)&&ops.includes('loyalty,employees,candidates,autoRestock:')],
 ['tier progression',/export function customerTier/.test(ops)&&/visits>=6/.test(ops)],
 ['VIP customer benefits',/customerSpendMultiplier/.test(ops)&&/customerPatienceBonus/.test(ops)],
 ['customer identity and spawn integration',/loyalty=this\.market\.state\.operations\.loyalty\[name\]/.test(game)],
 ['POS and PC visit rewards',/recordCustomerVisit\(s\.operations,c\.name/.test(game)],
 ['loyalty management UI',/CUSTOMER LOYALTY NETWORK/.test(ui)&&/customerTier\(v\)/.test(ui)],
 ['loyalty regression tests',/customer reputation and loyalty network/.test(tests)]
]){assert.ok(ok,`FAIL ${label}`);console.log(`PASS ${label}`)}
console.log('Checkpoint 35 static QA: PASS')
