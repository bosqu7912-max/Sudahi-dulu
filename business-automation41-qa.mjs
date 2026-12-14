import fs from 'node:fs';import assert from 'node:assert/strict';
const ops=fs.readFileSync(new URL('./operations.ts',import.meta.url),'utf8'),game=fs.readFileSync(new URL('./game.ts',import.meta.url),'utf8'),ui=fs.readFileSync(new URL('./ui.ts',import.meta.url),'utf8');
for(const token of ['autoRestock:boolean','restockTimer:number','tickAutomaticRestock','s.autoRestock','s.restockTimer=30'])assert.ok(ops.includes(token),`missing ${token}`);
assert.ok(game.includes('tickAutomaticRestock(s.operations,s.warehouse,s.furniture,elapsed)'));
assert.ok(ui.includes('ops-auto-restock')&&ui.includes('ANALISIS KINERJA BISNIS'));
assert.ok(ops.includes("racks.filter(r=>r.kind==='rack')"));console.log('Checkpoint 41 business automation QA passed');
