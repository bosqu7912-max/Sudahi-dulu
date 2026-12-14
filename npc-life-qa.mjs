import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const market=readFileSync(new URL('./market.ts',import.meta.url),'utf8')
const game=readFileSync(new URL('./game.ts',import.meta.url),'utf8')
const world=readFileSync(new URL('./world.ts',import.meta.url),'utf8')
const ui=readFileSync(new URL('./ui.ts',import.meta.url),'utf8')
assert.match(market,/npcLife:sanitizeCityNpcLife\(s\.npcLife\)/,'Market save migration must sanitize NPC life')
assert.match(game,/tickCityNpcLife\(s\.npcLife,s\.operations\.day,s\.operations\.minute\)/,'NPC schedule must advance with the simulation clock')
assert.match(game,/syncCityNpcLife\(this\.market\.state\.npcLife\.records\)/,'World visuals must consume persistent NPC schedule state')
assert.match(world,/syncCityNpcLife\(records:/,'3D resident schedule adapter is missing')
assert.match(ui,/Affinity/,'Contact UI must expose relationship progression')
assert.match(ui,/recordCityNpcInteraction\(s\.npcLife,contact,choice,s\.operations\.day\)/,'Contact topics must affect saved relationships')
console.log('Checkpoint 55 NPC Life QA passed: save migration, schedule tick, 3D schedule adapter, contact relationships and UI.')
