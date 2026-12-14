import { CARD_BY_ID, CARDS, PACK_BY_ID, PACKS, type PackId, rollCard } from './cards'
import { getDailyCityEvent } from './city-events'
import { defaultOperationsState, sanitizeOperationsState, type OperationsState } from './operations'
import { cardTrendMultiplier } from './economy'
import { defaultEmpireState, sanitizeEmpireState, type EmpireState } from './empire'
import { defaultBranchState, sanitizeBranchState, type BranchState } from './branches'
import { defaultDistrictState, sanitizeDistrictState, type DistrictState } from './districts'
import { defaultTournamentState, sanitizeTournamentState, type TournamentState } from './tournament'
import { defaultChampionshipState, sanitizeChampionshipState, type ChampionshipState } from './championship'
import { defaultCityNpcLife, sanitizeCityNpcLife, type CityNpcLifeState } from './npc-life'
import { defaultGlobalTradeState, sanitizeGlobalTradeState, type GlobalTradeState } from './global-trading'
import { defaultEndgameState, sanitizeEndgameState, type EndgameState } from './endgame'
import { defaultManufacturingState, sanitizeManufacturingState, type ManufacturingState } from './manufacturing'

export const MARKET_SAVE_KEY = 'hackermarket.save'
export const MARKET_BACKUP_KEY = 'hackermarket.save.backup'
export const SHOP_PRODUCTS = PACKS.map((p, i) => ({ id: p.id, name: p.name, wholesale: [8, 13, 22, 33, 52, 45, 74][i] ?? Math.round(p.price * .38), retail: [20, 32, 55, 78, 120, 102, 165][i] ?? Math.round(p.price * .62), unlock: p.unlock }))
export type ProductId = PackId
export type FurnitureKind = 'rack' | 'battle'
export type Furniture = { id: string; kind: FurnitureKind; x: number; z: number; rotation: number; level: number; stock: Partial<Record<ProductId, number>> }
export type Deck = { id: string; name: string; cards: string[] }
export type CardProgress = { level: number; xp: number; stage: number }
export type CardMeta = { condition: number; provenance: string; acquiredAt: number }
export type CardCopyMeta = { serial: string; condition: number; provenance: string; acquiredAt: number }
export type CardResearch = { scans: number; authenticated: boolean; lastScan: number }
export type ShopTheme = 'neon-blue'|'violet'|'emerald'|'amber'
export type CardMaterials = { digitalFragments: number; cyberCores: number; dataCrystals: number; evolutionCrystals: number }
export type Transaction = { id: string; kind: 'sale' | 'stock' | 'furniture' | 'pack' | 'rental' | 'upgrade'; label: string; amount: number; at: number }
export type StaffRole = 'cashier' | 'manager' | 'marketer'
export type StaffMember = { id: string; name: string; role: StaffRole; level: number; wage: number }
export type MarketState = {
  version: 3; cash: number; exp: number; level: number; skillPoints:number; skillUnlocks:string[]; shopLevel: number; shopOpen: boolean
  warehouseCapacity: number; warehouse: Partial<Record<ProductId, number>>; inventory: Record<FurnitureKind, number>; furniture: Furniture[]
  packs: Record<PackId, number>; collection: Record<string, number>; newCards: string[]; decks: Deck[]; activeDeckId: string; deckSerial: number
  cardProgress: Record<string, CardProgress>; cardMeta: Record<string, CardMeta>; cardCopies: Record<string, CardCopyMeta[]>; cardCopySerial: number; cardResearch:Record<string,CardResearch>; favoriteCards:string[]; lockedCards:string[]; clubReputation:number; clubClaims:string[]; shopTheme:ShopTheme; materials: CardMaterials
  rental: { minutes: 5 | 10 | 15; rate: number }
  stats: { sales: number; expenses: number; transactions: number; visitors: number; served: number; rentalRevenue: number; duels: number; wins: number; openedPacks: number; rareCards: number; productsSold: Record<string, number>; satisfactionTotal: number; history: Transaction[] }
  activity: { racksBought: number; tablesPlaced: number; itemsRestocked: number; decksCreated: number; achievements: string[]; campaignCompleted: string[]; bossDefeated: string[]; bossBonusClaimed: string[]; rankedWins: number; rankedLosses: number; daily: { key: string; sales: number; packs: number; wins: number; restocks: number; decks: number; rareCards: number }; weekly: { key: string; sales: number; packs: number; wins: number; rentals: number; restocks: number; decks: number; rareCards: number }; claimed: string[] }
  business: { shopTier: number; staff: StaffMember[]; priceMarkup: number; totalPayroll: number; expansions: number; }
  operations: OperationsState
  empire: EmpireState
  branches: BranchState
  districts: DistrictState
  tournament: TournamentState
  championship: ChampionshipState
  npcLife: CityNpcLifeState
  globalTrade: GlobalTradeState
  endgame: EndgameState
  manufacturing: ManufacturingState
  settings: { music: number; sfx: number; muted: boolean; sensitivity: number; quality: 'low' | 'medium' | 'high'; reducedMotion: boolean }
}
const START_DECK = ['cyber-agent','cyber-agent','firewall-soldier','firewall-soldier','network-guardian','network-guardian','system-override','system-override','firewall-shield','firewall-shield','intrusion-alert','intrusion-alert']
const dateKey = (date = new Date()) => `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`
const weekKey = (date = new Date()) => { const d = new Date(date); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return dateKey(d) }
export function defaultMarketState(): MarketState {
  return {
    version: 3, cash: 480, exp: 0, level: 1, skillPoints:0, skillUnlocks:[], shopLevel: 1, shopOpen: true,
    warehouseCapacity: 40, warehouse: {}, inventory: { rack: 0, battle: 0 }, furniture: [],
    packs: Object.fromEntries(PACKS.map(p => [p.id, 0])) as Record<PackId, number>,
    collection: { 'cyber-agent':2, 'firewall-soldier':2, 'network-guardian':2, 'system-override':2, 'firewall-shield':2, 'intrusion-alert':2 },
    newCards: [], decks: [{ id: 'starter', name: 'Akses Pemula', cards: [...START_DECK] }], activeDeckId: 'starter', deckSerial: 1,
    cardProgress: {}, cardCopies: Object.fromEntries(['cyber-agent','firewall-soldier','network-guardian','system-override','firewall-shield','intrusion-alert'].map(id=>[id,[1,2].map(n=>({serial:`STARTER-${id}-${n}`,condition:96,provenance:'STARTER DECK',acquiredAt:0}))])), cardCopySerial: 12, cardMeta: Object.fromEntries(['cyber-agent','firewall-soldier','network-guardian','system-override','firewall-shield','intrusion-alert'].map(id=>[id,{condition:96,provenance:'STARTER DECK',acquiredAt:0}])), cardResearch:{}, favoriteCards:[], lockedCards:[], clubReputation:0, clubClaims:[], shopTheme:'neon-blue', materials: { digitalFragments: 18, cyberCores: 1, dataCrystals: 0, evolutionCrystals: 0 },
    rental: { minutes: 5, rate: 20 },
    stats: { sales: 0, expenses: 0, transactions: 0, visitors: 0, served: 0, rentalRevenue: 0, duels: 0, wins: 0, openedPacks: 0, rareCards: 0, productsSold: {}, satisfactionTotal: 0, history: [] },
    activity: { racksBought: 0, tablesPlaced: 0, itemsRestocked: 0, decksCreated: 0, achievements: [], campaignCompleted: [], bossDefeated: [], bossBonusClaimed: [], rankedWins: 0, rankedLosses: 0, daily: { key: dateKey(), sales: 0, packs: 0, wins: 0, restocks: 0, decks: 0, rareCards: 0 }, weekly: { key: weekKey(), sales: 0, packs: 0, wins: 0, rentals: 0, restocks: 0, decks: 0, rareCards: 0 }, claimed: [] },
    business: { shopTier: 1, staff: [], priceMarkup: 100, totalPayroll: 0, expansions: 0 },
    operations: defaultOperationsState(),
    empire: defaultEmpireState(defaultOperationsState().rivals),
    branches: defaultBranchState(),
    districts: defaultDistrictState(),
    tournament: defaultTournamentState(),
    championship: defaultChampionshipState(),
    npcLife: defaultCityNpcLife(),
    globalTrade: defaultGlobalTradeState(),
    endgame: defaultEndgameState(),
    manufacturing: defaultManufacturingState(),
    settings: { music: .45, sfx: .7, muted: false, sensitivity: 1, quality: 'medium', reducedMotion: false },
  }
}
const number = (v: unknown, fallback = 0) => typeof v === 'number' && Number.isFinite(v) ? v : fallback
const clamp = (v: unknown, min: number, max: number, fallback: number) => Math.max(min, Math.min(max, number(v, fallback)))
const recordCounts = (v: unknown, keys: string[]) => Object.fromEntries(keys.map(k => [k, Math.max(0, Math.floor(number((v as Record<string, unknown> | undefined)?.[k])))]))
export function parseMarketSave(raw: string | null, backup: string | null = null): MarketState {
  const base = defaultMarketState()
  const parsed = safeParse(raw)
  const source = parsed && (parsed.version === 4 || parsed.version === 3 || parsed.version === 2 || parsed.version === 1) ? parsed : safeParse(backup)
  if (!source) return base
  if (source.version === 1) return migrateV1(source, base)
  const s = source as Record<string, any>
  const furniture = Array.isArray(s.furniture) ? s.furniture.filter((f: any) => f && (f.kind === 'rack' || f.kind === 'battle') && Number.isFinite(f.x) && Number.isFinite(f.z)).slice(0, 500).map((f: any, i: number) => ({ id: typeof f.id === 'string' ? f.id.slice(0, 48) : `legacy-${i}`, kind: f.kind as FurnitureKind, x: clamp(f.x,-5.6,5.6,0), z: clamp(f.z,-5.6,5.6,0), rotation: clamp(f.rotation,-Math.PI*8,Math.PI*8,0), level: Math.floor(clamp(f.level,1,3,1)), stock: recordCounts(f.stock, PACKS.map(p=>p.id)) })) : []
  const decks = Array.isArray(s.decks) ? s.decks.filter((d: any) => d && typeof d.id === 'string' && Array.isArray(d.cards)).slice(0, 8).map((d: any) => ({ id:d.id.slice(0,48), name:typeof d.name === 'string' ? d.name.slice(0,28) : 'Deck', cards:d.cards.filter((id: unknown)=>typeof id==='string'&&!!CARD_BY_ID[id]).slice(0,20) })) : base.decks
  const stats = s.stats ?? {}; const activity = s.activity ?? {}; const daily = activity.daily ?? {}; const weekly = activity.weekly ?? {}; const settings = s.settings ?? {}
  const operations = sanitizeOperationsState(s.operations)
  return {
    ...base, cash: Math.floor(clamp(s.cash,0,9_999_999,base.cash)), exp: Math.floor(clamp(s.exp,0,9_999_999,0)), level: Math.floor(clamp(s.level,1,99,1)), skillPoints:Math.floor(clamp(s.skillPoints,0,999,Math.max(0,Math.floor(clamp(s.level,1,99,1))-1))),skillUnlocks:Array.isArray(s.skillUnlocks)?s.skillUnlocks.filter((id:unknown)=>typeof id==='string'&&['market-eye','repair-tech','duelist-focus','pack-specialist','club-insider'].includes(id)).slice(0,5):[],shopLevel: Math.floor(clamp(s.shopLevel,1,10,1)), shopOpen:s.shopOpen!==false,
    warehouseCapacity:Math.floor(clamp(s.warehouseCapacity,20,500,40)), warehouse:recordCounts(s.warehouse,PACKS.map(p=>p.id)),
    inventory:{ rack:Math.floor(clamp(s.inventory?.rack,0,9999,0)), battle:Math.floor(clamp(s.inventory?.battle,0,9999,0)) }, furniture,
    packs:recordCounts(s.packs,PACKS.map(p=>p.id)) as Record<PackId,number>, collection:Object.fromEntries(CARDS.map(c=>[c.id,Math.floor(clamp(s.collection?.[c.id],0,9999,base.collection[c.id]??0))])),
    newCards:Array.isArray(s.newCards)?s.newCards.filter((id:unknown)=>typeof id==='string'&&!!CARD_BY_ID[id]).slice(0,80):[],
    cardProgress:Object.fromEntries(CARDS.filter(c=>s.cardProgress&&Object.prototype.hasOwnProperty.call(s.cardProgress,c.id)).map(c=>{const p=s.cardProgress[c.id]??{};return [c.id,{level:Math.floor(clamp(p.level,1,10,1)),xp:Math.floor(clamp(p.xp,0,9999,0)),stage:Math.floor(clamp(p.stage,0,2,0))}]})),
    cardMeta:Object.fromEntries(CARDS.filter(c=>(s.collection?.[c.id]??0)>0).map(c=>{const meta=s.cardMeta?.[c.id]??{},seed=[...c.id].reduce((n,ch)=>n+ch.charCodeAt(0),0);return [c.id,{condition:Math.floor(clamp(meta.condition,1,100,75+seed%26)),provenance:typeof meta.provenance==='string'?meta.provenance.slice(0,64):'LEGACY COLLECTION',acquiredAt:Math.floor(clamp(meta.acquiredAt,0,Number.MAX_SAFE_INTEGER,0))}]})),
    cardCopies:sanitizeCardCopies(s.cardCopies??{},s.collection??{},s.cardMeta??{}),
    cardCopySerial:Math.floor(clamp(s.cardCopySerial,0,Number.MAX_SAFE_INTEGER,0)),
    cardResearch:Object.fromEntries(CARDS.filter(c=>s.cardResearch&&Object.prototype.hasOwnProperty.call(s.cardResearch,c.id)).map(c=>{const r=s.cardResearch[c.id]??{};const scans=Math.floor(clamp(r.scans,0,3,0));return [c.id,{scans,authenticated:r.authenticated===true||scans>=3,lastScan:Math.floor(clamp(r.lastScan,0,Number.MAX_SAFE_INTEGER,0))}]})),
    favoriteCards:Array.isArray(s.favoriteCards)?s.favoriteCards.filter((id:unknown)=>typeof id==='string'&&!!CARD_BY_ID[id]).slice(0,80):[],lockedCards:Array.isArray(s.lockedCards)?s.lockedCards.filter((id:unknown)=>typeof id==='string'&&!!CARD_BY_ID[id]).slice(0,80):[],
    clubReputation:Math.floor(clamp(s.clubReputation,0,999999,0)),clubClaims:Array.isArray(s.clubClaims)?s.clubClaims.filter((id:unknown)=>typeof id==='string'&&['collector-archive','champion-record','research-proof','mythic-reward'].includes(id)).slice(0,20):[],
    shopTheme:['neon-blue','violet','emerald','amber'].includes(s.shopTheme)?s.shopTheme:'neon-blue',
    materials:{digitalFragments:Math.floor(clamp(s.materials?.digitalFragments,0,99999,18)),cyberCores:Math.floor(clamp(s.materials?.cyberCores,0,9999,1)),dataCrystals:Math.floor(clamp(s.materials?.dataCrystals,0,9999,0)),evolutionCrystals:Math.floor(clamp(s.materials?.evolutionCrystals,0,9999,0))},
    decks:decks.length?decks:base.decks, activeDeckId:decks.some((d:any)=>d.id===s.activeDeckId)?s.activeDeckId:decks[0]?.id??'starter', deckSerial:Math.floor(clamp(s.deckSerial,1,999,1)),
    rental:{ minutes:([5,10,15].includes(s.rental?.minutes)?s.rental.minutes:5), rate:Math.floor(clamp(s.rental?.rate,1,999,20)) },
    stats:{ sales:Math.floor(clamp(stats.sales,0,99_999_999,0)), expenses:Math.floor(clamp(stats.expenses,0,99_999_999,0)), transactions:Math.floor(clamp(stats.transactions,0,9_999_999,0)), visitors:Math.floor(clamp(stats.visitors,0,9_999_999,0)), served:Math.floor(clamp(stats.served,0,9_999_999,0)), rentalRevenue:Math.floor(clamp(stats.rentalRevenue,0,99_999_999,0)), duels:Math.floor(clamp(stats.duels,0,9_999_999,0)), wins:Math.floor(clamp(stats.wins,0,9_999_999,0)), openedPacks:Math.floor(clamp(stats.openedPacks,0,9_999_999,0)), rareCards:Math.floor(clamp(stats.rareCards,0,9_999_999,0)), productsSold:recordCounts(stats.productsSold,PACKS.map(p=>p.id)), satisfactionTotal:clamp(stats.satisfactionTotal,0,9_999_999,0), history:Array.isArray(stats.history)?stats.history.filter((t:any)=>t&&typeof t.label==='string').slice(-30):[] },
    activity:{ racksBought:Math.floor(clamp(activity.racksBought,0,9999,0)), tablesPlaced:Math.floor(clamp(activity.tablesPlaced,0,9999,0)), itemsRestocked:Math.floor(clamp(activity.itemsRestocked,0,9999,0)), decksCreated:Math.floor(clamp(activity.decksCreated,0,9999,0)), achievements:Array.isArray(activity.achievements)?activity.achievements.filter((x:unknown)=>typeof x==='string').slice(0,100):[], campaignCompleted:Array.isArray(activity.campaignCompleted)?activity.campaignCompleted.filter((x:unknown)=>typeof x==='string'&&/^([1-9]|10)$/.test(x)).slice(0,10):[], bossDefeated:Array.isArray(activity.bossDefeated)?activity.bossDefeated.filter((x:unknown)=>typeof x==='string'&&['null-princess','packet-queen','dark-matter','overclock'].includes(x)).slice(0,4):[], bossBonusClaimed:Array.isArray(activity.bossBonusClaimed)?activity.bossBonusClaimed.filter((x:unknown)=>typeof x==='string'&&['null-princess','packet-queen','dark-matter','overclock'].includes(x)).slice(0,4):[], rankedWins:Math.floor(clamp(activity.rankedWins,0,9_999_999,Math.floor(clamp(stats.wins,0,9_999_999,0)))), rankedLosses:Math.floor(clamp(activity.rankedLosses,0,9_999_999,0)), daily:{key:typeof daily.key==='string'?daily.key:dateKey(),sales:Math.floor(clamp(daily.sales,0,9999,0)),packs:Math.floor(clamp(daily.packs,0,9999,0)),wins:Math.floor(clamp(daily.wins,0,9999,0)),restocks:Math.floor(clamp(daily.restocks,0,9999,0)),decks:Math.floor(clamp(daily.decks,0,9999,0)),rareCards:Math.floor(clamp(daily.rareCards,0,9999,0))}, weekly:{key:typeof weekly.key==='string'?weekly.key:weekKey(),sales:Math.floor(clamp(weekly.sales,0,99999,0)),packs:Math.floor(clamp(weekly.packs,0,99999,0)),wins:Math.floor(clamp(weekly.wins,0,99999,0)),rentals:Math.floor(clamp(weekly.rentals,0,99999,0)),restocks:Math.floor(clamp(weekly.restocks,0,99999,0)),decks:Math.floor(clamp(weekly.decks,0,99999,0)),rareCards:Math.floor(clamp(weekly.rareCards,0,99999,0))},claimed:Array.isArray(activity.claimed)?activity.claimed.filter((x:unknown)=>typeof x==='string').slice(-500):[] },
    business:{
      shopTier:Math.floor(clamp(s.business?.shopTier,1,5,1)),
      staff:Array.isArray(s.business?.staff)?s.business.staff.filter((x:any)=>x&&['cashier','manager','marketer'].includes(x.role)).slice(0,5).map((x:any,i:number)=>({id:typeof x.id==='string'?x.id.slice(0,48):`staff-${i}`,name:typeof x.name==='string'?x.name.slice(0,24):'Staf',role:x.role as StaffRole,level:Math.floor(clamp(x.level,1,5,1)),wage:Math.floor(clamp(x.wage,20,500,60))})):[],
      priceMarkup:Math.floor(clamp(s.business?.priceMarkup,70,160,100)),
      totalPayroll:Math.floor(clamp(s.business?.totalPayroll,0,99_999_999,0)),
      expansions:Math.floor(clamp(s.business?.expansions,0,4,0)),
    },
    operations,
    empire:sanitizeEmpireState(s.empire,operations.rivals),
    branches:sanitizeBranchState(s.branches),
    districts:sanitizeDistrictState(s.districts),
    tournament:sanitizeTournamentState(s.tournament),
    championship:sanitizeChampionshipState(s.championship),
    npcLife:sanitizeCityNpcLife(s.npcLife),
    globalTrade:sanitizeGlobalTradeState(s.globalTrade),
    endgame:sanitizeEndgameState(s.endgame,s.championship?.grandChampionDefeated===true),
    manufacturing:sanitizeManufacturingState(s.manufacturing),
    settings:{music:clamp(settings.music,0,1,.45),sfx:clamp(settings.sfx,0,1,.7),muted:settings.muted===true,sensitivity:clamp(settings.sensitivity,.3,3,1),quality:['low','medium','high'].includes(settings.quality)?settings.quality:'medium',reducedMotion:settings.reducedMotion===true},
  }
}
function sanitizeCardCopies(source:Record<string,any>,collection:Record<string,number>,cardMeta:Record<string,any>):Record<string,CardCopyMeta[]>{
  const used=new Set<string>(),reserved=new Set<string>(),result:Record<string,CardCopyMeta[]>={}
  for(const card of CARDS){
    const count=Math.floor(clamp(collection[card.id],0,9999,0)),raw=Array.isArray(source[card.id])?source[card.id]:[]
    for(let i=0;i<count;i++){const value=raw[i]?.serial;if(typeof value==='string'&&value.length>0&&value.length<80&&!reserved.has(value))reserved.add(value)}
  }
  for(const card of CARDS){
    const count=Math.floor(clamp(collection[card.id],0,9999,0));if(count<=0)continue
    const meta=cardMeta[card.id]??{},seed=[...card.id].reduce((n,ch)=>n+ch.charCodeAt(0),0),legacyCondition=Math.floor(clamp(meta.condition,1,100,75+seed%26)),legacyProvenance=typeof meta.provenance==='string'?meta.provenance.slice(0,64):'LEGACY COLLECTION',legacyAt=Math.floor(clamp(meta.acquiredAt,0,Number.MAX_SAFE_INTEGER,0)),raw=Array.isArray(source[card.id])?source[card.id]:[]
    result[card.id]=Array.from({length:count},(_,i)=>{
      const x=raw[i]??{},candidate=typeof x.serial==='string'&&x.serial.length>0&&x.serial.length<80?x.serial:''
      let serial=candidate&&!used.has(candidate)?candidate:`LEGACY-${card.id}-${i+1}`
      let suffix=1;while(used.has(serial)||reserved.has(serial)&&serial!==candidate){serial=`LEGACY-${card.id}-${i+1}-${suffix++}`}
      used.add(serial)
      return {serial,condition:Math.floor(clamp(x.condition,1,100,legacyCondition)),provenance:typeof x.provenance==='string'?x.provenance.slice(0,64):legacyProvenance,acquiredAt:Math.floor(clamp(x.acquiredAt,0,Number.MAX_SAFE_INTEGER,legacyAt))}
    })
  }
  return result
}
function safeParse(raw: string | null): any { if (!raw) return null; try { const x=JSON.parse(raw); return x&&typeof x==='object'&&!Array.isArray(x)?x:null } catch { return null } }
function migrateV1(s: Record<string, any>, base: MarketState): MarketState {
  const next = { ...base, cash:Math.floor(clamp(s.cash??s.money,0,9_999_999,base.cash)), exp:Math.floor(clamp(s.exp,0,9_999_999,0)), furniture:Array.isArray(s.furniture)?s.furniture:base.furniture, collection:s.collection??base.collection, decks:Array.isArray(s.decks)?s.decks:base.decks }
  return parseMarketSave(JSON.stringify({ ...next, version:3 }))
}
const isSupportedSave = (raw: string | null): boolean => {
  const parsed = safeParse(raw)
  return !!parsed && (parsed.version === 1 || parsed.version === 2 || parsed.version === 3 || parsed.version === 4)
}

export class MarketStore {
  state: MarketState
  /** True when the primary save was unusable and the last-known-good backup was restored. */
  readonly recoveredFromBackup: boolean
  /** Exposes persistence failures without preventing the game from remaining playable. */
  saveStatus: 'saved' | 'memory-only' = 'saved'

  constructor(private storage: Pick<Storage,'getItem'|'setItem'>|undefined=globalThis.localStorage) {
    let raw:string|null=null; let backup:string|null=null
    try { raw=this.storage?.getItem(MARKET_SAVE_KEY)??null; backup=this.storage?.getItem(MARKET_BACKUP_KEY)??null }
    catch { this.saveStatus='memory-only' }
    this.recoveredFromBackup = !isSupportedSave(raw) && isSupportedSave(backup)
    this.state=parseMarketSave(raw,backup); rotateMissions(this.state)
    if (!this.storage) this.saveStatus='memory-only'
    // Repair a corrupt/missing primary record from the validated backup without replacing it.
    if (this.recoveredFromBackup) {
      try { this.storage?.setItem(MARKET_SAVE_KEY, JSON.stringify(this.state)); this.saveStatus='saved' }
      catch { this.saveStatus='memory-only' }
    }
  }

  private persist(next: MarketState, previous?: string): void {
    try {
      if (!this.storage) { this.saveStatus='memory-only'; return }
      if (previous) this.storage.setItem(MARKET_BACKUP_KEY, previous)
      this.storage.setItem(MARKET_SAVE_KEY, JSON.stringify(next))
      this.saveStatus='saved'
    } catch { this.saveStatus='memory-only' }
  }

  commit(mutator:(s:MarketState)=>void):void {
    const previous=JSON.stringify(this.state)
    const next=structuredClone(this.state)
    rotateMissions(next); mutator(next); next.version=3
    const previousLevel=next.level;next.level=1+Math.floor(next.exp/100);next.skillPoints+=Math.max(0,next.level-previousLevel)
    next.shopLevel=Math.min(10,1+Math.floor(next.stats.sales/450))
    this.state=next
    this.persist(next, previous)
  }

  /** Export a portable JSON snapshot; import always passes through the versioned sanitizer. */
  exportSave(): string { return JSON.stringify(this.state, null, 2) }

  importSave(raw: string): boolean {
    const parsed=safeParse(raw)
    if (!parsed || ![1,2,3].includes(parsed.version)) return false
    const next=parseMarketSave(raw)
    const previous=JSON.stringify(this.state)
    rotateMissions(next)
    this.state=next
    this.persist(next, previous)
    return true
  }

  addExp(amount:number):void { this.commit(s=>{ s.exp+=Math.max(0,Math.floor(amount)) }) }
}
function rotateMissions(s:MarketState):void { const dk=dateKey(); const wk=weekKey(); if(s.activity.daily.key!==dk)s.activity.daily={key:dk,sales:0,packs:0,wins:0,restocks:0,decks:0,rareCards:0}; if(s.activity.weekly.key!==wk)s.activity.weekly={key:wk,sales:0,packs:0,wins:0,rentals:0,restocks:0,decks:0,rareCards:0} }
export const RACK_COST=120, TABLE_COST=260, WAREHOUSE_UPGRADE_COST=180
export function warehouseCount(s:MarketState):number { return Object.values(s.warehouse).reduce<number>((a,b)=>a+(b??0),0) }
export function shelfCapacity(f:Furniture):number { return f.kind==='rack'?12:0 }
export function shelfCount(f:Furniture):number { return Object.values(f.stock).reduce<number>((a,b)=>a+(b??0),0) }
export function deckValid(cards:string[],collection:Record<string,number>):boolean { if(cards.length<8||cards.length>20)return false; const n:Record<string,number>={}; for(const id of cards){ if(!CARD_BY_ID[id])return false; n[id]=(n[id]??0)+1; if(n[id]>2||n[id]>(collection[id]??0))return false } return true }
function expense(s:MarketState, amount:number, label:string, kind:Transaction['kind']='stock'):void { s.cash-=amount; s.stats.expenses+=amount; s.stats.history.push({id:cryptoId(),kind,label,amount:-amount,at:Date.now()}); s.stats.history=s.stats.history.slice(-30) }
function cryptoId():string { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}` }
export function buyFurniture(s:MarketState,kind:FurnitureKind):{ok:boolean;message:string} {
  const cost=kind==='rack'?RACK_COST:TABLE_COST; if(s.cash<cost)return {ok:false,message:'Saldo belum cukup.'}; expense(s,cost,kind==='rack'?'Rak display':'Meja battle','furniture'); s.inventory[kind]+=1; if(kind==='rack')s.activity.racksBought+=1; return {ok:true,message:kind==='rack'?'Rak masuk inventaris. Pilih Penempatan lalu tekan E.':'Meja masuk inventaris. Pilih Penempatan lalu tekan E.'}
}
export function buyWholesale(s:MarketState,productId:ProductId,quantity=5):{ok:boolean;message:string} {
  const p=SHOP_PRODUCTS.find(x=>x.id===productId)!; if(s.shopLevel<p.unlock)return {ok:false,message:`Toko level ${p.unlock} diperlukan.`}; const qty=Math.min(20,Math.max(1,Math.floor(quantity))); if(warehouseCount(s)+qty>s.warehouseCapacity)return {ok:false,message:'Gudang tidak cukup ruang.'}; const cost=p.wholesale*qty; if(s.cash<cost)return {ok:false,message:'Saldo belum cukup.'}; expense(s,cost,`Stok ${p.name} ×${qty}`); s.warehouse[productId]=(s.warehouse[productId]??0)+qty; return {ok:true,message:`${qty} ${p.name} dikirim ke gudang.`}
}
export function restockShelf(s:MarketState,rackId:string,productId:ProductId,quantity=1):{ok:boolean;message:string} {
  const rack=s.furniture.find(f=>f.id===rackId&&f.kind==='rack'); if(!rack)return {ok:false,message:'Rak tidak ditemukan.'}; const avail=s.warehouse[productId]??0; const room=shelfCapacity(rack)-shelfCount(rack); const qty=Math.min(Math.max(1,Math.floor(quantity)),avail,room); if(qty<1)return {ok:false,message:'Stok gudang kosong atau rak penuh.'}; s.warehouse[productId]=avail-qty; rack.stock[productId]=(rack.stock[productId]??0)+qty; s.activity.itemsRestocked+=qty;s.activity.daily.restocks+=qty;s.activity.weekly.restocks+=qty; return {ok:true,message:`Rak diisi ${qty} unit.`}
}
export function placeFurniture(s:MarketState,kind:FurnitureKind,x:number,z:number,rotation=0):{ok:boolean;message:string;furniture?:Furniture} {
  if(s.inventory[kind]<1)return {ok:false,message:'Belum ada furnitur dalam inventaris.'}; const px=Math.max(-5.7,Math.min(5.7,Math.round(x*2)/2)); const pz=Math.max(-5.7,Math.min(5.7,Math.round(z*2)/2)); const min=kind==='rack'?1.45:1.9
  if(Math.hypot(px+4.6,pz+3.2)<(kind==='rack'?1.4:2.0))return {ok:false,message:'Jalur kasir harus tetap terbuka.'}
  if(s.furniture.some(f=>Math.hypot(f.x-px,f.z-pz)<Math.max(min,f.kind==='battle'?2:1.45)))return {ok:false,message:'Terlalu dekat dengan furnitur lain.'}
  if(s.operations.booths.some(b=>Math.hypot(b.x-px,b.z-pz)<1.65))return {ok:false,message:'Rak/meja terlalu dekat dengan PC warnet.'}
  const f:Furniture={id:cryptoId(),kind,x:px,z:pz,rotation,level:1,stock:{}}; s.inventory[kind]-=1;s.furniture.push(f); if(kind==='battle')s.activity.tablesPlaced+=1;return {ok:true,message:'Furnitur berhasil ditempatkan.',furniture:f}
}
export function moveToInventory(s:MarketState,id:string):boolean { const i=s.furniture.findIndex(f=>f.id===id); if(i<0)return false;const [f]=s.furniture.splice(i,1);s.inventory[f.kind]+=1;return true }
export function upgradeWarehouse(s:MarketState):{ok:boolean;message:string} { if(s.warehouseCapacity>=500)return {ok:false,message:'Gudang sudah mencapai kapasitas maksimum.'};if(s.cash<WAREHOUSE_UPGRADE_COST)return {ok:false,message:'Saldo belum cukup.'};expense(s,WAREHOUSE_UPGRADE_COST,'Upgrade gudang','upgrade');s.warehouseCapacity=Math.min(500,s.warehouseCapacity+20);return {ok:true,message:'Kapasitas gudang bertambah 20.'} }
export function buyPersonalPack(s:MarketState,id:PackId):{ok:boolean;message:string} { const p=PACK_BY_ID[id];if(s.shopLevel<p.unlock)return {ok:false,message:`Toko level ${p.unlock} diperlukan.`};if(s.cash<p.price)return {ok:false,message:'Saldo belum cukup.'};expense(s,p.price,p.name,'pack');s.packs[id]+=1;return {ok:true,message:`${p.name} masuk inventaris pembukaan.`} }
export function recordCardAcquisition(s:MarketState,cardId:string,provenance:string,condition:number):void{const count=s.collection[cardId]??0,current=s.cardMeta[cardId],quality=Math.floor(clamp(condition,1,100,80)),at=Date.now();s.cardCopySerial=Math.max(0,s.cardCopySerial??0)+1;const copy:CardCopyMeta={serial:`HC-${s.cardCopySerial.toString(36).toUpperCase().padStart(6,'0')}`,condition:quality,provenance:provenance.slice(0,64),acquiredAt:at};(s.cardCopies[cardId]??(s.cardCopies[cardId]=[])).push(copy);if(!current)s.cardMeta[cardId]={condition:quality,provenance:copy.provenance,acquiredAt:at};else current.condition=Math.round((current.condition*count+quality)/(count+1))}
export function consumeCardCopies(s:MarketState,cardId:string,count=1):CardCopyMeta[]{const copies=s.cardCopies[cardId]??[],removed=copies.splice(Math.max(0,copies.length-Math.max(0,Math.floor(count))));if(!copies.length)delete s.cardCopies[cardId];const remaining=s.collection[cardId]??0;if(remaining<=0){delete s.cardMeta[cardId];delete s.cardCopies[cardId]}else if(copies.length){s.cardMeta[cardId]={condition:Math.round(copies.reduce((n,x)=>n+x.condition,0)/copies.length),provenance:copies[copies.length-1].provenance,acquiredAt:copies[copies.length-1].acquiredAt}}return removed}
export function openPack(s:MarketState,id:PackId,random:()=>number=Math.random):{ok:boolean;cards:string[];message:string} { if((s.packs[id]??0)<1)return {ok:false,cards:[],message:'Pack tidak ada di inventaris.'};s.packs[id]-=1;const cards=Array.from({length:PACK_BY_ID[id].count},()=>rollCard(id,random).id);for(const card of cards){recordCardAcquisition(s,card,`PACK: ${PACK_BY_ID[id].name}`,80+Math.floor(random()*21));s.collection[card]=(s.collection[card]??0)+1;s.newCards.unshift(card);s.materials.digitalFragments=Math.min(99999,s.materials.digitalFragments+2+(s.skillUnlocks.includes('pack-specialist')?1:0));if(['Rare','Epic','Legendary','Mythic','Secret'].includes(CARD_BY_ID[card].rarity)){s.stats.rareCards+=1;s.activity.daily.rareCards+=1;s.activity.weekly.rareCards+=1;s.materials.cyberCores=Math.min(9999,s.materials.cyberCores+1)}if(['Legendary','Mythic','Secret'].includes(CARD_BY_ID[card].rarity))s.materials.dataCrystals=Math.min(9999,s.materials.dataCrystals+1)}s.newCards=s.newCards.slice(0,80);s.stats.openedPacks+=1;s.activity.daily.packs+=1;s.activity.weekly.packs+=1;s.exp+=12;s.stats.history.push({id:cryptoId(),kind:'pack',label:`Buka ${PACK_BY_ID[id].name}`,amount:0,at:Date.now()});return {ok:true,cards,message:`${cards.length} kartu baru masuk Koleksi.`} }

export function getCardProgress(s:MarketState,cardId:string):CardProgress {
  const p=s.cardProgress[cardId]
  return p?{level:p.level,xp:p.xp,stage:p.stage}:{level:1,xp:0,stage:0}
}
export function cardXpToNext(level:number):number { return 30+Math.max(1,Math.min(10,level))*20 }
export function awardCardXp(s:MarketState,cardIds:string[],amount:number):void {
  const gain=Math.max(0,Math.floor(amount))
  for(const id of cardIds){
    if(!CARD_BY_ID[id])continue
    const p=s.cardProgress[id]??{level:1,xp:0,stage:0}
    if(p.level>=10)continue
    p.xp+=gain
    while(p.level<10&&p.xp>=cardXpToNext(p.level)){p.xp-=cardXpToNext(p.level);p.level+=1}
    s.cardProgress[id]=p
  }
}
export function upgradeCard(s:MarketState,cardId:string):{ok:boolean;message:string} {
  if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return {ok:false,message:'Kartu tidak dimiliki.'}
  const p=getCardProgress(s,cardId)
  if(p.level>=10)return {ok:false,message:'Level kartu sudah maksimum untuk tahap ini.'}
  const cost=60+p.level*45,fragments=2+p.level
  if(s.cash<cost)return {ok:false,message:`Saldo kurang. Latihan membutuhkan $${cost}.`}
  if(s.materials.digitalFragments<fragments)return {ok:false,message:`Butuh ${fragments} Digital Fragment.`}
  expense(s,cost,`Latih kartu ${CARD_BY_ID[cardId].name}`,'upgrade')
  s.materials.digitalFragments-=fragments
  awardCardXp(s,[cardId],cardXpToNext(p.level))
  return {ok:true,message:`${CARD_BY_ID[cardId].name} memperoleh latihan dan EXP kartu.`}
}
export function evolveCard(s:MarketState,cardId:string):{ok:boolean;message:string} {
  if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return {ok:false,message:'Kartu tidak dimiliki.'}
  const p=getCardProgress(s,cardId)
  if(p.stage>=2)return {ok:false,message:'Kartu sudah mencapai evolusi maksimum.'}
  const requiredLevel=p.stage===0?5:10
  const crystals=p.stage===0?1:2,cores=p.stage===0?2:4,data=p.stage===0?0:2
  if(p.level<requiredLevel)return {ok:false,message:`Kartu harus mencapai Level ${requiredLevel}.`}
  if(s.materials.evolutionCrystals<crystals||s.materials.cyberCores<cores||s.materials.dataCrystals<data)
    return {ok:false,message:`Material belum cukup. Butuh ${crystals} Evolution Crystal, ${cores} Cyber Core${data?`, dan ${data} Data Crystal`:''}.`}
  s.materials.evolutionCrystals-=crystals;s.materials.cyberCores-=cores;s.materials.dataCrystals-=data
  p.stage+=1;p.level=1;p.xp=0;s.cardProgress[cardId]=p
  s.exp+=20
  return {ok:true,message:`${CARD_BY_ID[cardId].name} berevolusi ke tahap ${p.stage+1}!`}
}
export function craftEvolutionCrystal(s:MarketState):{ok:boolean;message:string} {
  const cost=220
  if(s.cash<cost)return {ok:false,message:'Saldo kurang untuk crafting.'}
  if(s.materials.digitalFragments<30||s.materials.cyberCores<1)return {ok:false,message:'Crafting membutuhkan 30 Digital Fragment dan 1 Cyber Core.'}
  expense(s,cost,'Craft Evolution Crystal','upgrade')
  s.materials.digitalFragments-=30;s.materials.cyberCores-=1;s.materials.evolutionCrystals+=1
  return {ok:true,message:'1 Evolution Crystal berhasil dibuat.'}
}
export function repairCard(s:MarketState,cardId:string):{ok:boolean;message:string}{if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return {ok:false,message:'Kartu tidak dimiliki.'};const meta=s.cardMeta[cardId]??(s.cardMeta[cardId]={condition:75,provenance:'LEGACY COLLECTION',acquiredAt:0});if(meta.condition>=100)return {ok:false,message:'Kondisi kartu sudah sempurna.'};const missing=100-meta.condition,cost=Math.ceil(missing*2*(s.skillUnlocks.includes('repair-tech')? 0.8 : 1)),fragments=Math.ceil(missing/12);if(s.cash<cost)return {ok:false,message:`Perbaikan membutuhkan $${cost}.`};if(s.materials.digitalFragments<fragments)return {ok:false,message:`Butuh ${fragments} Digital Fragment untuk memperbaiki kartu.`};expense(s,cost,`Perbaiki kondisi ${CARD_BY_ID[cardId].name}`,'upgrade');s.materials.digitalFragments-=fragments;meta.condition=100;return {ok:true,message:`${CARD_BY_ID[cardId].name} dipulihkan ke kondisi 100%.`}}
export function scanCardResearch(s:MarketState,cardId:string):{ok:boolean;message:string;scans:number;authenticated:boolean}{if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return {ok:false,message:'Kartu tidak dimiliki untuk diteliti.',scans:0,authenticated:false};const r=s.cardResearch[cardId]??(s.cardResearch[cardId]={scans:0,authenticated:false,lastScan:0});if(r.scans>=3)return {ok:false,message:'Kartu sudah terautentikasi penuh.',scans:r.scans,authenticated:true};const cost=45+r.scans*25,fragments=4+r.scans*2;if(s.cash<cost)return {ok:false,message:`Riset membutuhkan $${cost}.`,scans:r.scans,authenticated:r.authenticated};if(s.materials.digitalFragments<fragments)return {ok:false,message:`Butuh ${fragments} Digital Fragment.`,scans:r.scans,authenticated:r.authenticated};expense(s,cost,`Riset kartu ${CARD_BY_ID[cardId].name}`,'upgrade');s.materials.digitalFragments-=fragments;r.scans++;r.authenticated=r.scans>=3;r.lastScan=Date.now();s.exp+=6;return {ok:true,message:r.authenticated?`${CARD_BY_ID[cardId].name} berhasil diautentikasi. Riwayat dan identitas kartu terverifikasi.`:`Pemindaian ${r.scans}/3 selesai. Data baru berhasil diurai.`,scans:r.scans,authenticated:r.authenticated}}
export function getClubMissions(s:MarketState){const rareOwned=CARDS.filter(c=>['Legendary','Mythic'].includes(c.rarity)&&(s.collection[c.id]??0)>0).length,researchCount=Object.values(s.cardResearch).filter(r=>r.authenticated).length;return [{id:'collector-archive',title:'ARCHIVE OF LEGENDS',description:'Miliki 2 jenis kartu Legendary atau Mythic.',progress:rareOwned,target:2,reward:150,reputation:30},{id:'champion-record',title:'CHAMPION RECORD',description:'Menangkan 5 duel AI.',progress:s.stats.wins,target:5,reward:200,reputation:40},{id:'research-proof',title:'AUTHENTICITY PROTOCOL',description:'Autentikasi penuh 3 jenis kartu di Research Lab.',progress:researchCount,target:3,reward:180,reputation:35},{id:'mythic-reward',title:'THE SEALED MYTH',description:'Kumpulkan 100 Collector Reputation untuk membuka Root Access.',progress:s.clubReputation,target:100,reward:0,reputation:0}]}
export function claimClubMission(s:MarketState,id:string):{ok:boolean;message:string;cardId?:string}{const mission=getClubMissions(s).find(x=>x.id===id);if(!mission)return {ok:false,message:'Misi Collector Club tidak ditemukan.'};if(s.clubClaims.includes(id))return {ok:false,message:'Hadiah misi ini sudah diklaim.'};if(mission.progress<mission.target)return {ok:false,message:'Syarat misi belum terpenuhi.'};s.clubClaims.push(id);s.clubReputation+=Math.round(mission.reputation*(s.skillUnlocks.includes('club-insider')? 1.1 : 1));s.cash+=mission.reward;s.exp+=25;if(id==='mythic-reward'){s.collection['root-access']=(s.collection['root-access']??0)+1;recordCardAcquisition(s,'root-access','UNDERGROUND COLLECTOR CLUB · SEALED MYTH',100);s.newCards.unshift('root-access');s.newCards=s.newCards.slice(0,80);return {ok:true,message:'Root Access Mythic berhasil dibuka dari arsip rahasia Collector Club.',cardId:'root-access'}}return {ok:true,message:`Misi ${mission.title} selesai · +$${mission.reward} dan +${mission.reputation} Reputation.`}}
export function buyBlackMarketOffer(s:MarketState,cardId:string,seller:string,price:number,condition:number):{ok:boolean;message:string}{const card=CARD_BY_ID[cardId];if(!card)return {ok:false,message:'Kartu black market tidak valid.'};const cost=Math.max(1,Math.floor(price));if(s.cash<cost)return {ok:false,message:`Saldo kurang. Penjual meminta $${cost}.`};expense(s,cost,`Black Market · ${seller} · ${card.name}`,'stock');recordCardAcquisition(s,cardId,`BLACK MARKET: ${seller}`,condition);s.collection[cardId]=(s.collection[cardId]??0)+1;s.newCards.unshift(cardId);s.newCards=s.newCards.slice(0,80);return {ok:true,message:`${card.name} dibeli dari ${seller}. Provenance tercatat.`}}
export function toggleCardLock(s:MarketState,cardId:string):boolean{if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return false;const index=s.lockedCards.indexOf(cardId);if(index>=0)s.lockedCards.splice(index,1);else s.lockedCards.push(cardId);return s.lockedCards.includes(cardId)}
export function toggleCardFavorite(s:MarketState,cardId:string):boolean{if(!CARD_BY_ID[cardId]||(s.collection[cardId]??0)<1)return false;const index=s.favoriteCards.indexOf(cardId);if(index>=0)s.favoriteCards.splice(index,1);else s.favoriteCards.push(cardId);return s.favoriteCards.includes(cardId)}
export function setShopTheme(s:MarketState,theme:ShopTheme):{ok:boolean;message:string}{if(!['neon-blue','violet','emerald','amber'].includes(theme))return {ok:false,message:'Tema toko tidak valid.'};if(s.shopTheme===theme)return {ok:false,message:'Tema ini sudah digunakan.'};const cost=350;if(s.cash<cost)return {ok:false,message:`Kustomisasi tema membutuhkan ${cost}.`};expense(s,cost,`Kustomisasi toko · ${theme}`,'upgrade');s.shopTheme=theme;return {ok:true,message:`Tema toko diubah menjadi ${theme}.`}}
const SKILL_TREE=[{id:'market-eye',name:'Market Eye',branch:'TRADING',level:2,description:'Harga beli kartu dari Market Exchange 5% lebih murah.'},{id:'repair-tech',name:'Repair Tech',branch:'ENGINEERING',level:3,description:'Biaya perbaikan kondisi kartu 20% lebih murah.'},{id:'duelist-focus',name:'Duelist Focus',branch:'COMBAT',level:4,description:'Hadiah Credits duel AI meningkat 15%.'},{id:'pack-specialist',name:'Pack Specialist',branch:'COLLECTION',level:5,description:'Setiap kartu dari booster memberi +1 Digital Fragment.'},{id:'club-insider',name:'Club Insider',branch:'REPUTATION',level:6,description:'Hadiah Collector Reputation meningkat 10%.'}] as const
export function getSkillTree(s:MarketState){return SKILL_TREE.map(skill=>({...skill,unlocked:s.skillUnlocks.includes(skill.id),available:s.level>=skill.level&&s.skillPoints>0}))}
export function unlockSkill(s:MarketState,id:string):{ok:boolean;message:string}{const skill=SKILL_TREE.find(x=>x.id===id);if(!skill)return {ok:false,message:'Skill tidak ditemukan.'};if(s.skillUnlocks.includes(id))return {ok:false,message:'Skill sudah terbuka.'};if(s.level<skill.level)return {ok:false,message:`Butuh Operator Level ${skill.level}.`};if(s.skillPoints<1)return {ok:false,message:'Skill Point tidak cukup. Naikkan Operator Level.'};s.skillPoints--;s.skillUnlocks.push(id);return {ok:true,message:`${skill.name} terbuka · ${skill.description}`}}
export function fuseCard(s:MarketState,cardId:string):{ok:boolean;message:string;result?:string} {
  const source=CARD_BY_ID[cardId]
  if(!source||(s.collection[cardId]??0)<1)return {ok:false,message:'Kartu sumber tidak ditemukan.'}
  if(s.lockedCards.includes(cardId))return {ok:false,message:'Kartu terkunci di Vault. Buka kunci sebelum Fusion.'}
  const protectedCopies=s.decks.reduce((total,deck)=>total+deck.cards.filter(id=>id===cardId).length,0)
  if((s.collection[cardId]??0)-protectedCopies<3)return {ok:false,message:'Fusion membutuhkan 3 salinan ekstra di luar deck aktif.'}
  if(s.materials.cyberCores<1)return {ok:false,message:'Fusion membutuhkan 1 Cyber Core.'}
  const rarityOrder=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Secret']
  const next=rarityOrder[rarityOrder.indexOf(source.rarity)+1]
  if(!next)return {ok:false,message:'Rarity kartu ini sudah tertinggi.'}
  const candidates=CARDS.filter(c=>c.rarity===next&&c.type===source.type)
  if(!candidates.length)return {ok:false,message:'Tidak ada resep fusion yang cocok untuk tipe kartu ini.'}
  const hash=[...cardId].reduce((n,ch)=>n+ch.charCodeAt(0),0)
  const result=candidates[hash%candidates.length]
  const sourceMeta=s.cardMeta[cardId]??{condition:80,provenance:'UNKNOWN',acquiredAt:0};s.collection[cardId]-=3;consumeCardCopies(s,cardId,3);recordCardAcquisition(s,result.id,`FUSION: ${source.name}`,Math.max(55,sourceMeta.condition-2));s.collection[result.id]=(s.collection[result.id]??0)+1
  s.materials.cyberCores-=1;s.newCards.unshift(result.id);s.newCards=s.newCards.slice(0,80)
  return {ok:true,message:`Fusion berhasil: ${source.name} → ${result.name}.`,result:result.id}
}

export function addTransaction(s:MarketState,kind:'sale'|'rental',label:string,amount:number):void { const value=Math.max(0,Math.floor(amount));s.cash+=value;s.stats.sales+=kind==='sale'?value:0;s.stats.rentalRevenue+=kind==='rental'?value:0;s.stats.transactions+=kind==='sale'?1:0;s.stats.history.push({id:cryptoId(),kind,label,amount:value,at:Date.now()});s.stats.history=s.stats.history.slice(-30); if(kind==='sale'){s.activity.daily.sales+=1;s.activity.weekly.sales+=1;s.exp+=8} }
export function claimMission(s:MarketState,id:string,reward:number):boolean { if(s.activity.claimed.includes(id))return false;s.activity.claimed.push(id);s.cash+=reward;s.exp+=20;s.stats.history.push({id:cryptoId(),kind:'upgrade',label:`Hadiah misi: ${id}`,amount:reward,at:Date.now()});return true }
export function addDeck(s:MarketState,name='Deck Baru'):Deck|null { if(s.decks.length>=8)return null;s.deckSerial+=1;s.activity.decksCreated+=1;s.activity.daily.decks+=1;s.activity.weekly.decks+=1;const deck={id:`deck-${s.deckSerial}`,name:name.trim().slice(0,24)||'Deck Baru',cards:[]};s.decks.push(deck);return deck }
export function getDeck(s:MarketState,id=s.activeDeckId):Deck { return s.decks.find(d=>d.id===id)??s.decks[0] }
export function adjustDeckCard(s:MarketState,deckId:string,cardId:string,delta:1|-1):{ok:boolean;message:string} { const d=s.decks.find(x=>x.id===deckId);if(!d||!CARD_BY_ID[cardId])return {ok:false,message:'Deck/kartu tidak ditemukan.'};const n=d.cards.filter(x=>x===cardId).length;if(delta===1){if(d.cards.length>=20)return {ok:false,message:'Deck maksimal 20 kartu.'};if(n>=2)return {ok:false,message:'Maksimal 2 duplikat.'};if(n>=(s.collection[cardId]??0))return {ok:false,message:'Jumlah kartu koleksi tidak cukup.'};d.cards.push(cardId)}else{if(n<1)return {ok:false,message:'Kartu tidak ada di deck.'};d.cards.splice(d.cards.lastIndexOf(cardId),1)}return {ok:true,message:'Deck diperbarui.'} }

const STAFF_CATALOG: Record<StaffRole,{name:string;hire:number;wage:number}> = {
  cashier:{name:'Kasir',hire:180,wage:45},
  manager:{name:'Manajer',hire:420,wage:90},
  marketer:{name:'Pemasar',hire:300,wage:70},
}
export const STAFF_OPTIONS = STAFF_CATALOG
export function hireStaff(s:MarketState,role:StaffRole):{ok:boolean;message:string}{
  const option=STAFF_CATALOG[role]
  if(!option)return {ok:false,message:'Posisi tidak valid.'}
  if(s.business.staff.length>=5)return {ok:false,message:'Tim sudah mencapai batas 5 karyawan.'}
  if(s.cash<option.hire)return {ok:false,message:`Butuh $${option.hire} untuk merekrut ${option.name}.`}
  if(s.business.staff.some(x=>x.role===role&&role!=='cashier'))return {ok:false,message:`Posisi ${option.name} sudah terisi.`}
  expense(s,option.hire,`Rekrut ${option.name}`,'upgrade')
  const id=cryptoId()
  s.business.staff.push({id,name:`${option.name} ${s.business.staff.filter(x=>x.role===role).length+1}`,role,level:1,wage:option.wage})
  return {ok:true,message:`${option.name} berhasil direkrut.`}
}
export function fireStaff(s:MarketState,id:string):{ok:boolean;message:string}{
  const i=s.business.staff.findIndex(x=>x.id===id)
  if(i<0)return {ok:false,message:'Karyawan tidak ditemukan.'}
  const [staff]=s.business.staff.splice(i,1)
  return {ok:true,message:`${staff.name} tidak lagi bekerja di toko.`}
}
export function payPayroll(s:MarketState):{ok:boolean;message:string}{
  const amount=s.business.staff.reduce((n,x)=>n+x.wage*x.level,0)
  if(!amount)return {ok:false,message:'Belum ada karyawan yang perlu digaji.'}
  if(s.cash<amount)return {ok:false,message:`Saldo tidak cukup. Total gaji: $${amount}.`}
  expense(s,amount,'Penggajian karyawan','upgrade')
  s.business.totalPayroll+=amount
  return {ok:true,message:`Gaji karyawan dibayar: $${amount}.`}
}
export function upgradeBusiness(s:MarketState):{ok:boolean;message:string}{
  const tier=s.business.shopTier
  if(tier>=5)return {ok:false,message:'Toko sudah mencapai level ekspansi maksimum.'}
  const cost=600*tier
  if(s.cash<cost)return {ok:false,message:`Butuh $${cost} untuk meningkatkan toko.`}
  expense(s,cost,`Ekspansi toko Tier ${tier+1}`,'upgrade')
  s.business.shopTier+=1;s.business.expansions+=1
  s.warehouseCapacity=Math.min(500,s.warehouseCapacity+20)
  return {ok:true,message:`Toko naik ke Tier ${tier+1}. Kapasitas gudang +20.`}
}
export function setBusinessMarkup(s:MarketState,markup:number):{ok:boolean;message:string}{
  const value=Math.floor(Math.max(70,Math.min(160,markup)))
  s.business.priceMarkup=value
  return {ok:true,message:`Markup harga toko diatur ke ${value}%.`}
}
export function retailPrice(s:MarketState,productId:ProductId):number{
  const product=SHOP_PRODUCTS.find(x=>x.id===productId)
  if(!product)return 20
  const marketer=s.business.staff.filter(x=>x.role==='marketer').reduce((n,x)=>n+x.level,0)
  const effective=s.business.priceMarkup+Math.min(12,marketer*3)
  return Math.max(1,Math.round(product.retail*effective/100))
}
export function businessSalesBonus(s:MarketState):number{
  const cashier=s.business.staff.filter(x=>x.role==='cashier').reduce((n,x)=>n+x.level,0)
  const manager=s.business.staff.filter(x=>x.role==='manager').reduce((n,x)=>n+x.level,0)
  return Math.min(.25,cashier*.04+manager*.03)
}
export function cardTradeValue(cardId:string):number{
  const card=CARD_BY_ID[cardId]
  if(!card)return 0
  const values:Record<string,number>={Common:12,Uncommon:22,Rare:45,Epic:90,Legendary:180,Mythic:350,Secret:700}
  return values[card.rarity]??10
}

export type CardMarketQuote={sell:number;buy:number;change:number;demand:'RENDAH'|'STABIL'|'TINGGI';index:number}
/** Deterministic market quote: hourly cycle + rarity scarcity + local player supply. No extra save fields required. */
export function getCardMarketQuote(s:MarketState,cardId:string,now=Date.now()):CardMarketQuote{
  const base=cardTradeValue(cardId);if(!base)return {sell:0,buy:0,change:0,demand:'STABIL',index:100}
  const card=CARD_BY_ID[cardId]!
  const rarityWeight:Record<string,number>={Common:-.035,Uncommon:0,Rare:.035,Epic:.055,Legendary:.075,Mythic:.095,Secret:.12}
  const owned=Math.max(0,s.collection[cardId]??0)
  const supplyPressure=Math.min(.22,owned*.028)
  const hash=[...cardId].reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,17)
  const hour=Math.floor(now/3_600_000)
  const cycle=Math.sin((hour+(hash%17))*Math.PI/6)*.085
  const transactionMomentum=Math.min(.06,s.stats.transactions/12000)
  const cityEventShift=getDailyCityEvent(now).marketShift
  const economyShift=cardTrendMultiplier(s.empire.economy,card.rarity)-1
  const change=Math.max(-.24,Math.min(.24,cycle+(rarityWeight[card.rarity]??0)-supplyPressure+transactionMomentum+cityEventShift+economyShift*.6))
  const index=Math.round(100*(1+change))
  const condition=s.cardMeta[cardId]?.condition??85,conditionFactor=.7+Math.max(1,Math.min(100,condition))*.003
  const sell=Math.max(1,Math.round(base*(1+change)*conditionFactor))
  const buy=Math.max(sell+1,Math.round(base*(1.65+change*.72)*conditionFactor))
  const demand:CardMarketQuote['demand']=change>.055?'TINGGI':change<-.055?'RENDAH':'STABIL'
  return {sell,buy,change:Math.round(change*100),demand,index}
}
export function sellCardToMarket(s:MarketState,cardId:string):{ok:boolean;message:string}{
  const card=CARD_BY_ID[cardId],owned=s.collection[cardId]??0
  if(!card||owned<1)return {ok:false,message:'Kartu tidak tersedia.'}
  if(s.lockedCards.includes(cardId))return {ok:false,message:'Kartu dikunci di Vault dan tidak bisa dijual.'}
  const protectedCopies=s.decks.reduce((total,deck)=>total+deck.cards.filter(id=>id===cardId).length,0)
  if(owned-protectedCopies<1)return {ok:false,message:'Semua salinan kartu sedang dipakai oleh deck tersimpan. Keluarkan kartu dari deck atau miliki duplikat.'}
  const value=getCardMarketQuote(s,cardId).sell
  s.collection[cardId]-=1;consumeCardCopies(s,cardId,1);s.cash+=value;s.stats.history.push({id:cryptoId(),kind:'sale',label:`Jual kartu ${card.name}`,amount:value,at:Date.now()})
  s.stats.history=s.stats.history.slice(-30)
  s.stats.sales+=value;s.stats.transactions+=1;s.activity.daily.sales+=1;s.activity.weekly.sales+=1
  return {ok:true,message:`${card.name} terjual ke pedagang seharga $${value}.`}
}
export function buyCardFromMarket(s:MarketState,cardId:string):{ok:boolean;message:string}{
  const card=CARD_BY_ID[cardId]
  if(!card)return {ok:false,message:'Kartu tidak ditemukan.'}
  const baseValue=getCardMarketQuote(s,cardId).buy,value=Math.max(1,Math.floor(baseValue*(s.skillUnlocks.includes('market-eye')? 0.95 : 1)))
  if(s.cash<value)return {ok:false,message:`Butuh $${value} untuk membeli ${card.name}.`}
  expense(s,value,`Beli kartu ${card.name}`,'stock')
  recordCardAcquisition(s,cardId,'MARKET EXCHANGE',70+Math.floor(Math.random()*26));s.collection[cardId]=(s.collection[cardId]??0)+1;s.newCards.unshift(cardId);s.newCards=s.newCards.slice(0,80)
  return {ok:true,message:`${card.name} berhasil dibeli dari pasar.`}
}
export function averageRating(s:MarketState):number { return s.stats.served?Math.max(1,Math.min(5,Math.round((s.stats.satisfactionTotal/s.stats.served)*10)/10)):3.5 }

export type LeagueTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master'
export const LEAGUE_TIERS: { id: LeagueTierId; name: string; points: number; reward: number; exp: number }[] = [
  { id: 'bronze', name: 'Bronze', points: 0, reward: 0, exp: 0 },
  { id: 'silver', name: 'Silver', points: 100, reward: 150, exp: 80 },
  { id: 'gold', name: 'Gold', points: 250, reward: 300, exp: 150 },
  { id: 'platinum', name: 'Platinum', points: 500, reward: 500, exp: 250 },
  { id: 'diamond', name: 'Diamond', points: 850, reward: 800, exp: 400 },
  { id: 'master', name: 'Master', points: 1300, reward: 1200, exp: 600 },
]
export type LeagueProgress = { points: number; tier: typeof LEAGUE_TIERS[number]; next: typeof LEAGUE_TIERS[number] | null; progress: number; pointsToNext: number }
export function getLeagueProgress(s: MarketState): LeagueProgress {
  const points = Math.max(0, s.activity.rankedWins * 25 - s.activity.rankedLosses * 8)
  let index = 0
  for (let i = 1; i < LEAGUE_TIERS.length; i++) if (points >= LEAGUE_TIERS[i].points) index = i
  const tier = LEAGUE_TIERS[index]
  const next = LEAGUE_TIERS[index + 1] ?? null
  const span = next ? next.points - tier.points : 1
  return { points, tier, next, progress: next ? Math.max(0, Math.min(100, (points - tier.points) / span * 100)) : 100, pointsToNext: next ? next.points - points : 0 }
}
export function isLeagueTierUnlocked(s: MarketState, tierId: string): boolean {
  const tier = LEAGUE_TIERS.find(x => x.id === tierId)
  if (!tier || tier.id === 'bronze') return false
  return getLeagueProgress(s).points >= tier.points || s.activity.achievements.includes(`league-tier-${tier.id}`)
}
export function syncLeagueMilestones(s: MarketState): void {
  for (const tier of LEAGUE_TIERS) {
    if (tier.id !== 'bronze' && getLeagueProgress(s).points >= tier.points) {
      const key = `league-tier-${tier.id}`
      if (!s.activity.achievements.includes(key)) s.activity.achievements.push(key)
    }
  }
}
export function claimLeagueReward(s: MarketState, tierId: string): { ok: boolean; message: string } {
  const tier = LEAGUE_TIERS.find(x => x.id === tierId)
  if (!tier || tier.id === 'bronze') return { ok: false, message: 'Hadiah liga tidak ditemukan.' }
  const key = `league-reward-${tier.id}`
  if (s.activity.claimed.includes(key)) return { ok: false, message: 'Hadiah liga ini sudah diklaim.' }
  if (!isLeagueTierUnlocked(s, tier.id)) return { ok: false, message: 'Poin liga belum mencukupi.' }
  s.activity.claimed.push(key)
  s.cash += tier.reward
  s.exp += tier.exp
  s.stats.history.push({ id: cryptoId(), kind: 'upgrade', label: `Hadiah promosi liga · ${tier.name}`, amount: tier.reward, at: Date.now() })
  s.stats.history = s.stats.history.slice(-30)
  return { ok: true, message: `Promosi ${tier.name} diklaim · +$${tier.reward} dan +${tier.exp} EXP.` }
}
export const MISSION_DEFS = [
  // Cerita & milestone permanen
  {id:'first-sale',title:'Transaksi pertama',description:'Selesaikan transaksi penjualan pertamamu.',period:'ever',target:1,reward:40,progress:(s:MarketState)=>s.stats.transactions},
  {id:'buy-rack',title:'Toko mulai berkembang',description:'Beli rak display pertama untuk tokomu.',period:'ever',target:1,reward:35,progress:(s:MarketState)=>s.activity.racksBought},
  {id:'first-restock',title:'Rak siap berjualan',description:'Isi rak display dengan stok dari gudang.',period:'ever',target:1,reward:30,progress:(s:MarketState)=>s.activity.itemsRestocked},
  {id:'make-deck',title:'Arsitek deck',description:'Buat satu deck tambahan di Deck Builder.',period:'ever',target:1,reward:50,progress:(s:MarketState)=>s.activity.decksCreated},
  {id:'first-win',title:'Kemenangan perdana',description:'Menangkan duel kartu melawan AI.',period:'ever',target:1,reward:100,progress:(s:MarketState)=>s.stats.wins},
  {id:'build-table',title:'Arena dibuka',description:'Tempatkan meja Battle di tokomu.',period:'ever',target:1,reward:90,progress:(s:MarketState)=>s.activity.tablesPlaced},
  {id:'first-rent',title:'Arena menghasilkan',description:'Dapatkan pendapatan pertama dari penyewaan arena.',period:'ever',target:1,reward:80,progress:(s:MarketState)=>s.stats.rentalRevenue},
  {id:'ten-sales',title:'Pedagang andal',description:'Selesaikan 10 transaksi penjualan.',period:'ever',target:10,reward:100,progress:(s:MarketState)=>s.stats.transactions},
  {id:'five-packs',title:'Pemburu pack',description:'Buka 5 card pack.',period:'ever',target:5,reward:75,progress:(s:MarketState)=>s.stats.openedPacks},
  {id:'rare-pull',title:'Penemuan langka',description:'Dapatkan kartu Rare, Epic, Legendary, atau Mythic.',period:'ever',target:1,reward:60,progress:(s:MarketState)=>s.stats.rareCards},
  {id:'collect-25',title:'Kolektor berkembang',description:'Kumpulkan total 25 kartu, termasuk duplikat.',period:'ever',target:25,reward:120,progress:(s:MarketState)=>Object.values(s.collection).reduce((a,b)=>a+b,0)},
  {id:'fifty-sales',title:'Raja pasar',description:'Selesaikan 50 transaksi penjualan.',period:'ever',target:50,reward:300,progress:(s:MarketState)=>s.stats.transactions},
  {id:'five-wins',title:'Ahli duel',description:'Menangkan 5 duel AI.',period:'ever',target:5,reward:220,progress:(s:MarketState)=>s.stats.wins},
  // Misi harian, reset otomatis mengikuti tanggal perangkat
  {id:'daily-sales',title:'Harian · Layani 3 transaksi',description:'Selesaikan 3 transaksi penjualan hari ini.',period:'daily',target:3,reward:50,progress:(s:MarketState)=>s.activity.daily.sales},
  {id:'daily-packs',title:'Harian · Buka 2 pack',description:'Buka 2 card pack hari ini.',period:'daily',target:2,reward:45,progress:(s:MarketState)=>s.activity.daily.packs},
  {id:'daily-win',title:'Harian · Menang duel',description:'Menangkan 1 duel AI hari ini.',period:'daily',target:1,reward:70,progress:(s:MarketState)=>s.activity.daily.wins},
  {id:'daily-restock',title:'Harian · Isi ulang stok',description:'Isi ulang total 5 unit stok ke rak.',period:'daily',target:5,reward:45,progress:(s:MarketState)=>s.activity.daily.restocks},
  {id:'daily-deck',title:'Harian · Rancang deck',description:'Buat 1 deck baru hari ini.',period:'daily',target:1,reward:55,progress:(s:MarketState)=>s.activity.daily.decks},
  {id:'daily-rare',title:'Harian · Kartu istimewa',description:'Temukan 1 kartu Rare atau lebih tinggi.',period:'daily',target:1,reward:60,progress:(s:MarketState)=>s.activity.daily.rareCards},
  // Misi mingguan, reset otomatis setiap Senin
  {id:'weekly-sales',title:'Mingguan · 20 transaksi',description:'Selesaikan 20 transaksi penjualan minggu ini.',period:'weekly',target:20,reward:250,progress:(s:MarketState)=>s.activity.weekly.sales},
  {id:'weekly-win',title:'Mingguan · 5 kemenangan',description:'Menangkan 5 duel AI minggu ini.',period:'weekly',target:5,reward:300,progress:(s:MarketState)=>s.activity.weekly.wins},
  {id:'weekly-rent',title:'Mingguan · Arena produktif',description:'Dapatkan total $200 dari sewa arena.',period:'weekly',target:200,reward:220,progress:(s:MarketState)=>s.activity.weekly.rentals},
  {id:'weekly-packs',title:'Mingguan · Koleksi pack',description:'Buka 8 card pack minggu ini.',period:'weekly',target:8,reward:180,progress:(s:MarketState)=>s.activity.weekly.packs},
  {id:'weekly-restock',title:'Mingguan · Gudang aktif',description:'Isi ulang total 25 unit stok ke rak.',period:'weekly',target:25,reward:180,progress:(s:MarketState)=>s.activity.weekly.restocks},
  {id:'weekly-rare',title:'Mingguan · Pemburu rarity',description:'Temukan 5 kartu Rare atau lebih tinggi.',period:'weekly',target:5,reward:240,progress:(s:MarketState)=>s.activity.weekly.rareCards},
] as const
export function defaultDeckCards():string[] { return [...START_DECK] }
