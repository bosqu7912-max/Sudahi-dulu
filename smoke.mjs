// HTTP smoke test for the built, static game. This verifies distribution files only;
// game input and WebGL behavior remain covered by unit tests/manual device testing.
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

const port = 4300 + Math.floor(Math.random() * 500)
const base = `http://127.0.0.1:${port}`
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
let ok = false
try {
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch(base); if (r.ok) { ok = true; break } } catch {}
    await delay(125)
  }
  if (!ok) throw new Error('Vite Preview tidak merespons.')
  const htmlResponse = await fetch(base)
  const html = await htmlResponse.text()
  if (!html.includes('Hacker Card Market Simulator') || !html.includes('id="game"')) throw new Error('HTML entrypoint atau metadata game tidak ditemukan.')
  const refs = [...html.matchAll(/(?:src|href)="((?:\.\/)?assets\/[^\"]+)"/g)].map(m => `/${m[1].replace(/^\.\//, '')}`)
  if (refs.length < 2) throw new Error('Aset produksi JS/CSS tidak ditemukan di HTML.')
  for (const path of refs) {
    const response = await fetch(`${base}${path}`)
    if (!response.ok) throw new Error(`Aset gagal dimuat (${response.status}): ${path}`)
    const body = await response.text()
    if (!body.length) throw new Error(`Aset kosong: ${path}`)
  }
  const built = await readFile('dist/index.html', 'utf8')
  console.log(`smoke: OK — HTML valid dan ${refs.length} aset produksi merespons HTTP 200 (${built.length} chars).`)
} catch (error) {
  console.error(`smoke: FAIL — ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  server.kill('SIGTERM')
}
