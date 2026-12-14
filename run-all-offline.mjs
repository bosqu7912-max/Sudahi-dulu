// Runs EVERY non-quarantined test file through the offline harness (Node type-stripping + vitest shim).
// This is a dependency-free regression net; real Vitest (`npm test`) remains the authoritative runner.
// QUARANTINE must stay in sync with test.exclude in vite.config.ts (retired-platformer tests, see CP68 notes).
import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const QUARANTINE = new Set(['level.test.ts', 'game-tutorial.test.ts', 'player-jump.test.ts', 'tuning.test.ts'])
const files = [
  ...readdirSync('.').filter(f => f.endsWith('.test.ts')),
  ...readdirSync('tests').filter(f => f.endsWith('.test.ts')).map(f => `tests/${f}`),
].filter(f => !QUARANTINE.has(f)).sort()
console.log(`offline harness: ${files.length} test files (${QUARANTINE.size} quarantined)`)
const r = spawnSync('sh', ['tools/test.sh', ...files], { stdio: 'inherit' })
process.exit(r.status ?? 1)
