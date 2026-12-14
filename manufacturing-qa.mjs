import fs from 'node:fs'
const files=['manufacturing.ts','manufacturing.test.ts','market.ts','ui.ts','package.json']
for(const file of files)if(!fs.existsSync(file))throw new Error(`Missing ${file}`)
const market=fs.readFileSync('market.ts','utf8'),ui=fs.readFileSync('ui.ts','utf8'),pkg=JSON.parse(fs.readFileSync('package.json','utf8'))
const checks=[
 ['manufacturing is part of MarketState',/manufacturing:\s*ManufacturingState/.test(market)],
 ['new saves initialize manufacturing',/manufacturing:\s*defaultManufacturingState\(\)/.test(market)],
 ['legacy saves sanitize manufacturing defaults',/manufacturing:\s*sanitizeManufacturingState\(s\.manufacturing\)/.test(market)],
 ['manufacturing has a dedicated UI route',/\|\'manufacturing\'/.test(ui)&&/case'manufacturing':return this\.manufacturingHtml\(\)/.test(ui)],
 ['facility, machine, print, advance and publish actions are wired',/mfg-buy-facility/.test(ui)&&/mfg-buy-machine/.test(ui)&&/mfg-start/.test(ui)&&/mfg-advance/.test(ui)&&/mfg-claim/.test(ui)],
 ['home and CYBERCORE expose Printworks',/Nexus Printworks/.test(ui)&&/printworks/.test(ui)],
 ['focused test command registered',typeof pkg.scripts?.['test:checkpoint63']==='string'],
 ['source QA command registered',pkg.scripts?.['qa:manufacturing']==='node manufacturing-qa.mjs'],
 ['manufacturing safety regression command uses native Vitest',pkg.scripts?.['test:checkpoint64']==='vitest run manufacturing-safety.test.ts && npm run test:checkpoint63'],
 ['print run requires an owned master card',/s\.collection\[cardId\]\?\?0\)\s*<1/.test(fs.readFileSync('manufacturing.ts','utf8'))],
 ['restored machine counts are capped to purchase limits',/counts\[m\.type\]>=limit/.test(fs.readFileSync('manufacturing.ts','utf8'))],
]
let failed=0;for(const [label,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${label}`);if(!ok)failed++}
if(failed)process.exit(1);console.log(`${checks.length}/${checks.length} manufacturing source checks passed`)
