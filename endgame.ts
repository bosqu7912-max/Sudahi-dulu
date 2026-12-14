export const ENDGAME_STAGES = [
  { id:'null-princess', name:'Null Princess', title:'NULL PROTOCOL', difficulty:'Expert', reward:500, exp:120 },
  { id:'packet-queen', name:'Packet Queen', title:'PACKET STORM', difficulty:'Expert', reward:650, exp:150 },
  { id:'dark-matter', name:'Dark Matter', title:'DARK DRAIN', difficulty:'Champion', reward:800, exp:180 },
  { id:'overclock', name:'Overclock', title:'SINGULARITY', difficulty:'Champion', reward:1100, exp:220 },
  { id:'the-overlord', name:'THE OVERLORD', title:'NEXUS ASCENSION FINAL', difficulty:'Champion', reward:2500, exp:500 },
] as const
export type EndgameState = { unlocked:boolean; active:boolean; stage:number; bestStage:number; clears:number; completedRuns:number; totalCash:number; totalExp:number; lastResult:'none'|'win'|'loss' }
export type EndgameResult = { ok:boolean; message:string; completed:boolean; reward:number; exp:number }
export function defaultEndgameState():EndgameState{return {unlocked:false,active:false,stage:0,bestStage:0,clears:0,completedRuns:0,totalCash:0,totalExp:0,lastResult:'none'}}
export function sanitizeEndgameState(value:unknown,unlockedByProgress=false):EndgameState{
 const v=value&&typeof value==='object'?value as Record<string,unknown>:{};const n=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)?Math.max(min,Math.min(max,Math.floor(x))):0
 const unlocked=v.unlocked===true||unlockedByProgress,rawStage=typeof v.stage==='number'&&Number.isInteger(v.stage)?v.stage:0,active=unlocked&&v.active===true&&rawStage>=1&&rawStage<=5,stage=active?rawStage:0
 return {unlocked,active,stage,bestStage:n(v.bestStage,0,5),clears:n(v.clears,0,999999),completedRuns:n(v.completedRuns,0,999999),totalCash:n(v.totalCash,0,999999999),totalExp:n(v.totalExp,0,999999999),lastResult:v.lastResult==='win'||v.lastResult==='loss'?v.lastResult:'none'}
}
export function startEndgame(state:EndgameState):EndgameResult{
 if(!state.unlocked)return {ok:false,message:'Nexus Ascension terkunci. Kalahkan The Overlord di World Championship terlebih dahulu.',completed:false,reward:0,exp:0}
 if(state.active)return {ok:false,message:'Run Nexus Ascension masih aktif.',completed:false,reward:0,exp:0}
 state.active=true;state.stage=1;state.lastResult='none'
 return {ok:true,message:'Nexus Ascension dimulai. Lima duel harus dituntaskan berurutan.',completed:false,reward:0,exp:0}
}
export function resolveEndgameStage(state:EndgameState,won:boolean):EndgameResult{
 if(!state.unlocked||!state.active||state.stage<1||state.stage>5)return {ok:false,message:'Tidak ada stage Nexus Ascension aktif.',completed:false,reward:0,exp:0}
 if(!won){state.active=false;state.stage=0;state.lastResult='loss';return {ok:true,message:'Run gagal. Progres run di-reset; rekor terbaik tetap tersimpan.',completed:false,reward:0,exp:0}}
 const stage=ENDGAME_STAGES[state.stage-1];state.clears++;state.bestStage=Math.max(state.bestStage,state.stage);state.totalCash+=stage.reward;state.totalExp+=stage.exp;state.lastResult='win'
 if(state.stage===5){state.active=false;state.stage=0;state.completedRuns++;return {ok:true,message:'NEXUS ASCENSION SELESAI! Gelar Ascendant diperoleh.',completed:true,reward:stage.reward,exp:stage.exp}}
 state.stage++;return {ok:true,message:`${stage.name} dikalahkan. Stage berikutnya terbuka.`,completed:false,reward:stage.reward,exp:stage.exp}
}
