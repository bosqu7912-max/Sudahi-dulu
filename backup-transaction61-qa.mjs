import fs from 'node:fs'
const ui = fs.readFileSync(new URL('./ui.ts', import.meta.url), 'utf8')
const transaction = fs.readFileSync(new URL('./backup-transaction.ts', import.meta.url), 'utf8')
const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const checks = [
  ['V4 bundle restore uses an atomic transaction', /applyRestoreTransaction\(\[/.test(ui)],
  ['all five backup domains capture pre-import snapshots', /previous=\{market:this\.d\.market\.exportSave\(\),expedition:this\.expedition\.exportState\(\),cityEvents:this\.cityEvents\.exportState\(\),blackMarket:this\.blackMarket\.exportState\(\),auction:this\.auction\.exportState\(\)\}/.test(ui)],
  ['every backup domain defines a rollback path', /rollback:\(\)=>\{this\.d\.market\.importSave\(previous\.market\)\}/.test(ui) && ['expedition','cityEvents','blackMarket','auction'].every(k=>ui.includes(`rollback:()=>{this.${k}.importState(previous.${k})}`))],
  ['restore transaction rolls back attempted steps in reverse order', /for\s*\(let i = attempted\.length - 1; i >= 0; i--\)/.test(transaction)],
  ['focused regression suite is registered', typeof pkg.scripts['test:checkpoint62'] === 'string' && typeof pkg.scripts['qa:backup62'] === 'string'],
]
for (const [name, pass] of checks) console.log(`${pass?'PASS':'FAIL'} ${name}`)
console.log(`\n${checks.filter(x=>x[1]).length}/${checks.length} backup transaction source checks passed`)
if (checks.some(x=>!x[1])) process.exitCode=1
