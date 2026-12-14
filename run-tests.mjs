// Usage: node --import ./tools/register.mjs tools/run-tests.mjs <test files...>
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const files = process.argv.slice(2); let totalFail = 0
for (const f of files) {
  const shim = await import(pathToFileURL(resolve('tools/vitest-shim.mjs')).href)
  try { await import(pathToFileURL(resolve(f)).href) } catch (e) { console.log(`[${f}] LOAD ERROR: ${e.message.split('\n')[0]}`); totalFail++; continue }
  totalFail += await shim.runAll(f)
}
process.exit(totalFail ? 1 : 0)
