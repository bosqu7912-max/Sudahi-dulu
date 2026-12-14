import fs from 'node:fs';
const read=(f)=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const ops=read('./operations.ts'),ui=read('./ui.ts'),game=read('./game.ts');
const checks=[
 ['daily COGS ledger',/dailyCogs:number/.test(ops)&&/s\.dailyCogs\+=cost/.test(ops)],
 ['14-day report history',/reportHistory:Array/.test(ops)&&/slice\(-14\)/.test(ops)],
 ['categorized daily expense report',/electricity:n\(r\.electricity/.test(ops)&&/wages:n\(r\.wages/.test(ops)],
 ['PC lifetime earnings',/totalEarned:number/.test(ops)&&/booth\.totalEarned=/.test(game)],
 ['financial dashboard UI',/FINANCIAL INTELLIGENCE/.test(ui)&&/PENDAPATAN PER PC/.test(ui)],
 ['loss warning UI',/PERINGATAN: estimasi operasional hari ini sedang merugi/.test(ui)],
];
for(const [name,ok] of checks)console.log(`${ok?'PASS':'FAIL'} ${name}`);
if(checks.some(([,ok])=>!ok))process.exit(1);
