import fs from 'node:fs';
const root=new URL('.',import.meta.url);const read=n=>fs.readFileSync(new URL(n,root),'utf8');
const ops=read('operations.ts'),game=read('game.ts'),ui=read('ui.ts'),tests=read('operations.test.ts');
const checks=[
 ['persisted review metrics',/reviews:\{count:number;ratingTotal:number;positive:number;negative:number;complaints:number;lastRating:number\}/.test(ops)&&/reviews:\{count:0,ratingTotal:0,positive:0,negative:0,complaints:0,lastRating:0\}/.test(ops)],
 ['safe legacy migration',/reviews:\{count:Math\.floor\(n\(\(x as any\)\.reviews\?\.count/.test(ops)],
 ['customer feedback function',/export function recordCustomerFeedback/.test(ops)],
 ['bounded traffic multiplier',/Math\.max\(\.75,Math\.min\(1\.4/.test(ops)],
 ['reputation affects visitor arrival',/customerTrafficMultiplier\(state\.operations\)/.test(game)],
 ['POS and PC outcomes record feedback',/recordCustomerFeedback\(s\.operations,c\.name/.test(game)],
 ['review dashboard',/CUSTOMER REPUTATION & PUBLIC REVIEWS/.test(ui)&&/customerTrafficMultiplier\(o\)/.test(ui)],
 ['automated unit coverage',/records customer reviews/.test(tests)&&/review quality and service quality/.test(tests)]
];let failed=false;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed=true}if(failed)process.exit(1);
