import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const world=readFileSync(new URL('./world.ts',import.meta.url),'utf8')
const renderer=readFileSync(new URL('./renderer.ts',import.meta.url),'utf8')
const css=readFileSync(new URL('./main.css',import.meta.url),'utf8')
assert.match(world,/compactHolo/)
assert.match(world,/revealBurstVelocities/)
assert.match(world,/RARITY_COLORS\[cardDef\.rarity\]/)
assert.match(world,/obj\.rotation\.y=\(1-eased\)\*Math\.PI\*1\.7/)
assert.match(world,/m instanceof THREE\.ShaderMaterial\)m\.dispose\(\)/)
assert.match(renderer,/mobileCap = coarse \? 1\.25/)
assert.match(css,/boosterCardReveal/)
assert.match(css,/prefers-reduced-motion:reduce/)
console.log('V3.2.2 visual feature assertions: 8 passed, 0 failed')
