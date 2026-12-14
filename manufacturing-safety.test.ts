import { describe, expect, it } from 'vitest'
import { defaultMarketState } from './market'
import { buyManufacturingFacility, buyPrintMachine, sanitizeManufacturingState, startPrintRun } from './manufacturing'

describe('V4.0 manufacturing production safety',()=>{
  it('requires an owned master card before starting a print run',()=>{
    const s=defaultMarketState();s.cash=100000;s.collection['cyber-agent']=0
    buyManufacturingFacility(s);buyPrintMachine(s,'printer')
    const before={cash:s.cash,fragments:s.materials.digitalFragments,jobs:s.manufacturing.jobs.length}
    const denied=startPrintRun(s,'cyber-agent',1)
    expect(denied.ok).toBe(false)
    expect(s.cash).toBe(before.cash)
    expect(s.materials.digitalFragments).toBe(before.fragments)
    expect(s.manufacturing.jobs).toHaveLength(before.jobs)
    s.collection['cyber-agent']=1
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(true)
  })
  it('sanitizes save data to the actual machine purchase limits',()=>{
    const state=sanitizeManufacturingState({version:1,facilityOwned:true,machines:[
      {id:'p1',type:'printer'},{id:'p2',type:'printer'},{id:'p3',type:'printer'},{id:'p4',type:'printer'},
      {id:'f1',type:'foil-press'},{id:'f2',type:'foil-press'},{id:'c1',type:'cutter'},{id:'c2',type:'cutter'}
    ]})
    expect(state.machines.filter(x=>x.type==='printer')).toHaveLength(3)
    expect(state.machines.filter(x=>x.type==='foil-press')).toHaveLength(1)
    expect(state.machines.filter(x=>x.type==='cutter')).toHaveLength(1)
  })
})
