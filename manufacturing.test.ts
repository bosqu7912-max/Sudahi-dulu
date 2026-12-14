import { describe, expect, it } from 'vitest'
import { defaultMarketState, parseMarketSave } from './market'
import { advancePrintJobs, buyManufacturingFacility, buyPrintMachine, claimPrintRun, sanitizeManufacturingState, startPrintRun } from './manufacturing'

describe('V4.0 card manufacturing and publishing',()=>{
  it('migrates older saves with an empty manufacturing facility state',()=>{
    const legacy=defaultMarketState() as any;delete legacy.manufacturing
    const loaded=parseMarketSave(JSON.stringify(legacy))
    expect(loaded.manufacturing.facilityOwned).toBe(false)
    expect(loaded.manufacturing.jobs).toEqual([])
  })
  it('requires a facility and printer before starting production',()=>{
    const s=defaultMarketState();s.cash=10000
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(false)
    expect(buyManufacturingFacility(s).ok).toBe(true)
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(false)
    expect(buyPrintMachine(s,'printer').ok).toBe(true)
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(true)
  })
  it('charges cash and materials at job start and only adds copies after publication',()=>{
    const s=defaultMarketState();s.cash=10000;s.materials.digitalFragments=100
    buyManufacturingFacility(s);buyPrintMachine(s,'printer')
    const before=s.collection['cyber-agent'],cash=s.cash,fragments=s.materials.digitalFragments
    const run=startPrintRun(s,'cyber-agent',5)
    expect(run.ok).toBe(true);expect(s.cash).toBeLessThan(cash);expect(s.materials.digitalFragments).toBe(fragments-10)
    expect(s.collection['cyber-agent']).toBe(before)
    const job=run.job!;advancePrintJobs(s,10000)
    expect(s.manufacturing.jobs[0].status).toBe('ready')
    expect(claimPrintRun(s,job.id).ok).toBe(true)
    expect(s.collection['cyber-agent']).toBe(before+5)
    expect(s.cardCopies['cyber-agent'].slice(-5).every(c=>c.provenance.includes(`ED ${job.edition}`))).toBe(true)
    expect(new Set(s.cardCopies['cyber-agent'].map(c=>c.serial)).size).toBe(s.cardCopies['cyber-agent'].length)
  })
  it('prevents overspending, unsupported card ids, excess machines and duplicate claims',()=>{
    const s=defaultMarketState();s.cash=100000;buyManufacturingFacility(s);buyPrintMachine(s,'printer')
    expect(startPrintRun(s,'unknown-card',1).ok).toBe(false)
    expect(buyPrintMachine(s,'printer').ok).toBe(true);expect(buyPrintMachine(s,'printer').ok).toBe(true);expect(buyPrintMachine(s,'printer').ok).toBe(false)
    const job=startPrintRun(s,'cyber-agent',1).job!;advancePrintJobs(s,1000)
    expect(claimPrintRun(s,job.id).ok).toBe(true);expect(claimPrintRun(s,job.id).ok).toBe(false)
  })
  it('foil and cutter machines improve quality and enforce extra material requirements',()=>{
    const s=defaultMarketState();s.cash=100000;s.materials.digitalFragments=100;s.materials.cyberCores=2;s.materials.dataCrystals=2
    buyManufacturingFacility(s);buyPrintMachine(s,'printer');buyPrintMachine(s,'foil-press');buyPrintMachine(s,'cutter')
    const job=startPrintRun(s,'cyber-agent',5).job!
    expect(job.quality).toBeGreaterThan(58);expect(s.materials.cyberCores).toBe(1);expect(s.materials.dataCrystals).toBe(1)
    const short=defaultMarketState();short.cash=100000;short.materials.digitalFragments=100;short.materials.cyberCores=0;buyManufacturingFacility(short);buyPrintMachine(short,'printer');buyPrintMachine(short,'foil-press')
    expect(startPrintRun(short,'cyber-agent',1).ok).toBe(false)
  })
  it('requires an owned master card before printing',()=>{
    const s=defaultMarketState();s.cash=100000;s.collection['cyber-agent']=0;buyManufacturingFacility(s);buyPrintMachine(s,'printer')
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(false)
    s.collection['cyber-agent']=1
    expect(startPrintRun(s,'cyber-agent',1).ok).toBe(true)
  })
  it('caps restored machine counts to supported physical capacity',()=>{
    const state=sanitizeManufacturingState({version:1,facilityOwned:true,machines:[
      {id:'p1',type:'printer'},{id:'p2',type:'printer'},{id:'p3',type:'printer'},{id:'p4',type:'printer'},
      {id:'f1',type:'foil-press'},{id:'f2',type:'foil-press'},{id:'c1',type:'cutter'},{id:'c2',type:'cutter'}
    ]})
    expect(state.machines.filter(x=>x.type==='printer')).toHaveLength(3)
    expect(state.machines.filter(x=>x.type==='foil-press')).toHaveLength(1)
    expect(state.machines.filter(x=>x.type==='cutter')).toHaveLength(1)
  })
  it('sanitizes malformed manufacturing save data',()=>{
    const state=sanitizeManufacturingState({version:1,facilityOwned:true,machines:[{id:'p',type:'printer'}],jobs:[{id:'bad',cardId:'not-real',status:'ready'}],printedCopies:-4})
    expect(state.facilityOwned).toBe(true);expect(state.machines).toHaveLength(1);expect(state.jobs).toHaveLength(0);expect(state.printedCopies).toBe(0)
  })
})
