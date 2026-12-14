import fs from 'node:fs';
const source=fs.readFileSync(new URL('./manufacturing.ts',import.meta.url),'utf8');
const ui=fs.readFileSync(new URL('./ui.ts',import.meta.url),'utf8');
const checks=[
 ['recipe requires five unique owned cards',source.includes('m.boosterRecipe.length!==5')&&source.includes('s.collection[cardId]??0)<1')],
 ['packaging charges cash and materials',source.includes('const cost=180,fragments=10,cores=1')],
 ['inventory has a hard cap',source.includes('boosterInventory.length>=100')],
 ['pack opening consumes inventory entry',source.includes('m.boosterInventory.splice(index,1)')],
 ['pack UI actions are wired', ['mfg-pack-add','mfg-pack-remove','mfg-pack-create','mfg-pack-open'].every(x=>ui.includes(x))],
 ['save sanitizer handles recipe, inventory and retail listings',source.includes('boosterRecipe:Array.isArray')&&source.includes('boosterInventory:Array.isArray')&&source.includes('boosterListings:Array.isArray')],
 ['retail listings validate price and prevent overselling',source.includes('price<1||price>999999')&&source.includes('item.stock<1')],
 ['retail UI exposes player price and sale controls',ui.includes('data-booster-price')&&ui.includes('mfg-pack-list')&&ui.includes('mfg-pack-sell')],
];
for(const [name,ok] of checks)console.log(`${ok?'PASS':'FAIL'} ${name}`);
if(checks.some(x=>!x[1]))process.exit(1);
console.log(`Custom booster source QA passed (${checks.length}/${checks.length}).`);
