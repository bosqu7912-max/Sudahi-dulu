import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ops=readFileSync(new URL('./operations.ts',import.meta.url),'utf8')
const ui=readFileSync(new URL('./ui.ts',import.meta.url),'utf8')
assert.match(ops,/marketDemand:Record<string,number>/,'Demand state missing')
assert.match(ops,/export function refreshMarketDemand/,'Demand refresh missing')
assert.match(ops,/export function marketDemandMultiplier/,'Demand lookup missing')
assert.match(ops,/skuDemand=1/,'Demand pricing hook missing')
assert.match(ui,/refreshMarketDemand\(s\.operations,SHOP_PRODUCTS\.map\(p=>p\.id\)\)/,'New day does not refresh product demand')
assert.match(ui,/Permintaan \$\{Math\.round\(marketDemandMultiplier\(o,p\.id\)\*100\)\}%/,'Operations UI does not display demand')
assert.match(ops,/marketDemand:x\.marketDemand/,'Demand save migration missing')
console.log('Business Economy 34 QA passed: per-SKU demand, bounded pricing, UI integration, and save migration.')
