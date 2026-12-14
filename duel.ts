import { CARD_BY_ID } from './cards'
import type { CardDef, EffectKey } from './cards'

export type DuelSideId='player'|'opponent'
export type Difficulty='Easy'|'Normal'|'Hard'|'Expert'|'Champion'
export type UnitOnField={uid:string;cardId:string;hp:number;atk:number;shield:number;attacked:boolean;locked:boolean}
export type DuelSide={id:DuelSideId;name:string;hp:number;energy:number;maxEnergy:number;deck:string[];hand:string[];field:UnitOnField[];graveyard:string[];banished:string[];trap:string|null;}
export type DuelState={player:DuelSide;opponent:DuelSide;turnSide:DuelSideId;turn:number;phase:'draw'|'preparation'|'main'|'battle'|'end';difficulty:Difficulty;log:string[];winner:DuelSideId|null;reason:string;serial:number}
const other=(id:DuelSideId):DuelSideId=>id==='player'?'opponent':'player'
const side=(d:DuelState,id:DuelSideId)=>id==='player'?d.player:d.opponent
const shuffle=(a:string[],random:()=>number)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const uid=(d:DuelState)=>`u${++d.serial}`
const push=(d:DuelState,line:string)=>{d.log.unshift(line);d.log=d.log.slice(0,16)}
function grave(s:DuelSide,id:string):void{s.graveyard.push(id)}
export function createDuel(playerDeck:string[],opponentDeck:string[],opponentName='Cipher-09',difficulty:Difficulty='Normal',random:()=>number=Math.random):DuelState {
  const legal=(cards:string[])=>cards.filter(id=>!!CARD_BY_ID[id]);const p=shuffle(legal(playerDeck),random);const o=shuffle(legal(opponentDeck),random)
  const duel:DuelState={player:{id:'player',name:'Kamu',hp:30,energy:0,maxEnergy:0,deck:p,hand:[],field:[],graveyard:[],banished:[],trap:null},opponent:{id:'opponent',name:opponentName,hp:30,energy:0,maxEnergy:0,deck:o,hand:[],field:[],graveyard:[],banished:[],trap:null},turnSide:'player',turn:0,phase:'draw',difficulty,log:[],winner:null,reason:'',serial:0}
  for(let i=0;i<4;i++){drawRaw(duel,duel.player);drawRaw(duel,duel.opponent)}
  startTurn(duel,'player');push(duel,'Duel dimulai. Giliran pertama milikmu.');return duel
}
function drawRaw(d:DuelState,s:DuelSide):string|null {const id=s.deck.pop();if(!id)return null;s.hand.push(id);return id}
export function startTurn(d:DuelState,id:DuelSideId):void {if(d.winner)return;d.turnSide=id;d.turn+=id==='player'?1:0;d.phase='draw';const s=side(d,id);s.maxEnergy=Math.min(10,Math.max(1,s.maxEnergy+1));s.energy=s.maxEnergy;for(const u of s.field){u.attacked=false;u.locked=false}const card=drawRaw(d,s);push(d,`${s.name} memasuki Draw Phase${card?' dan mengambil kartu.':' (deck kosong).'} Energi ${s.energy}/${s.maxEnergy}.`);d.phase='preparation';}
export function drawCard(d:DuelState,id:DuelSideId=d.turnSide):boolean {const s=side(d,id);const card=drawRaw(d,s);if(card)push(d,`${s.name} mengambil 1 kartu.`);return !!card}
export function setTrap(d:DuelState,index:number,id:DuelSideId=d.turnSide):boolean {const s=side(d,id);if(d.winner||d.turnSide!==id||!['preparation','main'].includes(d.phase)||s.trap)return false;const cardId=s.hand[index];const c=CARD_BY_ID[cardId];if(!c||c.type!=='TRAP'||s.energy<c.cost)return false;s.energy-=c.cost;s.hand.splice(index,1);s.trap=cardId;push(d,`${s.name} memasang Trap tersembunyi.`);d.phase='main';return true}
export function playCard(d:DuelState,index:number,id:DuelSideId=d.turnSide):boolean {
  if(d.winner||d.turnSide!==id||!['preparation','main'].includes(d.phase))return false;const s=side(d,id);const cardId=s.hand[index];const c=CARD_BY_ID[cardId];if(!c||c.type==='TRAP'||s.energy<c.cost||(c.type==='UNIT'&&s.field.length>=3))return false
  s.energy-=c.cost;s.hand.splice(index,1);d.phase='main'
  if(c.type==='UNIT'){const u:UnitOnField={uid:uid(d),cardId:c.id,hp:c.def,atk:c.atk,shield:c.id==='firewall-soldier'?1:0,attacked:false,locked:false};s.field.push(u);push(d,`${s.name} memanggil ${c.name}.`);resolveEffect(d,id,c,u)}else{push(d,`${s.name} mengaktifkan ${c.name}.`);resolveEffect(d,id,c);grave(s,c.id)}
  checkWinner(d);return true
}
function resolveEffect(d:DuelState,id:DuelSideId,c:CardDef,unit?:UnitOnField):void {const own=side(d,id),foe=side(d,other(id));switch(c.effect){case'damage':foe.hp-=c.id==='ghost-hacker'?2:c.id==='system-override'?4:c.id==='system-trap'?3:3;break;case'heal':own.hp=Math.min(30,own.hp+(c.id==='quantum-operator'?3:5));break;case'draw':drawCard(d,id);break;case'shield':{const u=unit??own.field[0];if(u)u.shield+=3;break}case'buff':if(own.field[0])own.field[0].atk+=2;break;case'recover':{let ix=-1;for(let j=own.graveyard.length-1;j>=0;j--){if(CARD_BY_ID[own.graveyard[j]]?.type==='UNIT'){ix=j;break}}if(ix>=0){const [cid]=own.graveyard.splice(ix,1);own.hand.push(cid);push(d,`${own.name} memulihkan ${CARD_BY_ID[cid].name} dari Graveyard.`)}break}case'lock':break;case'counter':break;default:break}if(unit&&c.effect==='shield'&&c.id==='firewall-soldier')unit.shield+=1}
function hitUnit(target:UnitOnField,damage:number):number {const absorbed=Math.min(target.shield,damage);target.shield-=absorbed;const d=damage-absorbed;target.hp-=d;return d}
function triggerTrap(d:DuelState,attackerSide:DuelSide,target:UnitOnField|null):boolean {
  const defender=side(d,other(attackerSide.id));if(!defender.trap)return false;const id=defender.trap;defender.trap=null;const c=CARD_BY_ID[id];push(d,`${defender.name} mengungkap ${c.name}!`)
  if(id==='intrusion-alert'){if(target)hitUnit(target,2)}else if(id==='data-lock'){if(target)target.locked=true}else if(id==='counter-protocol'){if(target){if(target.atk<=4)target.hp=0;else hitUnit(target,3)}}else if(id==='system-trap'){attackerSide.hp-=3}else if(id==='trace-detection'){if(target)hitUnit(target,2);drawCard(d,defender.id)}
  grave(defender,id);return true
}
export function attack(d:DuelState,uidAttacker:string,targetUid?:string,id:DuelSideId=d.turnSide):boolean {
  if(d.winner||d.turnSide!==id||d.phase!=='battle')return false;const own=side(d,id),foe=side(d,other(id));const attacker=own.field.find(u=>u.uid===uidAttacker);if(!attacker||attacker.attacked||attacker.locked)return false
  const target=targetUid?foe.field.find(u=>u.uid===targetUid):null;if(targetUid&&!target)return false;attacker.attacked=true
  if(triggerTrap(d,own,target??null)){push(d,`${CARD_BY_ID[attacker.cardId].name} kehilangan serangannya.`)}else if(target){const outgoing=hitUnit(target,attacker.atk);const incoming=hitUnit(attacker,CARD_BY_ID[target.cardId].atk);push(d,`${CARD_BY_ID[attacker.cardId].name} bertukar damage ${outgoing}/${incoming}.`);if(target.hp<=0){foe.field=foe.field.filter(u=>u!==target);grave(foe,target.cardId);push(d,`${CARD_BY_ID[target.cardId].name} masuk Graveyard.`)}if(attacker.hp<=0){own.field=own.field.filter(u=>u!==attacker);grave(own,attacker.cardId);push(d,`${CARD_BY_ID[attacker.cardId].name} milikmu hancur.`)}}else{foe.hp-=attacker.atk;push(d,`${CARD_BY_ID[attacker.cardId].name} menyerang langsung: ${attacker.atk} damage.`)}
  checkWinner(d);return true
}
export function beginBattle(d:DuelState,id:DuelSideId=d.turnSide):boolean {if(d.winner||d.turnSide!==id||!['preparation','main'].includes(d.phase))return false;d.phase='battle';push(d,`${side(d,id).name} memasuki Battle Phase.`);return true}
export function endTurn(d:DuelState,id:DuelSideId=d.turnSide):boolean {if(d.winner||d.turnSide!==id||d.phase==='draw')return false;d.phase='end';push(d,`${side(d,id).name} mengakhiri giliran.`);checkWinner(d);if(!d.winner)startTurn(d,other(id));return true}
function checkWinner(d:DuelState):void {if(d.winner)return;const p=d.player.hp<=0, o=d.opponent.hp<=0;if(p||o){d.winner=p?'opponent':'player';d.reason='HP mencapai 0';push(d,`${side(d,d.winner).name} memenangkan duel.`);return}for(const s of [d.player,d.opponent])if(!s.deck.length&&!s.hand.length&&!s.field.length){d.winner=other(s.id);d.reason='Tidak ada kartu tersisa';push(d,`${side(d,d.winner).name} menang: lawan kehabisan sumber.`);break}}
function playable(s:DuelSide):number[] {return s.hand.map((id,i)=>({c:CARD_BY_ID[id],i})).filter(x=>x.c&&x.c.cost<=s.energy&&(x.c.type!=='UNIT'||s.field.length<3)).map(x=>x.i)}
function cardScore(id:string,d:DuelState,sideId:DuelSideId,difficulty:Difficulty,archetype='Balanced'):number {const c=CARD_BY_ID[id],own=side(d,sideId),foe=side(d,other(sideId));let score=c.cost*0.2+c.atk*0.6+c.def*0.45;if(c.effect==='damage')score+=foe.hp<=4?20:5;if(c.effect==='heal')score+=own.hp<18?10:0;if(c.effect==='draw')score+=own.hand.length<3?4:0;if(c.type==='UNIT'&&foe.field.length===0)score+=3;if(c.type==='TRAP'&&foe.field.length>0)score+=5;if(archetype==='Aggro')score+=c.atk*0.65+(c.effect==='damage'?4:0);if(archetype==='Control')score+=(c.type==='TRAP'?4:0)+(['lock','counter','shield'].includes(c.effect)?5:0);if(archetype==='Combo')score+=(['draw','buff','recover'].includes(c.effect)?6:0);if(archetype==='Defense')score+=c.def*0.5+(['heal','shield'].includes(c.effect)?4:0);if(difficulty==='Easy')score*=0.55;if(difficulty==='Expert')score+=c.effect==='none'?0:2;if(difficulty==='Champion')score+=c.effect==='none'?1:5;return score}
export function aiTakeTurn(d:DuelState,id:DuelSideId='opponent',archetype='Balanced',onAttack?:(attackerUid:string,targetUid?:string)=>void):void {
  if(d.winner||d.turnSide!==id)return;const s=side(d,id),foe=side(d,other(id));d.phase='preparation'
  if(!s.trap){const traps=playable(s).filter(i=>CARD_BY_ID[s.hand[i]].type==='TRAP');if(traps.length&&((d.difficulty!=='Easy'&&foe.field.length>0)||(d.difficulty==='Expert'||d.difficulty==='Champion')||archetype==='Control'))setTrap(d,traps[0],id)}
  d.phase='main';let limit=d.difficulty==='Easy'?1:d.difficulty==='Champion'?4:3
  while(limit-->0){const choices=playable(s).filter(i=>CARD_BY_ID[s.hand[i]].type!=='TRAP');if(!choices.length)break;choices.sort((a,b)=>cardScore(s.hand[b],d,id,d.difficulty,archetype)-cardScore(s.hand[a],d,id,d.difficulty,archetype));playCard(d,choices[0],id);if(d.winner)return}
  beginBattle(d,id)
  for(const unit of [...s.field]){if(d.winner)break;if(unit.attacked||unit.locked)continue;const target=[...foe.field].sort((a,b)=>(a.hp-a.shield)-(b.hp-b.shield)||CARD_BY_ID[b.cardId].atk-CARD_BY_ID[a.cardId].atk)[0];if(target&&archetype==='Aggro'&&target.hp>unit.atk&&unit.atk<CARD_BY_ID[target.cardId].atk){if(attack(d,unit.uid,undefined,id))onAttack?.(unit.uid)}else if(attack(d,unit.uid,target?.uid,id))onAttack?.(unit.uid,target?.uid)}
  if(!d.winner)endTurn(d,id)
}
export function simulateNpcDuel(leftDeck:string[],rightDeck:string[],difficulty:Difficulty='Normal',seed=1,leftArchetype='Balanced',rightArchetype='Balanced'):{winner:DuelSideId;turns:number;log:string[]}{let n=seed>>>0;const random=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};const d=createDuel(leftDeck,rightDeck,'Rival Arena',difficulty,random);d.player.name='NPC Alpha';d.opponent.name='NPC Beta';let guard=0;while(!d.winner&&guard++<60){aiTakeTurn(d,d.turnSide,d.turnSide==='player'?leftArchetype:rightArchetype)}if(!d.winner){d.winner=d.player.hp>=d.opponent.hp?'player':'opponent';d.reason='Batas ronde arena'}return{winner:d.winner,turns:d.turn,log:d.log.slice(0,8)}}
export function legalActions(d:DuelState):{playable:number[];canBattle:boolean;canEnd:boolean} {const s=side(d,d.turnSide);return{playable:playable(s),canBattle:['preparation','main'].includes(d.phase)&&d.turnSide==='player',canEnd:['preparation','main','battle'].includes(d.phase)&&d.turnSide==='player'&&!!s.field.length||['preparation','main','battle'].includes(d.phase)&&d.turnSide==='player'}}
export function cardOf(id:string):CardDef {return CARD_BY_ID[id]}
