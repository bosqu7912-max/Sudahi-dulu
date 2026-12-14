import { describe,it,expect } from 'vitest'
import { CityEventStore,getDailyCityEvent } from './city-events'
class MemoryStorage{data=new Map<string,string>();getItem(k:string){return this.data.get(k)??null}setItem(k:string,v:string){this.data.set(k,v)}}
describe('daily Neon District events',()=>{
 it('rotates event definitions by local calendar day',()=>{expect(getDailyCityEvent(new Date(2026,0,1).getTime()).id).not.toBe(getDailyCityEvent(new Date(2026,0,2).getTime()).id)})
 it('allows one event claim per local day and persists the claim',()=>{const storage=new MemoryStorage(),e=new CityEventStore(storage),today=new Date(2026,4,4).getTime();const reward=e.claim(today);expect(reward).not.toBeNull();expect(e.claim(today)).toBeNull();const reloaded=new CityEventStore(storage);expect(reloaded.claim(today)).toBeNull()})
})
 it('exports and restores the daily claim marker',()=>{const a=new CityEventStore(new MemoryStorage()),now=Date.now();a.claim(now);const b=new CityEventStore(new MemoryStorage());expect(b.importState(a.exportState())).toBe(true);expect(b.claim(now)).toBeNull()})
