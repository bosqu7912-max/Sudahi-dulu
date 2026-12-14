import fs from 'node:fs'
import assert from 'node:assert/strict'

const world = fs.readFileSync(new URL('./world.ts', import.meta.url), 'utf8')
const ui = fs.readFileSync(new URL('./ui.ts', import.meta.url), 'utf8')
const css = fs.readFileSync(new URL('./main.css', import.meta.url), 'utf8')
const duel = fs.readFileSync(new URL('./duel.ts', import.meta.url), 'utf8')
const game = fs.readFileSync(new URL('./game.ts', import.meta.url), 'utf8')
const checks = [
  ['attack anticipation and strike timeline', /Wind-up \(0-\.2\), forward strike/.test(world)],
  ['camera shot transition and recovery', /duelCameraShot/.test(world) && /shot\.lookFrom/.test(world)],
  ['target-aware attack lunge', /targetPos/.test(world) && /duelAttackAnimation/.test(world)],
  ['3D actor synchronization', /actor\.position\.x\+=\(-a\.side\)/.test(world)],
  ['impact slash and particle burst', /TorusGeometry\(\.42/.test(world) && /duelParticles\.burst\(impact\.position/.test(world)],
  ['skill shield and energy rays', /SphereGeometry\(\.7/.test(world) && /CylinderGeometry\(\.018,\.12/.test(world)],
  ['victory and defeat camera framing', /kind==='victory'\?-1\.2:1\.5/.test(world)],
  ['reduced-motion cleanup', /if\(reducedMotion\).*?clearDuelImpact\(\).*?duelCameraShot=null/s.test(world)],
  ['temporary GPU resource cleanup', /private clearDuelImpact\(\)/.test(world) && /materials\.forEach\(\(x:THREE\.Material\)=>x\.dispose\(\)\)/.test(world)],
  ['direct attack UI path', /this\.battleTarget===id&&!this\.d\.game\.duel\?\.opponent\.field\.length/.test(ui)],
  ['cinematic duel banner', /duel-cinematic-banner/.test(ui) && /duelPulse/.test(css)],
  ['AI attack animation callbacks', /onAttack\?\.\(unit\.uid/.test(duel) && /playDuelAttack\(action\.attacker,action\.target,'opponent'\)/.test(game)],
  ['AI animation input lock', /duelSequenceLock/.test(game) && /180\+\(attacks\.length-1\)\*1000\+850/.test(game)],
]
for (const [name, ok] of checks) {
  assert.ok(ok, `FAILED: ${name}`)
  process.stdout.write(`PASS ${name}\n`)
}
process.stdout.write(`\n${checks.length}/${checks.length} V3.2.3 static checks passed.\n`)
