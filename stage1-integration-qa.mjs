import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const failures = [];

for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
  if (!command.startsWith('node ')) continue;
  const target = command.slice(5).trim().split(/\s+/)[0];
  if (!fs.existsSync(path.join(root, target))) failures.push(`package script ${name} points to missing file ${target}`);
}

if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
console.log('PASS all package node-script targets exist');

const audits = [
  'android-ci-preflight.mjs',
  'v322-visual-qa.mjs',
  'v323-visual-qa.mjs',
  'v40-city-qa.mjs',
  'integration-audit58.mjs',
  'endgame59-qa.mjs',
  'landscape-display-qa.mjs',
  'touch-controls-qa.mjs',
  'expansion27-qa.mjs',
  'business-expansion-qa.mjs',
  'business-management-qa.mjs',
  'world-expansion-qa.mjs',
  'npc-life-qa.mjs',
  'store-events33-qa.mjs',
  'business-economy34-qa.mjs',
  'customer-loyalty35-qa.mjs',
  'staff-management36-qa.mjs',
  'employee-training37-qa.mjs',
  'employee-scheduling38-qa.mjs',
  'employee-behavior39-qa.mjs',
  'employee-recruitment40-qa.mjs',
  'business-automation41-qa.mjs',
  'business-finance42-qa.mjs',
  'customer-reputation43-qa.mjs',
  'customer-shopping44-qa.mjs',
  'competitor-market45-qa.mjs',
  'empire-qa.mjs',
  'global-trading-qa.mjs',
  'card-polish-qa.mjs',
  'backup-transaction61-qa.mjs',
  'manufacturing-qa.mjs',
  'custom-booster-qa.mjs',
];

for (const audit of audits) {
  if (!fs.existsSync(path.join(root, audit))) {
    console.error(`FAIL required Stage 1 audit is missing: ${audit}`);
    process.exit(1);
  }
  console.log(`\n===== Stage 1 QA: ${audit} =====`);
  const result = spawnSync(process.execPath, [audit], {
    cwd: root,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(`FAIL ${audit}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`FAIL ${audit}: exited with status ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

console.log(`\nStage 1 cumulative source QA passed (${audits.length} audit scripts + package-script integrity).`);
