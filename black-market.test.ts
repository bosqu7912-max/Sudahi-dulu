import {describe,it,expect} from 'vitest'
import {getDailyBlackMarketOffers,BlackMarketStore} from './black-market'
import {defaultMarketState} from './market'
class MemoryStorage{data=new Map<string,string>();getItem(k:string){return this.data.get(k)??null}setItem(k:string,v:string){this.data.set(k,v)}}
describe('Dynamic Black Market',()=>{
 it('rotates limited rare-card offers by local day',()=>{const a=getDailyBlackMarketOffers(new Date(2026,0,1).getTime()),b=getDailyBlackMarketOffers(new Date(2026,0,2).getTime());expect(a).toHaveLength(4);expect(a.map(x=>x.id)).not.toEqual(b.map(x=>x.id));expect(a.every(x=>x.stock===1)).toBe(true);expect(['Legendary','Mythic']).toContain(a[3].card.rarity)})
 it('sells a limited offer once and records its provenance',()=>{const storage=new MemoryStorage(),store=new BlackMarketStore(storage),s=defaultMarketState(),offer=store.offers[0];s.cash=999999;const before=s.collection[offer.cardId]??0;expect(store.buy(s,offer.id).ok).toBe(true);expect(s.collection[offer.cardId]).toBe(before+1);expect(s.cardMeta[offer.cardId].provenance).toContain('BLACK MARKET');expect(store.buy(s,offer.id).ok).toBe(false)})
})
 it('exports and restores limited daily stock state',()=>{const a=new BlackMarketStore(new MemoryStorage()),s=defaultMarketState();s.cash=999999;const offer=a.offers[0];a.buy(s,offer.id);const b=new BlackMarketStore(new MemoryStorage());expect(b.importState(a.exportState())).toBe(true);expect(b.isBought(offer.id)).toBe(true)})
