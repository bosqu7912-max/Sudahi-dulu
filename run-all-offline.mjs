import { spawnSync } from 'node:child_process'

const r = spawnSync('npm', ['test'], { stdio: 'inherit' })
if (r.error) throw r.error
process.exit(r.status ?? 1)
