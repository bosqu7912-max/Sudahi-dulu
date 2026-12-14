import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const capacitor = readFileSync(new URL('./capacitor.config.ts', import.meta.url), 'utf8')
const requiredFiles = [
  'index.html', 'main.ts', 'main.css', 'vite.config.ts', 'tsconfig.json',
  'cards.ts', 'duel.ts', 'auction.ts', 'black-market.ts', 'market.ts',
  'operations.ts', 'save.ts', 'world.ts', 'game.ts', 'package-lock.json',
  'android/gradlew', 'android/app/build.gradle', 'android/app/src/main/AndroidManifest.xml',
  '.github/workflows/android-apk.yml',
]
for (const file of requiredFiles) {
  assert.ok(existsSync(new URL(`./${file}`, import.meta.url)), `Missing required project file: ${file}`)
}
for (const script of ['typecheck', 'test', 'qa:v40', 'build', 'smoke', 'android:orientation', 'qa:landscape', 'qa:touch', 'qa:expansion27', 'qa:business29']) {
  assert.equal(typeof pkg.scripts?.[script], 'string', `Missing npm script: ${script}`)
}
assert.equal(pkg.dependencies?.['@capacitor/core']?.startsWith('^7.'), true, 'Expected Capacitor 7 runtime')
assert.equal(pkg.devDependencies?.['@capacitor/cli']?.startsWith('^7.'), true, 'Expected Capacitor 7 CLI')
assert.ok(capacitor.includes("appId: 'com.hackmart.simulator'"), 'Unexpected Capacitor appId')
assert.ok(capacitor.includes("webDir: 'dist'"), 'Capacitor webDir must point to dist')
assert.ok(existsSync(new URL('./android-set-landscape.mjs', import.meta.url)), 'Missing Android landscape orientation script')
assert.ok(existsSync(new URL('./landscape-display-qa.mjs', import.meta.url)), 'Missing landscape display QA script')
assert.ok(existsSync(new URL('./touch-controls-qa.mjs', import.meta.url)), 'Missing touch controls QA script')
assert.ok(existsSync(new URL('./expansion27-qa.mjs', import.meta.url)), 'Missing Checkpoint 27 expansion QA script')
assert.ok(existsSync(new URL('./business-expansion-qa.mjs', import.meta.url)), 'Missing Checkpoint 29 business AI QA script')
const workflow = readFileSync(new URL('./.github/workflows/android-apk.yml', import.meta.url), 'utf8')
assert.ok(workflow.includes('npm run android:orientation'), 'Android workflow must apply landscape orientation before sync/build')
const manifest = readFileSync(new URL('./android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8')
assert.match(manifest, /android:screenOrientation="landscape"/, 'Android MainActivity must be locked to landscape')
console.log(`Android CI preflight passed (${requiredFiles.length} core files, ${10} required scripts, Capacitor config, landscape orientation).`)
