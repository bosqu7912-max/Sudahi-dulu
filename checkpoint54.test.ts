import { describe,it,expect } from 'vitest'
import { awardWorldChampion, championshipTierReady, defaultChampionshipState, qualifyChampionshipTier, sanitizeChampionshipState } from './championship'
import { defaultMarketState, parseMarketSave } from './market'

describe('Checkpoint 54 world championship endgame',()=>{
  it('requires the full ordered qualification ladder before the world final',()=>{
    const state=defaultChampionshipState()
    expect(championshipTierReady(state,'World',100,100)).toBe(false)
    const rules=[['District',0,0,0],['City',3,1,100],['Regional',8,3,250],['National',15,7,500],['World',25,15,1000]] as const
    for(const [tier,wins,ranked,fee] of rules){
      const result=qualifyChampionshipTier(state,tier,wins,ranked,fee+1000,1000+state.qualifiedTiers.length)
      expect(result.ok).toBe(true)
    }
    expect(state.qualifiedTiers).toEqual(['District','City','Regional','National','World'])
  })
  it('creates a single persistent world champion trophy after a legitimate final win',()=>{
    const state=defaultChampionshipState()
    state.qualifiedTiers=['District','City','Regional','National','World']
    expect(awardWorldChampion(state,12345)).toBe(true)
    expect(awardWorldChampion(state,12346)).toBe(false)
    const trophy=state.trophies.find(item=>item.id==='world-champion-overlord')
    expect(trophy?.name).toBe('World Champion Trophy')
    expect(trophy?.earnedAt).toBe(12345)
    expect(sanitizeChampionshipState(JSON.parse(JSON.stringify(state))).trophies.some(item=>item.id===trophy?.id&&item.name===trophy?.name)).toBe(true)
  })
  it('preserves earned trophy records through the complete market save round trip',()=>{
    const market=defaultMarketState()
    market.championship.qualifiedTiers=['District','City','Regional','National','World']
    expect(awardWorldChampion(market.championship,777)).toBe(true)
    const loaded=parseMarketSave(JSON.stringify(market))
    expect(loaded.championship.grandChampionDefeated).toBe(true)
    expect(loaded.championship.trophies.some(t=>t.id==='world-champion-overlord')).toBe(true)
  })
  it('preserves trophy archive records beyond the physical display capacity',()=>{
    const state=defaultChampionshipState()
    state.trophies=Array.from({length:40},(_,i)=>({id:`trophy-${i}`,name:`Trophy ${i}`,description:'earned',earnedAt:i,source:'QA'}))
    const loaded=sanitizeChampionshipState(state)
    expect(loaded.trophies).toHaveLength(40)
    expect(loaded.trophies.at(-1)?.id).toBe('trophy-39')
  })
})
