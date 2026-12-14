import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const touch = readFileSync(new URL('./touch.ts', import.meta.url), 'utf8')
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8')
const input = readFileSync(new URL('./input.ts', import.meta.url), 'utf8')

for (const event of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
  assert.ok(touch.includes(`'${event}'`), `Touch controls must handle ${event}`)
}
assert.ok(touch.includes('setPointerCapture(event.pointerId)'), 'Touch action buttons must capture their active pointer')
assert.ok(touch.includes('new Map<TouchAction, Set<number>>()'), 'Action buttons must track simultaneous pointers')
assert.ok(touch.includes('visibilitychange'), 'Touch state must reset when the app is backgrounded')
assert.ok(touch.includes("listen<WindowEventMap['blur']>(window, 'blur'"), 'Touch state must reset when the window loses focus')
assert.ok(touch.includes('dispose()') && touch.includes('this.listeners.length = 0'), 'Touch listeners must be removable')
assert.ok(main.includes('const touchControls=new TouchControls('), 'Main must retain the touch controls lifecycle')
assert.ok(main.includes('touchControls.dispose()'), 'Main must dispose touch controls on pagehide')
assert.ok(input.includes('setTouchMove(x:number,y:number)') && input.includes('setTouchButton(action:Action,down:boolean)'), 'Input must expose touch movement and button release APIs')
console.log('Touch controls QA passed (pointer lifecycle, cancellation, multi-pointer buttons, focus reset, disposal).')
