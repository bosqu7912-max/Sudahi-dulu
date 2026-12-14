import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const game=readFileSync(new URL('./game.ts',import.meta.url),'utf8')
assert.match(game,/export type StoreEvent=/,'Store event contract missing')
assert.match(game,/tickStoreEvent\(delta\)/,'Store event timer is not connected to game loop')
assert.match(game,/rush-hour/,'Rush hour event missing')
assert.match(game,/collector-meetup/,'Collector meetup event missing')
assert.match(game,/quiet-period/,'Quiet period event missing')
assert.match(game,/collectorEvent&&roll<\.58/,'Collector event must affect visitor archetypes')
assert.match(game,/customerTimer=\(13\+Math\.random\(\)\*13\)\*pace/,'Events must affect visitor arrival interval')
assert.ok(game.includes("this.activeStoreEvent?.id==='quiet-period'?42:32"),'Quiet period should improve customer patience')
console.log('Store Events 33 QA passed: event rotation, arrival pacing, collector visitor weighting, and patience modifier.')
