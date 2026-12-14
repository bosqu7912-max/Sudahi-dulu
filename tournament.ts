import type { MarketState } from './market'

export type TournamentKind='daily'|'weekly'|'regional'|'exclusive'|'district'|'city'|'national'|'grand'
export type TournamentDifficulty='Beginner'|'Amateur'|'Professional'|'Expert'|'Champion'
export type TournamentRound={label:string;opponent:string;difficulty:TournamentDifficulty;status:'locked'|'active'|'won'|'lost'}
export type TournamentRecord={id:string;kind:TournamentKind;name:string;status:'active'|'won'|'lost'|'claimed';round:number;rounds:number;entryFee:number;opponent:string;difficulty:TournamentDifficulty;deckSnapshot:string[];wins:number;losses:number;startedAt:number;updatedAt:number;rewardClaimed:boolean;bracket:TournamentRound[]}
export type SeasonRecord={season:number;points:number;rating:number;rank:'Contender'|'Elite'|'Master'|'Grandmaster';reward:number;claimedAt:number}
export type TournamentState={version:1;current:TournamentRecord|null;history:TournamentRecord[];rating:number;bestRating:number;points:number;season:number;titles:string[];leaderboard:Record<string,{points:number;wins:number;losses:number}>;seasonHistory:SeasonRecord[];seasonClaims:number[];lastDaily:string;lastWeekly:string}
export const TOURNAMENT_OPPONENTS=[
 {name:'Cipher-09',difficulty:'Beginner' as const,style:'Defensive'},
 {name:'Neon Fox',difficulty:'Amateur' as const,style:'Aggro'},
 {name:'Byte Wolf',difficulty:'Professional' as const,style:'Tempo'},
 {name:'Patch Ghost',difficulty:'Expert' as const,style:'Control'},
 {name:'Null Princess',difficulty:'Champion' as const,style:'Combo'},
 {name:'Kernel-7',difficulty:'Expert' as const,style:'Fortress'},
 {name:'Packet Queen',difficulty:'Professional' as const,style:'Disruption'},
 {name:'Glitch Witch',difficulty:'Expert' as const,style:'Combo'},
 {name:'Dark Matter',difficulty:'Expert' as const,style:'Control'},
 {name:'Overclock',difficulty:'Champion' as const,style:'Balanced'},
]
export const TOURNAMENT_DEFS:Record<TournamentKind,{name:string;fee:number;rating:number;reward:number;rounds:number;minimumCards:number}>={
 daily:{name:'Daily Neon Cup',fee:25,rating:0,reward:150,rounds:3,minimumCards:8},
 weekly:{name:'Weekly Circuit',fee:100,rating:700,reward:650,rounds:3,minimumCards:10},
 regional:{name:'Regional Clash',fee:180,rating:950,reward:1100,rounds:3,minimumCards:12},
 exclusive:{name:'Black Signal Invitational',fee:300,rating:1250,reward:1900,rounds:3,minimumCards:12},
 district:{name:'District Championship',fee:120,rating:650,reward:500,rounds:3,minimumCards:10},
 city:{name:'City Championship',fee:250,rating:900,reward:1250,rounds:3,minimumCards:12},
 national:{name:'National Championship',fee:500,rating:1300,reward:3000,rounds:3,minimumCards:15},
 grand:{name:'Nexus Grand Championship',fee:1000,rating:1700,reward:6500,rounds:3,minimumCards:18},
}
export const defaultTournamentState=():TournamentState=>({version:1,current:null,history:[],rating:500,bestRating:500,points:0,season:1,titles:[],leaderboard:{},seasonHistory:[],seasonClaims:[],lastDaily:'',lastWeekly:''})
const safeInt=(v:unknown,min=0,max=1e9)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):0
export function sanitizeTournamentState(raw:unknown):TournamentState{
 const d=defaultTournamentState(),s=raw&&typeof raw==='object'?raw as Record<string,any>:{}
 const clean=(r:any):TournamentRecord|null=>{if(!r||typeof r!=='object'||!['daily','weekly','regional','exclusive','district','city','national','grand'].includes(r.kind)||!Array.isArray(r.deckSnapshot))return null
 const def=TOURNAMENT_DEFS[r.kind as TournamentKind]
 const bracket:Array<TournamentRound>=Array.isArray(r.bracket)?r.bracket.slice(0,8).map((b:any,i:number)=>({label:['QUARTERFINAL','SEMIFINAL','FINAL'][i]??`ROUND ${i+1}`,opponent:typeof b?.opponent==='string'?b.opponent.slice(0,64):'Cipher-09',difficulty:['Beginner','Amateur','Professional','Expert','Champion'].includes(b?.difficulty)?b.difficulty:'Amateur',status:['locked','active','won','lost'].includes(b?.status)?b.status:(i===0?'active':'locked')})):[{label:'QUARTERFINAL',opponent:typeof r.opponent==='string'?r.opponent:'Cipher-09',difficulty:'Amateur',status:'active'},{label:'SEMIFINAL',opponent:'Byte Wolf',difficulty:'Professional',status:'locked'},{label:'FINAL',opponent:'Overclock',difficulty:'Champion',status:'locked'}]
 return {id:typeof r.id==='string'?r.id.slice(0,80):'legacy-tournament',kind:r.kind,status:['active','won','lost','claimed'].includes(r.status)?r.status:'active',name:def.name,round:safeInt(r.round,1,def.rounds)||1,rounds:def.rounds,entryFee:def.fee,opponent:typeof r.opponent==='string'?r.opponent.slice(0,64):'Cipher-09',difficulty:['Beginner','Amateur','Professional','Expert','Champion'].includes(r.difficulty)?r.difficulty:'Amateur',deckSnapshot:r.deckSnapshot.filter((x:unknown)=>typeof x==='string').slice(0,40),wins:safeInt(r.wins,0,20),losses:safeInt(r.losses,0,20),startedAt:safeInt(r.startedAt),updatedAt:safeInt(r.updatedAt),rewardClaimed:r.rewardClaimed===true,bracket}}
 const leaderboard: TournamentState['leaderboard']={}
 if(s.leaderboard&&typeof s.leaderboard==='object')for(const [k,v] of Object.entries(s.leaderboard).slice(0,100)){const x=v as any;leaderboard[k.slice(0,64)]={points:safeInt(x?.points),wins:safeInt(x?.wins),losses:safeInt(x?.losses)}}
 return {version:1,current:clean(s.current),history:Array.isArray(s.history)?s.history.map(clean).filter(Boolean).slice(-100) as TournamentRecord[]:[],rating:safeInt(s.rating,0,5000)||500,bestRating:safeInt(s.bestRating,0,5000)||safeInt(s.rating,0,5000)||500,points:safeInt(s.points),season:safeInt(s.season,1,999)||1,seasonHistory:Array.isArray(s.seasonHistory)?s.seasonHistory.filter((x:any)=>x&&Number.isFinite(x.season)).slice(-20).map((x:any)=>({season:safeInt(x.season,1,999),points:safeInt(x.points),rating:safeInt(x.rating,0,5000),rank:['Contender','Elite','Master','Grandmaster'].includes(x.rank)?x.rank:'Contender',reward:safeInt(x.reward),claimedAt:safeInt(x.claimedAt)})):[],seasonClaims:Array.isArray(s.seasonClaims)?s.seasonClaims.filter((x:unknown)=>typeof x==='number').map((x:number)=>safeInt(x,1,999)).slice(-100):[],titles:Array.isArray(s.titles)?s.titles.filter((x:unknown)=>typeof x==='string').slice(0,50):[],leaderboard,lastDaily:typeof s.lastDaily==='string'?s.lastDaily.slice(0,20):'',lastWeekly:typeof s.lastWeekly==='string'?s.lastWeekly.slice(0,20):''}
}
export function registerTournament(s:MarketState,kind:TournamentKind,now=Date.now()):{ok:boolean;reason?:string}{
 const t=s.tournament,def=TOURNAMENT_DEFS[kind],deck=s.decks.find(d=>d.id===s.activeDeckId)
 if(t.current?.status==='active')return {ok:false,reason:'Selesaikan turnamen aktif terlebih dahulu.'}
 if(!deck||deck.cards.length<def.minimumCards)return {ok:false,reason:`Deck aktif membutuhkan minimal ${def.minimumCards} kartu.`}
 if(deck.cards.some(id=>(s.collection[id]??0)<deck.cards.filter(x=>x===id).length))return {ok:false,reason:'Deck memakai kartu yang tidak dimiliki.'}
 if(t.rating<def.rating)return {ok:false,reason:`Peringkat minimal ${def.rating} diperlukan.`}
 if(s.cash<def.fee)return {ok:false,reason:`Biaya pendaftaran ${def.fee} tidak mencukupi.`}
 s.cash-=def.fee;s.stats.expenses+=def.fee
 s.stats.history.push({id:`tournament-entry-${now}-${t.history.length}`,kind:'upgrade',label:`Pendaftaran ${def.name}`,amount:-def.fee,at:now})
 const seed=t.history.length+t.season,chosen=[0,1,2].map(i=>TOURNAMENT_OPPONENTS[(seed+i*3)%TOURNAMENT_OPPONENTS.length]);const opponent=chosen[0]
 const bracket:TournamentRound[]=[{label:'QUARTERFINAL',opponent:chosen[0].name,difficulty:chosen[0].difficulty,status:'active'},{label:'SEMIFINAL',opponent:chosen[1].name,difficulty:chosen[1].difficulty,status:'locked'},{label:'FINAL',opponent:kind==='grand'?'Overclock':chosen[2].name,difficulty:kind==='grand'?'Champion':chosen[2].difficulty,status:'locked'}]
 t.current={id:`t-${now}-${t.history.length}`,kind,name:def.name,status:'active',round:1,rounds:def.rounds,entryFee:def.fee,opponent:opponent.name,difficulty:opponent.difficulty,deckSnapshot:[...deck.cards],wins:0,losses:0,startedAt:now,updatedAt:now,rewardClaimed:false,bracket}
 return {ok:true}
}
export function resolveTournamentMatch(s:MarketState,won:boolean,now=Date.now()):{advanced:boolean;complete:boolean;reward:number}{
 const r=s.tournament.current;if(!r||r.status!=='active')return {advanced:false,complete:false,reward:0}
 r.updatedAt=now
 const bracketRound=r.bracket[r.round-1];if(bracketRound)bracketRound.status=won?'won':'lost'
 if(!won){r.losses++;const rival=s.tournament.leaderboard[r.opponent]??={points:0,wins:0,losses:0};rival.wins++;rival.points+=10;r.status='lost';s.tournament.rating=Math.max(100,s.tournament.rating-35);s.tournament.bestRating=Math.max(s.tournament.bestRating,s.tournament.rating);s.tournament.points=Math.max(0,s.tournament.points-10);s.tournament.history.unshift({...r});s.tournament.history=s.tournament.history.slice(0,100);s.tournament.current=null;return {advanced:false,complete:true,reward:0}}
 r.wins++;s.tournament.rating=Math.min(5000,s.tournament.rating+45);s.tournament.bestRating=Math.max(s.tournament.bestRating,s.tournament.rating);s.tournament.points+=25
 const row=s.tournament.leaderboard['PLAYER']??={points:0,wins:0,losses:0};row.points+=25;row.wins++;const rival=s.tournament.leaderboard[r.opponent]??={points:0,wins:0,losses:0};rival.losses++
 if(r.round<r.rounds){r.round++;const nextRound=r.bracket[r.round-1];const next=TOURNAMENT_OPPONENTS.find(x=>x.name===nextRound?.opponent)??TOURNAMENT_OPPONENTS[(r.round+s.tournament.season+r.wins)%TOURNAMENT_OPPONENTS.length];r.opponent=next.name;r.difficulty=next.difficulty;if(nextRound)nextRound.status='active';return {advanced:true,complete:false,reward:0}}
 r.status='won';s.tournament.titles.unshift(`${r.name} · Season ${s.tournament.season}`);s.tournament.titles=s.tournament.titles.slice(0,50);s.tournament.history.unshift({...r});s.tournament.history=s.tournament.history.slice(0,100);s.tournament.current=null
 return {advanced:false,complete:true,reward:TOURNAMENT_DEFS[r.kind].reward}
}
export function claimTournamentReward(s:MarketState):{ok:boolean;reward:number}{
 const r=s.tournament.history.find(x=>x.status==='won'&&!x.rewardClaimed);if(!r)return {ok:false,reward:0}
 r.rewardClaimed=true;r.status='claimed';const reward=TOURNAMENT_DEFS[r.kind].reward;s.cash+=reward;s.exp+=80;s.materials.digitalFragments+=Math.max(5,Math.floor(reward/100))
 const packReward:Partial<Record<TournamentKind,keyof MarketState['packs']>>={weekly:'rare',district:'rare',exclusive:'premium',national:'event',grand:'premium'}
 const cardReward:Partial<Record<TournamentKind,string>>={regional:'quantum-operator',city:'data-phantom',national:'quantum-operator',grand:'limited'}
 const pack=packReward[r.kind];if(pack)s.packs[pack]=(s.packs[pack]??0)+1
 const card=cardReward[r.kind];if(card){s.collection[card]=(s.collection[card]??0)+1;s.cardCopies[card]??=[];s.cardCopySerial=(s.cardCopySerial??0)+1;s.cardCopies[card].push({serial:`CHAMP-${r.id}-${s.cardCopySerial}`,condition:100,provenance:r.name,acquiredAt:Date.now()});s.cardMeta[card]={condition:100,provenance:r.name,acquiredAt:Date.now()}}
 if(['exclusive','national','grand'].includes(r.kind))s.materials.evolutionCrystals+=1
 if(r.kind==='grand')s.shopTheme='amber'
 s.activity.achievements.push(`tournament-${r.kind}-${r.id}`);return {ok:true,reward}
}

export function claimSeasonRewards(s:MarketState,now=Date.now()):{ok:boolean;reason?:string;reward:number;rank?:SeasonRecord['rank']}{
 const t=s.tournament;if(t.current?.status==='active')return {ok:false,reason:'Selesaikan turnamen aktif sebelum menutup musim.',reward:0};if(t.points<250)return {ok:false,reason:'Minimal 250 poin musim diperlukan.',reward:0};if(t.seasonClaims.includes(t.season))return {ok:false,reason:'Hadiah musim ini sudah diklaim.',reward:0};
 const rank:SeasonRecord['rank']=t.points>=1500?'Grandmaster':t.points>=750?'Master':t.points>=400?'Elite':'Contender';const reward=rank==='Grandmaster'?5000:rank==='Master'?2500:rank==='Elite'?1200:500;const season=t.season,points=t.points,rating=t.rating;
 s.cash+=reward;s.exp+=rank==='Grandmaster'?250:rank==='Master'?160:rank==='Elite'?100:50;s.materials.digitalFragments+=rank==='Grandmaster'?50:rank==='Master'?30:rank==='Elite'?18:8;if(rank==='Master'||rank==='Grandmaster')s.materials.evolutionCrystals+=1;if(rank==='Grandmaster')s.packs.premium=(s.packs.premium??0)+1;
 const title=`${rank} · Season ${season}`;t.titles.unshift(title);t.titles=t.titles.slice(0,50);t.seasonClaims.push(season);t.seasonHistory.unshift({season,points,rating,rank,reward,claimedAt:now});t.seasonHistory=t.seasonHistory.slice(0,20);t.season++;t.points=0;for(const row of Object.values(t.leaderboard))row.points=0;return {ok:true,reward,rank};
}
