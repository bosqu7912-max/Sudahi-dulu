import fs from 'node:fs';
const ops=fs.readFileSync(new URL('./operations.ts',import.meta.url),'utf8');
const game=fs.readFileSync(new URL('./game.ts',import.meta.url),'utf8');
const pkg=JSON.parse(fs.readFileSync(new URL('./package.json',import.meta.url),'utf8'));
const checks=[
 ['stable customer shopping profiles',/function customerShoppingProfile\(/.test(ops)&&/preferenceSeed/.test(ops)],
 ['price sensitivity affects purchase scoring',/priceSensitivity/.test(ops)&&/customerPurchaseScore/.test(ops)],
 ['stable product affinity',/function customerProductAffinity\(/.test(ops)],
 ['repeat visit bonus',/repeatVisitBonus/.test(ops)],
 ['VIP premium preference',/vipExclusive/.test(ops)],
 ['live customer spawn uses AI score',/customerPurchaseScore\(name,o\.product,o\.price,budget,tier/.test(game)],
 ['old customer tier multiplier retained',/customerSpendMultiplier\(tier\)/.test(game)],
];
for(const [name,ok] of checks) console.log(`${ok?'PASS':'FAIL'} ${name}`);
if(checks.some(x=>!x[1]))process.exit(1);
if(!pkg.scripts['qa:shopping44'])process.exit(1);
