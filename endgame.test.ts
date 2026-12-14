import { describe,it,expect } from 'vitest'
import { defaultEndgameState,sanitizeEndgameState,startEndgame,resolveEndgameStage } from './endgame'
import { defaultMarketState,parseMarketSave } from './market'

describe('Nexus Ascension endgame',()=>{
 it('keeps the gauntlet locked until World Champion progression unlocks it',()=>{const s=defaultEndgameState();expect(startEndgame(s).ok).toBe(false);expect(sanitizeEndgameState({},true).unlocked).toBe(true)})
 it('starts once and prevents parallel runs',()=>{const s=defaultEndgameState();s.unlocked=true;expect(startEndgame(s).ok).toBe(true);expect(startEndgame(s).ok).toBe(false);expect(s.stage).toBe(1)})
 it('advances sequentially and pays each cleared stage once',()=>{const s=defaultEndgameState();s.unlocked=true;startEndgame(s);for(let i=1;i<=4;i++){const r=resolveEndgameStage(s,true);expect(r.ok).toBe(true);expect(r.completed).toBe(false);expect(s.stage).toBe(i+1)}const r=resolveEndgameStage(s,true);expect(r.completed).toBe(true);expect(s.completedRuns).toBe(1);expect(s.active).toBe(false);expect(s.totalCash).toBe(5550);expect(s.totalExp).toBe(1170)})
 it('ends a failed run but preserves best stage and prior clears',()=>{const s=defaultEndgameState();s.unlocked=true;startEndgame(s);resolveEndgameStage(s,true);const r=resolveEndgameStage(s,false);expect(r.ok).toBe(true);expect(s.active).toBe(false);expect(s.stage).toBe(0);expect(s.bestStage).toBe(1);expect(s.clears).toBe(1)})
 it('migrates existing World Champion saves into an unlocked endgame state',()=>{const legacy=defaultMarketState() as any;legacy.championship.grandChampionDefeated=true;delete legacy.endgame;const loaded=parseMarketSave(JSON.stringify(legacy));expect(loaded.endgame.unlocked).toBe(true);expect(loaded.endgame.active).toBe(false)})
 it('sanitizes corrupt and legacy state without granting active progress',()=>{const s=sanitizeEndgameState({unlocked:true,active:true,stage:99,bestStage:900,clears:-1,totalCash:Infinity,lastResult:'invalid'});expect(s.active).toBe(false);expect(s.stage).toBe(0);expect(s.bestStage).toBe(5);expect(s.clears).toBe(0);expect(s.lastResult).toBe('none')})
})
