import { CARDS, type CardDef } from './cards'
import { buyBlackMarketOffer, type MarketState } from './market'
import { cityEventDayKey, getDailyCityEvent } from './city-events'
export type BlackMarketOffer={id:string;cardId:string;card:CardDef;seller:string;price:number;condition:number;stock:1}
const SELLERS=['The Veiled Broker','Ghostline Trader','Madame Cipher','Null Cartel','The Archivist']
const hash=(value:string)=>[...value].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
export function getDailyBlackMarketOffers(now=Date.now()):BlackMarketOffer[]{
 const day=cityEventDayKey(now),seed=hash(day),pool=CARDS.filter(c=>['Rare','Epic'].includes(c.rarity)),premium=CARDS.filter(c=>['Legendary','Mythic'].includes(c.rarity)),offers:BlackMarketOffer[]=[],used=new Set<string>()
 const rarityBoost:Record<string,number>={Rare:1,Epic:1.45,Legendary:2.1,Mythic:3.2},eventShift=getDailyCityEvent(now).marketShift
 for(let i=0;i<4&&pool.length;i++){
  let index=(seed+i*17+(i*i*7))%pool.length,card=i===3?premium[(seed+i*11)%premium.length]:pool[index]
  while(used.has(card.id)){index=(index+1)%pool.length;card=i===3?premium[(index+1)%premium.length]:pool[index]}
  used.add(card.id)
  const multiplier=rarityBoost[card.rarity]??1,price=Math.max(80,Math.round((card.atk*15+card.def*13+card.cost*24+55)*multiplier*(1.15+Math.max(-.1,eventShift)))),seller=SELLERS[(seed+i*3)%SELLERS.length],condition=70+((seed+i*13)%31)
  offers.push({id:`${day}-${card.id}`,cardId:card.id,card,seller,price,condition,stock:1})
 }
 return offers
}
export class BlackMarketStore{
 private dayKey=''
 private boughtIds:string[]=[]
 constructor(private storage:Pick<Storage,'getItem'|'setItem'>|undefined=globalThis.localStorage){try{const raw=JSON.parse(storage?.getItem('hackermarket.black-market.v1')||'null');if(raw?.version===1&&typeof raw.dayKey==='string'){this.dayKey=raw.dayKey;this.boughtIds=Array.isArray(raw.boughtIds)?raw.boughtIds.filter((x:unknown)=>typeof x==='string').slice(0,20):[]}}catch{}}
 get offers(){return getDailyBlackMarketOffers()}
 exportState(){return {version:1,dayKey:this.dayKey,boughtIds:[...this.boughtIds]}}
 importState(raw:unknown):boolean{const data=raw as any;if(data?.version!==1||typeof data.dayKey!=='string'||(data.dayKey!==''&&!/^\d{4}-\d{1,2}-\d{1,2}$/.test(data.dayKey))||!Array.isArray(data.boughtIds))return false;this.dayKey=data.dayKey;this.boughtIds=data.boughtIds.filter((x:unknown)=>typeof x==='string').slice(0,20);try{this.storage?.setItem('hackermarket.black-market.v1',JSON.stringify(this.exportState()))}catch{};return true}
 isBought(id:string){return this.dayKey===cityEventDayKey()&&this.boughtIds.includes(id)}
 buy(s:MarketState,offerId:string):{ok:boolean;message:string}{const day=cityEventDayKey();if(this.dayKey!==day){this.dayKey=day;this.boughtIds=[]}const offer=this.offers.find(x=>x.id===offerId);if(!offer)return {ok:false,message:'Penawaran black market sudah berubah.'};if(this.boughtIds.includes(offerId))return {ok:false,message:'Stok penawaran ini sudah habis.'};const result=buyBlackMarketOffer(s,offer.cardId,offer.seller,offer.price,offer.condition);if(!result.ok)return result;this.boughtIds.push(offerId);try{this.storage?.setItem('hackermarket.black-market.v1',JSON.stringify({version:1,dayKey:day,boughtIds:this.boughtIds}))}catch{};return result}
}
