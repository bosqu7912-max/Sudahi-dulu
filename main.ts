import './main.css'
import { Audio } from './audio'
import { Input } from './input'
import { GameLoop } from './loop'
import { MARKET_SAVE_KEY, MarketStore } from './market'
import { Game } from './game'
import { TouchControls } from './touch'
import { Ui, type Page } from './ui'
import { MultiplayerClient } from './multiplayer'

async function boot(){
  document.documentElement.lang='id';document.title='Hacker Card Market Simulator · V4.0 Neon District'
  const canvas=document.querySelector<HTMLCanvasElement>('#game')!,root=document.getElementById('ui')!
  const market=new MarketStore(),input=new Input(canvas),audio=new Audio()
  if(!market.state.settings.quality){market.commit(s=>{s.settings.quality=matchMedia('(pointer: coarse)').matches?'medium':'high'})}
  const {Renderer}=await import('./renderer')
  const renderer=new Renderer(canvas,market.state.settings.quality)
  let ui:Ui|undefined
  const game=new Game(renderer,input,audio,market,{interact:(kind,id)=>{if(kind==='cashier')ui?.open('operations');else if(kind==='booth')ui?.open('operations');else if(kind==='computer')ui?.open('shop');else if(kind==='collection')ui?.open('collection');else if(kind==='deck')ui?.open('deck');else if(kind==='rack'&&id)ui?.open(`rack:${id}`);else if(kind==='battle')ui?.open('arena');else if(kind==='business')ui?.open('business');else if(kind==='arena'||kind==='city-arcade'){game.enterInterior('arena');ui?.open('arena')}else if(kind==='city-market'){game.enterInterior('auction');ui?.open('auction')}else if(kind==='city-guild'){game.enterInterior('club');ui?.open('club')}else if(kind==='city-hub')ui?.open('cybercore');else if(kind==='city-expedition'){game.enterInterior('expedition');ui?.open('expedition')}else if(kind==='city-vault'){game.enterInterior('vault');ui?.open('vault')}else if(kind==='city-bazaar'){game.enterInterior('bazaar');ui?.open('business')}else if(kind==='city-skyline'){game.enterInterior('championship');ui?.open('progression')}else if(kind==='city-underground'){game.enterInterior('arena');ui?.open('arena')}else if(kind==='city-pulse')ui?.open('events');else if(kind==='city-black-market'){game.enterInterior('black-market');ui?.open('black-market')}else if(kind==='city-lab'){game.enterInterior('research');ui?.open('research')}else if(kind==='city-hidden'){if(market.state.clubReputation>=60){game.enterInterior('black-site');ui?.open('black-site')}else ui?.toast('Hidden Signal Room terkunci. Butuh 60 Collector Reputation.')}else if(kind==='interior-terminal'&&id){const page:Record<string,Page>={club:'club',research:'research','black-market':'black-market',vault:'vault',auction:'auction',bazaar:'business',arena:'arena',championship:'progression',expedition:'expedition','black-site':'black-site'};ui?.open(page[id]??'home')}else if(kind==='championship-trophy'&&id){const trophy=market.state.championship.trophies.find(item=>item.id===id);ui?.toast(trophy?`${trophy.name} · ${trophy.description} · ${trophy.source}`:'Trophy record unavailable.')}else if(kind==='exit-interior'){game.exitInterior();ui?.toast('Kembali ke Neon District.')}else if(kind==='city-npc'&&id)ui?.openCityContact(id);else if(kind==='npc'&&id)game.talkToNpc(id)},notice:text=>ui?.toast(text),changed:()=>ui?.refresh(),duelEnded:won=>{ui?.recordCampaignResult(won);ui?.toast(game.duelTrack==='expedition'?(won?'Pertempuran ekspedisi berhasil.':'Pertempuran gagal; integrity berkurang.'):(won?`Duel dimenangkan · hadiah $${game.duelReward} dan EXP ditambahkan.`:'Duel selesai · evaluasi deck dan coba lagi.'));ui?.refresh()}})
  let multiplayer:MultiplayerClient|null=null,multiplayerConfigError=''
  try{multiplayer=MultiplayerClient.fromEnvironment()}catch(error){multiplayerConfigError=error instanceof Error?error.message:String(error);console.error('Multiplayer configuration error:',error)}
  ui=new Ui({game,market,input,audio,onStart:()=>{audio.unlock();game.start()},onSettings:()=>{},multiplayer,multiplayerConfigError})
  const saveSettings=()=>{game.applySettings()};void saveSettings
  window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&game.mode==='playing')ui?.open('shop');if(e.code==='KeyV'&&game.mode==='playing'&&!ui?.isPanelOpen)game.toggleCameraMode()})
  canvas.addEventListener('click',()=>{if(game.mode==='playing'&&!ui?.isPanelOpen)input.lockPointer()})
  let deckForgeDrag:{role:'collection'|'deck';id:string;index?:number}|null=null
  let deckForgePressAt=0,deckForgePressX=0,deckForgePressY=0,deckForgeMoved=false
  const deckForgePick=(event:PointerEvent)=>{
    const rect=canvas.getBoundingClientRect()
    if(!rect.width||!rect.height)return null
    return game.world.pickDeckForge(((event.clientX-rect.left)/rect.width)*2-1,-(((event.clientY-rect.top)/rect.height)*2-1))
  }
  canvas.addEventListener('pointerdown',event=>{deckForgeDrag=deckForgePick(event);if(deckForgeDrag){deckForgePressAt=performance.now();deckForgePressX=event.clientX;deckForgePressY=event.clientY;deckForgeMoved=false;event.preventDefault()}})
  canvas.addEventListener('pointermove',event=>{if(deckForgeDrag&&Math.hypot(event.clientX-deckForgePressX,event.clientY-deckForgePressY)>12)deckForgeMoved=true})
  window.addEventListener('pointerup',event=>{
    if(!deckForgeDrag)return
    const target=deckForgePick(event)
    const longPress=!deckForgeMoved&&performance.now()-deckForgePressAt>=520
    if(longPress){const showing=game.world.toggleDeckForgeInspect(deckForgeDrag);ui?.toast(showing?'Tampilan belakang kartu dibuka.':'Tampilan depan kartu dipulihkan.')}
    else ui?.deckForgePointer(deckForgeDrag,target)
    deckForgeDrag=null;deckForgePressAt=0
  })
  const touchControls=new TouchControls(root,input,()=>game.mode==='playing'&&!ui!.isPanelOpen,()=>{})
  const loop=new GameLoop({beforeFrame:dt=>input.update(dt),step:dt=>game.step(dt),render:(_alpha,dt)=>{if(document.hidden)return;game.render(_alpha,dt);ui?.frame(dt)}})
  const onVisibilityChange=()=>{loop.paused=document.hidden;loop.resetAccumulator();if(document.hidden){input.reset();audio.stopMusic()} else if(game.mode==='playing'||game.mode==='duel')audio.startMusic(game.mode==='duel'?'duel':'shop')}
  document.addEventListener('visibilitychange',onVisibilityChange)
  loop.start();window.setTimeout(()=>{root.dataset.ready='true'},60)
  const debug={game,ui,input,market,audio};(window as unknown as {__game:unknown}).__game=debug
  window.addEventListener('pagehide',()=>{market.commit(()=>{});game.setMultiplayerCompetitors(null);loop.stop();document.removeEventListener('visibilitychange',onVisibilityChange);game.dispose();touchControls.dispose();renderer.dispose();input.dispose();audio.dispose()},{once:true})
  void MARKET_SAVE_KEY
}
boot().catch(err=>{console.error(err);const root=document.getElementById('ui');if(root)root.innerHTML=`<div class="fatal"><div><b>Game gagal dimuat</b><p>${String((err as Error)?.message??err).replace(/[<>&]/g,'')}</p><small>Segarkan halaman setelah memeriksa koneksi WebGL browser.</small></div></div>`})
