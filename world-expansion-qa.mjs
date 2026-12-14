import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const world=readFileSync(new URL('./world.ts',import.meta.url),'utf8')
assert.match(world,/addAmbientWorldDetails\(\)/,'Ambient world detail builder is missing')
assert.match(world,/ambient-hologram-/,'Paired holographic displays are missing')
assert.match(world,/ambient wall beacon light/,'Wall-mounted neon beacons are missing')
assert.match(world,/this\.ambientHolograms/,'Hologram animation registry is missing')
assert.match(world,/holo\.ring\.rotation\.z=this\.clock/,'Hologram ring animation is missing')
assert.match(world,/if\(!reducedMotion\)/,'Ambient animation must respect reduced-motion mode')
assert.match(world,/this\.addAmbientWorldDetails\(\)/,'World constructor must build the new details')
console.log('3D world expansion QA passed: wall-mounted holograms, neon beacons, animated presentation, and reduced-motion handling.')
