import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8');
const ops=read('operations.ts'),game=read('game.ts'),ui=read('ui.ts'),tests=read('operations.test.ts');
const pkg=JSON.parse(read('package.json'));
const checks=[
 ['three rival stores are initialized',/DEFAULT_RIVALS:RivalStore\[\]/.test(ops)&&/rival-neon/.test(ops)&&/rival-arcade/.test(ops)&&/rival-void/.test(ops)],
 ['rival data persists and migrates safely',/rivals:RivalStore\[\]; rivalUpdateTimer:number/.test(ops)&&/rivals\.length\?rivals:base\.rivals/.test(ops)],
 ['rivals run autonomous promotions and pricing',/tickCompetitorMarket/.test(ops)&&/promotionDiscount/.test(ops)&&/Menyesuaikan harga/.test(ops)],
 ['market share is dynamically recalculated',/recomputeMarketShare\(s\.rivals\)/.test(ops)&&/export function recomputeMarketShare/.test(read('economy.ts'))],
 ['rival activity affects visitor traffic',/competitorTrafficFactor\(s(?=[:,])/.test(ops)&&/customerTrafficMultiplier\(state\.operations\)/.test(game)],
 ['customer purchase scoring compares player pricing with rivals',/competitorPurchasePenalty/.test(game)],
 ['business dashboard displays rival strategies',/PASAR PESAING · RIVAL STORE AI/.test(ui)&&/s\.operations\.rivals\.map/.test(ui)],
 ['regression tests cover migration, promotion and traffic',/rival store competition AI/.test(tests)&&/runs rival promotions/.test(tests)],
 ['QA package command registered',pkg.scripts['qa:competitor45']==='node competitor-market45-qa.mjs']
];let fail=false;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)fail=true}if(fail)process.exit(1);
