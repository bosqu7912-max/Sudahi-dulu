import fs from 'node:fs';
const ops=fs.readFileSync(new URL('./operations.ts',import.meta.url),'utf8');
const ui=fs.readFileSync(new URL('./ui.ts',import.meta.url),'utf8');
const checks=[
 ['candidate model persisted',/candidates:EmployeeCandidate\[\]/.test(ops)&&/const candidates=Array\.isArray/.test(ops)],
 ['candidate generation',/makeEmployeeCandidates\(day:number\)/.test(ops)],
 ['candidate recruitment',/hireEmployeeCandidate\(/.test(ops)],
 ['employee morale and performance',/morale:number;performance:number/.test(ops)],
 ['bonus system',/rewardEmployee\(/.test(ops)&&/ops-bonus/.test(ui)],
 ['candidate UI and handlers',/REKRUTMEN · KANDIDAT TERSEDIA/.test(ui)&&/ops-hire-candidate/.test(ui)],
 ['daily candidate refresh',/refreshEmployeeCandidates\(s\.operations\)/.test(ui)],
 ['legacy employee hire defaults',/morale:75,performance:50/.test(ops)]
];
for(const [name,ok] of checks) console.log(`${ok?'PASS':'FAIL'} ${name}`);
if(checks.some(([,ok])=>!ok)) process.exit(1);
console.log(`Checkpoint 40 static QA passed (${checks.length} checks).`);
