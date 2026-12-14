import fs from 'node:fs';import assert from 'node:assert/strict'
const ops=fs.readFileSync('operations.ts','utf8'),ui=fs.readFileSync('ui.ts','utf8'),tests=fs.readFileSync('operations.test.ts','utf8')
for(const [label,ok] of [['training rules and skill cap',/export function trainShopEmployee/.test(ops)&&/e\.skill>=3/.test(ops)],['escalating training costs',/e\.skill===1\?180:420/.test(ops)],['skill affects employee simulation',/const efficiency=e\.skill\*\(1-e\.fatigue\/180\)/.test(ops)],['training UI and action',/ops-train/.test(ui)&&/Latih ·/.test(ui)],['training regression tests',/V4.0 employee skills and training/.test(tests)]]){assert.ok(ok,`FAIL ${label}`);console.log(`PASS ${label}`)}
console.log('Checkpoint 37 static QA: PASS')
