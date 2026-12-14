export type CityEvent={id:string;title:string;description:string;rewardCash:number;rewardFragments:number;rewardCores:number;marketShift:number}
const EVENTS:CityEvent[]=[
 {id:'signal-surge',title:'SIGNAL SURGE',description:'Jaringan kota kelebihan bandwidth. Harga kartu bergerak naik dan operator mendapat bonus fragment.',rewardCash:120,rewardFragments:5,rewardCores:0,marketShift:.055},
 {id:'collector-convergence',title:'COLLECTOR CONVERGENCE',description:'Para kolektor memenuhi Neon Bazaar. Permintaan kartu langka meningkat.',rewardCash:90,rewardFragments:3,rewardCores:1,marketShift:.075},
 {id:'power-grid',title:'POWER GRID MAINTENANCE',description:'Pemeliharaan jaringan menekan aktivitas pasar, tetapi kontrak teknisi membayar kompensasi.',rewardCash:160,rewardFragments:2,rewardCores:0,marketShift:-.025},
 {id:'data-rain',title:'DATA RAIN',description:'Fragmen data berjatuhan di jalur kota. Nilai pasar stabil dan hadiah fragment meningkat.',rewardCash:75,rewardFragments:9,rewardCores:0,marketShift:.015},
 {id:'black-market-rush',title:'BLACK MARKET RUSH',description:'Pedagang bawah tanah membuka stok eksklusif. Indeks pasar naik untuk waktu terbatas.',rewardCash:140,rewardFragments:4,rewardCores:0,marketShift:.065},
]
export function cityEventDayKey(now=Date.now()){const d=new Date(now);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`}
export function getDailyCityEvent(now=Date.now()):CityEvent{const key=cityEventDayKey(now),index=[...key].reduce((n,c)=>n+c.charCodeAt(0),0)%EVENTS.length;return EVENTS[index]}
export class CityEventStore{
 private claimedDay=''
 constructor(private storage:Pick<Storage,'getItem'|'setItem'>|undefined=globalThis.localStorage){try{const raw=JSON.parse(storage?.getItem('hackermarket.city-event.v1')||'null');if(raw?.version===1&&typeof raw.claimedDay==='string')this.claimedDay=raw.claimedDay}catch{}}
 get event(){return getDailyCityEvent()}
 get claimed(){return this.claimedDay===cityEventDayKey()}
 exportState(){return {version:1,claimedDay:this.claimedDay}}
 importState(raw:unknown):boolean{const data=raw as any;if(data?.version!==1||typeof data.claimedDay!=='string'||(data.claimedDay!==''&&!/^\d{4}-\d{1,2}-\d{1,2}$/.test(data.claimedDay)))return false;this.claimedDay=data.claimedDay;try{this.storage?.setItem('hackermarket.city-event.v1',JSON.stringify(this.exportState()))}catch{};return true}
 claim(now=Date.now()):CityEvent|null{const key=cityEventDayKey(now);if(this.claimedDay===key)return null;const event=getDailyCityEvent(now);this.claimedDay=key;try{this.storage?.setItem('hackermarket.city-event.v1',JSON.stringify({version:1,claimedDay:key}))}catch{};return event}
}
