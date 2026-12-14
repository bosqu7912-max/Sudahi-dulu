import { CARD_BY_ID } from './cards'
import type { MarketState } from './market'

type ArcStep={title:string;story:string;objective:string;target:number;reward:number;fragments:number;reputation:number;progress:(s:MarketState)=>number}
type Arc={id:string;name:string;faction:string;summary:string;steps:ArcStep[]}
const ARCS:Arc[]=[
 {id:'neon-syndicate',name:'THE NEON SYNDICATE',faction:'Gang Neon',summary:'Jaringan broker yang menguasai jalur transaksi distrik.',steps:[
  {title:'Sinyal di Gang Belakang',story:'Broker Vexa menawarkan akses jika Operator membuktikan kemampuan bertahan di arena.',objective:'Menangkan 1 duel AI.',target:1,reward:100,fragments:4,reputation:5,progress:s=>s.stats.wins},
  {title:'Arus Uang Bawah Tanah',story:'Syndicate meminta bukti bahwa tokomu mampu menggerakkan ekonomi distrik.',objective:'Capai penjualan harian $200.',target:200,reward:180,fragments:6,reputation:8,progress:s=>s.activity.daily.sales},
  {title:'Kunci Jalur Neon',story:'Kepercayaan broker telah didapat. Selesaikan kontrak terakhir untuk membuka jalur perdagangan.',objective:'Kumpulkan 25 Collector Reputation.',target:25,reward:300,fragments:10,reputation:15,progress:s=>s.clubReputation},
 ]},
 {id:'archive-keepers',name:'THE ARCHIVE KEEPERS',faction:'Penjaga Arsip',summary:'Kelompok autentikator yang menjaga sejarah kartu Nexus.',steps:[
  {title:'Kartu yang Hilang',story:'Arsiparis meminta Operator menemukan kartu langka untuk memulai penyelidikan.',objective:'Miliki setidaknya 1 kartu Rare atau lebih tinggi.',target:1,reward:120,fragments:5,reputation:6,progress:s=>Object.entries(s.collection).filter(([id,n])=>n>0&&['Rare','Epic','Legendary','Mythic','Secret'].includes(CARD_BY_ID[id]?.rarity??'')).length},
  {title:'Verifikasi Provenance',story:'Satu identitas kartu harus diverifikasi sebelum arsip dibuka.',objective:'Autentikasi penuh 1 jenis kartu di Research Lab.',target:1,reward:200,fragments:8,reputation:10,progress:s=>Object.values(s.cardResearch).filter(r=>r.authenticated).length},
  {title:'Arsip Terlarang',story:'Arsiparis mempercayakan koordinat arsip terakhir kepada Operator.',objective:'Menangkan 5 duel AI.',target:5,reward:350,fragments:12,reputation:18,progress:s=>s.stats.wins},
 ]},
 {id:'ghostline',name:'GHOSTLINE PROTOCOL',faction:'Ghostline',summary:'Jaringan kurir data yang bergerak di antara distrik dan Nexus.',steps:[
  {title:'Paket Pertama',story:'Ghostline menguji ketelitian Operator melalui pengumpulan data booster.',objective:'Buka 3 booster pack.',target:3,reward:100,fragments:6,reputation:5,progress:s=>s.stats.openedPacks},
  {title:'Rute Aman',story:'Kurir senior meminta bukti konsistensi dalam pertempuran.',objective:'Menangkan 3 duel AI.',target:3,reward:200,fragments:8,reputation:10,progress:s=>s.stats.wins},
  {title:'Protokol Ekstraksi',story:'Rute terakhir aktif. Reputasi akan membuka akses jaringan permanen.',objective:'Kumpulkan 50 Collector Reputation.',target:50,reward:400,fragments:15,reputation:20,progress:s=>s.clubReputation},
 ]},
]
export function getFactionArcs(s:MarketState){return ARCS.map(arc=>{const completed=arc.steps.filter((_,i)=>s.activity.claimed.includes(`faction-arc-${arc.id}-${i}`)).length,step=arc.steps[completed],progress=step?Math.min(step.target,Math.max(0,step.progress(s))):arc.steps.at(-1)!.target;return {id:arc.id,name:arc.name,faction:arc.faction,summary:arc.summary,completed,total:arc.steps.length,step:step?{...step,progress,ready:progress>=step.target}:null}})}
export function claimFactionArcStep(s:MarketState,id:string){const arc=ARCS.find(x=>x.id===id);if(!arc)return {ok:false,message:'Faksi tidak ditemukan.'};const completed=arc.steps.findIndex((_,i)=>!s.activity.claimed.includes(`faction-arc-${id}-${i}`));if(completed<0)return {ok:false,message:'Alur cerita faksi ini sudah selesai.'};const step=arc.steps[completed];if(step.progress(s)<step.target)return {ok:false,message:'Objektif cerita belum terpenuhi.'};const key=`faction-arc-${id}-${completed}`;if(s.activity.claimed.includes(key))return {ok:false,message:'Hadiah cerita sudah diklaim.'};s.activity.claimed.push(key);s.cash+=step.reward;s.exp+=30;s.materials.digitalFragments=Math.min(99999,s.materials.digitalFragments+step.fragments);s.clubReputation=Math.min(999999,s.clubReputation+step.reputation);return {ok:true,message:`${step.title} selesai · +$${step.reward}, +${step.fragments} Fragment, +${step.reputation} Reputation.`}}
