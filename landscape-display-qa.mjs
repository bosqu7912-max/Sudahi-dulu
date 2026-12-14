import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./main.css', import.meta.url), 'utf8')
const renderer = readFileSync(new URL('./renderer.ts', import.meta.url), 'utf8')
const touch = readFileSync(new URL('./touch.ts', import.meta.url), 'utf8')
const manifestScript = readFileSync(new URL('./android-set-landscape.mjs', import.meta.url), 'utf8')

assert.match(css, /orientation:\s*landscape/, 'Missing landscape layout rules')
assert.match(css, /max-height:\s*420px/, 'Missing short-landscape layout rules')
assert.match(css, /safe-[tblr]/, 'Missing safe-area inset support')
assert.match(css, /\.mobile-controls[\s\S]*\.interact-touch/, 'Missing landscape touch-control layout')
assert.match(renderer, /new ResizeObserver/, 'Renderer must observe canvas size changes')
assert.match(renderer, /orientationchange/, 'Renderer must respond to device rotation')
assert.match(renderer, /visualViewport\?\.addEventListener\('resize'/, 'Renderer must respond to visual viewport changes')
assert.match(renderer, /resizeObserver\?\.disconnect\(\)/, 'Renderer must dispose resize observer')
assert.match(touch, /event\.clientX < window\.innerWidth \* 0\.48/, 'Touch movement/look split is missing')
assert.match(manifestScript, /android:screenOrientation="landscape"/, 'Android orientation patch must lock landscape')
console.log('Landscape display QA passed (CSS, short viewport, safe areas, touch HUD, renderer resize lifecycle, Android orientation).')
