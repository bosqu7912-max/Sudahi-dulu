import * as THREE from 'three'
import type { Furniture, MarketState, ShopTheme } from './market'
import { PACK_BY_ID, CARDS, RARITY_COLORS } from './cards'
import type { DuelState } from './duel'
import { Effects } from './fx'

const mats = new Map<string, THREE.MeshStandardMaterial>()
function mat(color:string, roughness=.78, metalness=.04, emissive=''):THREE.MeshStandardMaterial {
  const key=`${color}|${roughness}|${metalness}|${emissive}`;let m=mats.get(key);if(!m){m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:emissive||color,emissiveIntensity:emissive?.startsWith('#')?.22:0});mats.set(key,m)}return m
}
const geo={box:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(1,20,16),cylinder:new THREE.CylinderGeometry(.5,.5,1,16),capsule:new THREE.CapsuleGeometry(1,1,5,12),packet:new THREE.BoxGeometry(.36,.52,.12)}
function box(parent:THREE.Object3D,name:string,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,opts:{emissive?:string;roughness?:number;metalness?:number;interact?:{kind:string;id?:string}}={}) {
  const m=new THREE.Mesh(geo.box,mat(color,opts.roughness,opts.metalness,opts.emissive));m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;if(opts.interact)m.userData.interact=opts.interact;parent.add(m);return m
}
export type CustomerVisual={id:string;x:number;z:number;look:number;type:string;phase:number;patience?:number;state?:'enter'|'browse'|'queue'|'leave'|'pc'}
type RenderedFurniture={root:THREE.Group;signature:string}
export class StoreWorld {
  readonly scene=new THREE.Scene()
  readonly camera=new THREE.PerspectiveCamera(68,window.innerWidth/window.innerHeight,.05,110)
  readonly duelScene=new THREE.Scene()
  readonly duelCamera=new THREE.PerspectiveCamera(48,window.innerWidth/window.innerHeight,.08,80)
  floor:THREE.Mesh
  readonly floorPlane:THREE.Plane
  private furniture=new Map<string,RenderedFurniture>()
  private boothObjects=new Map<string,THREE.Group>()
  private customers=new Map<string,THREE.Group>()
  private guests=new Map<string,THREE.Group>()
  private cityResidents:THREE.Group[]=[]
  private cityVehicles:THREE.Group[]=[]
  private playerAvatar:THREE.Group|null=null
  private interiorGroup=new THREE.Group()
  private championshipTrophyDisplays:THREE.Group[]=[]
  private championshipArenaLights:THREE.PointLight[]=[]
  private championshipArenaRing:THREE.Mesh|null=null
  private cityTraffic:{root:THREE.Group;speed:number;offset:number;lane:number}[]=[]
  private cityDrones:THREE.Group[]=[]
  private ambientHolograms:{root:THREE.Group;ring:THREE.Mesh;core:THREE.Mesh;phase:number}[]=[]
  private weatherLines:THREE.LineSegments|null=null
  private weatherPositions:Float32Array|null=null
  private ghost:THREE.Group|null=null
  private cardDisplay:THREE.Group|null=null
  private collectionCabinet:THREE.Group|null=null
  private deckForgeStation:THREE.Group|null=null
  private cabinetCards:THREE.Group[]=[]
  private packRevealGroup:THREE.Group|null=null
  private revealObjects:THREE.Group[]=[]
  private revealElapsed=0
  private revealBurst:THREE.Points|null=null
  private revealBurstVelocities:THREE.Vector3[]=[]
  private duelActors:THREE.Group[]=[]
  private duelCards:THREE.Group[]=[]
  private duelUnits:THREE.Group[]=[]
  private duelSignature=''
  private duelAttackAnimation:{attacker:string;target?:string;elapsed:number;duration:number;from:THREE.Vector3;to:THREE.Vector3;side:number;actorFrom:THREE.Vector3;actorIndex:number}|null=null
  private duelCameraShot:{from:THREE.Vector3;to:THREE.Vector3;lookFrom:THREE.Vector3;lookTo:THREE.Vector3;elapsed:number;duration:number}|null=null
  private duelImpact:THREE.Group|null=null
  private duelEffectElapsed=0
  private holographicMaterials:THREE.ShaderMaterial[]=[]
  private readonly duelParticles=new Effects()
  private duelCameraShake=0
  private duelCameraHome=new THREE.Vector3(0,7.8,11.8)
  private deckForgeBoard:THREE.Group|null=null
  private deckForgeCards:THREE.Group[]=[];private deckForgeFocusKey:string|null=null;private deckForgeInspectKey:string|null=null
  private deckForgeRaycaster=new THREE.Raycaster()
  private cameraRaycaster=new THREE.Raycaster()
  private interactables:THREE.Object3D[]=[]
  private clock=0
  private cityAmbient:THREE.HemisphereLight
  private citySun:THREE.DirectionalLight
  constructor(){
    this.scene.background=new THREE.Color('#080b1c');this.scene.fog=new THREE.Fog('#080b1c',18,38)
    this.cityAmbient=new THREE.HemisphereLight('#b8dfff','#17102d',1.55);this.scene.add(this.cityAmbient)
    const cyberBlue=new THREE.PointLight('#278dff',34,18,2);cyberBlue.position.set(-6,3.2,-2);this.scene.add(cyberBlue)
    const cyberViolet=new THREE.PointLight('#9b4dff',28,16,2);cyberViolet.position.set(6,3.0,-3);this.scene.add(cyberViolet)
    const key=new THREE.DirectionalLight('#e1ffff',2);this.citySun=key;key.position.set(-5,9,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;key.shadow.bias=-.0003;key.shadow.normalBias=.025;this.scene.add(key)
    this.addRoom();this.addModernArchitecture();this.floor=this.scene.getObjectByName('shop-floor') as THREE.Mesh;this.floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0)
    this.addCityDistrict();this.addCityTraffic();this.addCityWeather();this.addInteriorRoom()
    this.playerAvatar=this.makePerson('operator','player-avatar');this.playerAvatar.visible=false;this.playerAvatar.userData.motionState='idle';this.scene.add(this.playerAvatar)
    this.buildDuelStage()
    this.duelScene.add(this.duelParticles.mesh)
    this.camera.position.set(0,1.62,5.25);this.camera.rotation.order='YXZ'
    this.scene.add(this.camera)
    this.addShopFixtures()
    this.addAmbientWorldDetails()
    this.addDeckForgeStation()
    this.addPhysicalCardDisplay()
    this.addCollectionCabinet()
    this.addDeckForgeBoard()
  }
  private addRoom(){
    this.floor=box(this.scene,'shop-floor','#252a33',0,-.11,0,14,.22,14,{roughness:.48,metalness:.16});this.floor.receiveShadow=true
    // Quiet two-tone tile grid, kept as simple shared geometry.
    const grout=mat('#333945',.62,.12);for(let x=-6;x<=6;x+=2)for(let z=-6;z<=6;z+=2){const tile=new THREE.Mesh(geo.box,grout);tile.position.set(x,-.225,z);tile.scale.set(1.94,.025,1.94);this.scene.add(tile)}
    box(this.scene,'back wall','#1b2029',0,2.25,-7,14,4.5,.25);box(this.scene,'left wall','#171c25',-7,2.25,0,.25,4.5,14);box(this.scene,'right wall','#171c25',7,2.25,0,.25,4.5,14)
    box(this.scene,'front left pillar','#1c232d',-6.45,2.2,7,1.1,4.4,.25);box(this.scene,'front right pillar','#1c232d',6.45,2.2,7,1.1,4.4,.25);box(this.scene,'front lintel','#202733',0,4.35,7,11.8,.35,.25)
    box(this.scene,'ceiling','#141a23',0,4.55,0,14,.18,14)
    for(const x of [-4.6,0,4.6]){const panel=box(this.scene,'ceiling light','#9be5e4',x,4.42,-1,2.2,.035,.28,{emissive:'#56c8c1'});panel.material.emissiveIntensity=.65;const l=new THREE.PointLight(x===0?'#58eaff':'#4a8dff',13,10,2);l.position.set(x,3.95,-1);this.scene.add(l)}
    const strip=box(this.scene,'back neon','#5b8dff',0,3.7,-6.82,4.7,.08,.08,{emissive:'#3975ff'});strip.material.emissiveIntensity=.7
    const sideGlow=box(this.scene,'front threshold','#a66bff',0,.03,6.82,3.6,.04,.2,{emissive:'#8247ff'});sideGlow.material.emissiveIntensity=.4
    for(const x of [-6.5,6.5])for(const z of [-6,6]){const pillar=box(this.scene,'corner trim','#424c59',x,2.3,z,.08,4.4,.08,{metalness:.4});pillar.castShadow=false}
    const display=box(this.scene,'brand panel','#202933',0,3.1,-6.79,5.4,.85,.18,{interact:{kind:'computer'}})
    this.addTextPanel(display,'NEXUS  /  CARD EXCHANGE','#a9fff2')
    const door=new THREE.Group();door.position.set(0,1.7,7.05);this.scene.add(door);box(door,'door frame','#2b3541',0,0,0,2.1,3.4,.16,{metalness:.5});box(door,'left sliding door','#4ba9a7',-.88,0,.1,.28,3.12,.055,{emissive:'#174a51',metalness:.42});box(door,'right sliding door','#4ba9a7',.88,0,.1,.28,3.12,.055,{emissive:'#174a51',metalness:.42})
  }
  /** A contiguous neon commercial street outside the shop. The player can walk out through the front entrance. */
  private addCityDistrict(){
    const asphalt=mat('#111b2a',.94,.12),sidewalk=mat('#293746',.82,.18),glass=new THREE.MeshPhysicalMaterial({color:'#38cfe0',roughness:.18,metalness:.35,transparent:true,opacity:.42,emissive:'#073a52',emissiveIntensity:.35})
    const road=new THREE.Mesh(new THREE.BoxGeometry(18,.16,34),asphalt);road.position.set(0,-.18,24);road.receiveShadow=true;this.scene.add(road)
    for(const side of [-1,1]){const branch=new THREE.Mesh(new THREE.BoxGeometry(8,.16,34),asphalt);branch.position.set(side*17.5,-.18,24);branch.receiveShadow=true;this.scene.add(branch);const edge=new THREE.Mesh(new THREE.BoxGeometry(.8,.22,35),sidewalk);edge.position.set(side*22,-.09,24);this.scene.add(edge);for(let z=10;z<42;z+=5){box(this.scene,'side district lane marker',side<0?'#32bfe0':'#b26bff',side*17.5,-.08,z,.1,.025,1.6,{emissive:side<0?'#145b7a':'#582c7a'})}for(let z=12;z<40;z+=8){const tower=box(this.scene,'side district tower','#18263a',side*26,5.1,z,5.5,10.2,5.8,{metalness:.42,roughness:.48});tower.material.emissive.set(side<0?'#092b44':'#28143f');tower.material.emissiveIntensity=.2;box(this.scene,'side district vertical sign',side<0?'#2bd7ed':'#bc72ff',side*23.18,3.3,z-1.3,.08,.48,2.1,{emissive:side<0?'#147b9b':'#743bb2'})}}
    for(const x of [-9.5,9.5]){const walk=new THREE.Mesh(new THREE.BoxGeometry(2.8,.22,36),sidewalk);walk.position.set(x,-.09,24);walk.receiveShadow=true;this.scene.add(walk);for(let z=9;z<42;z+=3){box(this.scene,'sidewalk neon inset',x<0?'#287e9b':'#7442a2',x,-.005,z,.055,.025,1.1,{emissive:x<0?'#164d70':'#45226f'})}}
    for(let z=10;z<42;z+=4){const dash=box(this.scene,'road lane dash','#78909f',0,-.08,z, .12,.025,1.5,{emissive:'#31566b'});dash.material.emissiveIntensity=.16}
    // Dense high-rise silhouettes and storefront façades frame the central pedestrian boulevard.
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*(12.1+i*.35),z=12+i*8.2,h=7.5+(i%2)*3.5,w=5.2
      const tower=box(this.scene,'city megabuilding','#172438',x,h/2,z,w,h,5.8,{metalness:.42,roughness:.48});tower.material.emissive.set(side<0?'#071d38':'#1b0b35');tower.material.emissiveIntensity=.2
      box(this.scene,'tower glass facade',side<0?'#164d68':'#48275f',x-side*2.63,h/2,z,.055,h*.82,5.2,{emissive:side<0?'#0b4564':'#47226c',metalness:.62,roughness:.2})
      for(let y=1.8;y<h-1;y+=1.45)for(let zz=-2.1;zz<=2.1;zz+=1.4){const pane=new THREE.Mesh(new THREE.BoxGeometry(.035,.82,.72),glass);pane.position.set(x-side*2.69,y,z+zz);this.scene.add(pane)}
      const sign=box(this.scene,'tower neon signage',side<0?'#36d9e9':'#b46cff',x-side*2.82,2.8,z-1.45, .08,.42,2.3,{emissive:side<0?'#147fba':'#753bb4'});sign.material.emissiveIntensity=.85
    }
    // Street lamps and floating wayfinding beacons make the outdoor space readable at mobile scale.
    for(const x of [-7.7,7.7])for(let z=11;z<42;z+=8){const pole=box(this.scene,'city lamp pole','#536777',x,2.25,z,.11,4.5,.11,{metalness:.7});box(this.scene,'city lamp head','#68eaff',x,4.48,z,.58,.12,.3,{emissive:'#28a9df'});const light=new THREE.PointLight(x<0?'#2cceff':'#a45bff',8,9,2);light.position.set(x,4.2,z);this.scene.add(light);void pole}
    const landmark=(kind:string,title:string,x:number,z:number,color:string)=>{const root=new THREE.Group();root.position.set(x,0,z);root.userData.interact={kind};this.scene.add(root);this.interactables.push(root);box(root,'district kiosk base','#1a2939',0,.68,0,1.35,1.36,.82,{metalness:.6,interact:{kind}});box(root,'district kiosk screen',color,0,1.55,-.16,1.05,.72,.08,{emissive:color,interact:{kind}});box(root,'district kiosk status','#a4fff5',0,1.57,-.105,.78,.035,.018,{emissive:'#4ce6d8'});const halo=new THREE.Mesh(new THREE.TorusGeometry(.92,.025,8,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.75}));halo.position.set(0,2.35,0);root.add(halo);const beacon=new THREE.PointLight(color,3.2,5,2);beacon.position.set(0,2.1,0);root.add(beacon);this.addTextPanel(box(root,'district sign plate','#172838',0,2.9,0,2.7,.48,.08,{metalness:.4}),title,color)}
    landmark('city-market','AUCTION CENTER',-5.7,14,'#42d9e8')
    landmark('city-guild','NETRUNNER GUILD',5.7,14,'#ad71ff')
    landmark('city-arcade','DUEL ARCADE',-5.7,25,'#ff75b8')
    landmark('city-hub','CYBERCORE HUB',5.7,25,'#63f0c4')
    landmark('city-expedition','EXPEDITION GATE',0,40,'#ffb65f')
    landmark('city-vault','DATA VAULT',-17.5,17,'#58dcf4')
    landmark('city-bazaar','NEON BAZAAR',17.5,17,'#b77cff')
    landmark('city-underground','UNDERGROUND ARENA',-17.5,32,'#ff77b7')
    landmark('city-skyline','SKYLINE CLUB',17.5,32,'#6ce9bd')
    landmark('city-pulse','CITY PULSE',17.5,24,'#ffcf70')
    landmark('city-black-market','BLACK MARKET',-17.5,24,'#ed6eff')
    landmark('city-lab','CARD RESEARCH LAB',0,35,'#70f3d3')
    landmark('city-hidden','HIDDEN SIGNAL ROOM',-17.5,40,'#e65cff')
    for(let i=0;i<6;i++){const resident=this.makePerson(i%2?'kolektor':'operator',`district-resident-${i}`),x=i%2?7.15:-7.15,z=11+i*5.1;resident.position.set(x,0,z);resident.scale.setScalar(.82);resident.userData.motionState='enter';resident.userData.cityRoute={x,z,amplitude:1.05,speed:.22+(i%3)*.055,phase:i*1.3};resident.userData.interact={kind:'city-npc',id:`district-resident-${i}`};const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.11,0),new THREE.MeshStandardMaterial({color:'#8df9ff',emissive:'#35d9ff',emissiveIntensity:1.8,metalness:.35,roughness:.2}));marker.position.set(0,1.98,0);resident.add(marker);resident.userData.questMarker=marker;this.scene.add(resident);this.cityResidents.push(resident);this.interactables.push(resident)}
    for(let i=0;i<3;i++){const vehicle=new THREE.Group();vehicle.position.set(i===1?3.1:-3.1,.48,11+i*10);const body=box(vehicle,'hover taxi chassis',i===1?'#392c58':'#1b4054',0,0,0,1.45,.38,2.25,{metalness:.72,roughness:.24});body.rotation.x=-.025;box(vehicle,'hover taxi canopy','#183746',0,.28,-.12,.92,.42,.98,{emissive:'#12445b',metalness:.55,roughness:.18});for(const side of [-1,1]){box(vehicle,'hover taxi headlight','#62eaff',side*.52,.02,-1.13,.2,.1,.08,{emissive:'#36caff'});box(vehicle,'hover taxi thruster','#bd75ff',side*.56,-.12,.96,.24,.08,.16,{emissive:'#884bce'})}const underglow=new THREE.PointLight(i===1?'#a15cff':'#32cfff',2.6,3.8,2);underglow.position.y=-.22;vehicle.add(underglow);this.scene.add(vehicle);this.cityVehicles.push(vehicle)}
    // District plaza rings, benches and a central holographic beacon.
    const plaza=new THREE.Mesh(new THREE.TorusGeometry(2.6,.035,8,72),new THREE.MeshBasicMaterial({color:'#4cdde8',transparent:true,opacity:.45}));plaza.rotation.x=Math.PI/2;plaza.position.set(0,.02,31);this.scene.add(plaza)
    const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.85,1),new THREE.MeshStandardMaterial({color:'#2a5475',emissive:'#268dff',emissiveIntensity:1.2,metalness:.55,roughness:.2}));beacon.position.set(0,2.1,31);this.scene.add(beacon);const glow=new THREE.PointLight('#3c9dff',10,12,2);glow.position.set(0,2.2,31);this.scene.add(glow)
    for(const x of [-3.2,3.2]){box(this.scene,'plaza bench','#384957',x,.38,31,1.9,.16,.52,{metalness:.4});box(this.scene,'plaza bench support','#202d3a',x,.18,31,.14,.4,.4)}
    this.scene.userData.cityBeacon=beacon
  }
  private addCityTraffic(){for(let i=0;i<6;i++){const root=new THREE.Group(),lane=i%2===0?-6.2:6.2,color=['#42d9e8','#b77cff','#ff77b7','#6ce9bd','#ffb65f','#56e8ff'][i];root.name='neon district hovercar';const body=box(root,'hovercar body','#17283a',0,.7,0,1.45,.52,2.4,{metalness:.7,roughness:.24,emissive:'#0b1c2b'});body.material.color.set('#17283a');box(root,'hovercar canopy','#42617a',0,1.05,-.15,.9,.28,1.1,{metalness:.35,roughness:.15,emissive:'#153a54'});for(const x of [-.55,.55]){box(root,'hovercar headlight',color,x,.65,-1.22,.18,.14,.08,{emissive:color});box(root,'hovercar tail light','#ff3e78',x,.65,1.22,.16,.12,.07,{emissive:'#9c164c'})}root.position.set(lane,0,8+(i*5.5));this.scene.add(root);this.cityTraffic.push({root,speed:1.1+(i%3)*.35,offset:i*5.5,lane})}for(let i=0;i<3;i++){const drone=new THREE.Group();drone.name='city security drone';const core=new THREE.Mesh(new THREE.OctahedronGeometry(.32,1),new THREE.MeshStandardMaterial({color:'#64eaff',emissive:'#1c7897',emissiveIntensity:1.2,metalness:.45,roughness:.25}));drone.add(core);const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.035,6,20),new THREE.MeshBasicMaterial({color:i===1?'#bd78ff':'#56e8ff'}));ring.rotation.x=Math.PI/2;drone.add(ring);drone.position.set(-5+i*5,4.2,15+i*9);this.scene.add(drone);this.cityDrones.push(drone)}}
  private addCityWeather(){const count=120,positions=new Float32Array(count*6);for(let i=0;i<count;i++){const n=i*6,x=-22+Math.random()*44,y=2+Math.random()*8,z=7+Math.random()*35;positions[n]=x;positions[n+1]=y;positions[n+2]=z;positions[n+3]=x+.02;positions[n+4]=y-.55;positions[n+5]=z}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));const material=new THREE.LineBasicMaterial({color:'#56e8ff',transparent:true,opacity:.42});this.weatherLines=new THREE.LineSegments(geometry,material);this.weatherLines.name='neon district weather';this.weatherLines.visible=false;this.weatherPositions=positions;this.scene.add(this.weatherLines)}
  private addInteriorRoom(){const g=this.interiorGroup;g.name='v40-interior-room';g.visible=false;const floor=box(g,'interior floor','#0d1b2a',0,-.12,57.5,12,.22,15,{metalness:.45,roughness:.55});floor.receiveShadow=true;box(g,'interior back wall','#15263a',0,2.5,65,12,5,.35);box(g,'interior left wall','#17283a',-6,2.5,57.5,.35,5,15);box(g,'interior right wall','#17283a',6,2.5,57.5,.35,5,15);box(g,'interior front wall left','#17283a',-4.45,2.5,50,.35,5,.35);box(g,'interior front wall right','#17283a',4.45,2.5,50,.35,5,.35);box(g,'interior ceiling','#101b2a',0,5.1,57.5,12,.25,15,{metalness:.3,roughness:.65});for(const x of [-4.8,4.8]){box(g,'interior neon rail','#56e8ff',x,4.86,57.5,.055,.04,13.8,{emissive:'#1b8094'});box(g,'interior side console','#1d3044',x*.72,.65,58.8,1.15,1.3,2.2,{metalness:.55,roughness:.3})}for(let i=0;i<3;i++){const pedestal=box(g,'interior holo pedestal','#263a53',-3.1+i*3.1,.38,59.3,1.25,.75,1.25,{metalness:.6,roughness:.22});const holo=new THREE.Mesh(new THREE.OctahedronGeometry(.52,1),new THREE.MeshStandardMaterial({color:'#59e8ff',emissive:'#247b9a',emissiveIntensity:1.2,metalness:.25,roughness:.18,transparent:true,opacity:.88}));holo.name='interior hologram';holo.position.set(-3.1+i*3.1,1.45,59.3);g.add(holo);pedestal.userData.holo=holo}const portal=new THREE.Group();portal.name='interior exit portal';portal.position.set(0,0,50.35);const frame=box(portal,'interior portal frame','#47dbe8',0,1.65,0,2.5,3.3,.18,{emissive:'#165f76',metalness:.45});const door=box(portal,'interior portal core','#14283a',0,1.55,-.04,1.75,2.65,.12,{emissive:'#173f5c'});(door.material as THREE.MeshStandardMaterial).transparent=true;(door.material as THREE.MeshStandardMaterial).opacity=.75;portal.userData.interact={kind:'exit-interior'};portal.userData.frame=frame;portal.userData.door=door;g.add(portal);this.interactables.push(portal);const terminal=new THREE.Group();terminal.name='interior terminal';terminal.position.set(0,0,62.5);const base=box(terminal,'interior terminal base','#22364c',0,.55,0,1.6,1.1,1.1,{metalness:.65,roughness:.25});const screen=box(terminal,'interior terminal screen','#4ce7ef',0,1.55,-.18,1.4,.8,.12,{emissive:'#167b94',metalness:.2});terminal.userData.interact={kind:'interior-terminal'};terminal.userData.screen=screen;g.add(terminal);this.interactables.push(terminal);
    const themeNames=['club','research','black-market','vault','auction','bazaar','arena','championship','expedition','black-site'];
    for(const theme of themeNames){const dressing=new THREE.Group();dressing.name=`interior-dressing-${theme}`;dressing.visible=false;dressing.userData.theme=theme;
      if(theme==='club'){box(dressing,'club stage','#45245f',0,.25,60.8,4.8,.5,2.1,{metalness:.5});for(let i=0;i<5;i++)box(dressing,'club light','#c37cff',-2+i,3.7,60.4,.12,.12,.9,{emissive:'#8b42c8'});}
      else if(theme==='research'){for(let i=0;i<4;i++){box(dressing,'research server','#173d43',-4.1+i*2.7,1.65,60.2,1.15,3.1,.8,{metalness:.65});for(let j=0;j<3;j++)box(dressing,'research status light','#64f1c4',-4.1+i*2.7,1.1+j*.55,59.76,.72,.07,.035,{emissive:'#2b9b7a'});}}
      else if(theme==='black-market'||theme==='bazaar'){for(let i=0;i<3;i++){const x=-3.8+i*3.8;box(dressing,'market stall','#34233d',x,1.05,60.2,2.2,1.9,1.35,{metalness:.35});box(dressing,'market canopy',theme==='bazaar'?'#7652a2':'#8e356f',x,2.25,60.2,2.55,.18,1.7,{emissive:theme==='bazaar'?'#4c287a':'#5b174d'});}}
      else if(theme==='vault'){for(const x of [-4.5,4.5]){box(dressing,'vault pillar','#6b5735',x,2.2,59.9,.8,4.2,.8,{metalness:.8});box(dressing,'vault gold trim','#ffd27a',x,4.35,59.9,1.05,.12,1.05,{emissive:'#8e6b2c'});}box(dressing,'vault central plinth','#5b492c',0,.7,60.2,2.2,1.2,2.2,{metalness:.85});}
      if(theme==='vault'){
        // A real trophy gallery: 24 individual earned-only displays across two illuminated rows.
        box(dressing,'vault trophy gallery header','#2a3442',0,4.15,64.45,8.8,.72,.22,{metalness:.72,roughness:.28});
        const headerGlow=box(dressing,'vault trophy gallery neon','#ffd27a',0,4.15,64.31,7.6,.055,.035,{emissive:'#a8792d'});headerGlow.material.emissiveIntensity=.8;
        for(let row=0;row<2;row++){
          const z=row===0?58.5:61.4;
          box(dressing,'vault trophy shelf','#493d2d',0,.28,z,10.2,.16,1.05,{metalness:.78,roughness:.25});
          for(let i=0;i<12;i++){
            const x=-4.95+i*.9,display=new THREE.Group();display.name='championship trophy display';display.position.set(x,.38,z);display.userData.floatSeed=i*.71+row*1.3;
            box(display,'trophy pedestal','#57472d',0,.25,0,.68,.5,.68,{metalness:.82,roughness:.22});
            box(display,'trophy pedestal trim','#d7ad5a',0,.48,0,.72,.055,.72,{metalness:.9,roughness:.2,emissive:'#79551d'});
            const metal=new THREE.MeshStandardMaterial({color:'#8adfff',metalness:.88,roughness:.16,emissive:'#174e78',emissiveIntensity:.4});
            const cup=new THREE.Mesh(new THREE.CylinderGeometry(.19,.14,.34,12,1,true),metal);cup.name='trophy cup';cup.position.y=.88;display.add(cup);
            const stem=new THREE.Mesh(new THREE.CylinderGeometry(.055,.09,.22,8),metal);stem.position.y=.61;display.add(stem);
            const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.105,0),new THREE.MeshStandardMaterial({color:'#b9f5ff',metalness:.5,roughness:.14,emissive:'#3c9eb5',emissiveIntensity:.8}));gem.name='trophy gem';gem.position.y=1.12;display.add(gem);
            for(const side of [-1,1]){const handle=new THREE.Mesh(new THREE.TorusGeometry(.14,.035,8,18,Math.PI),metal);handle.rotation.z=Math.PI/2;handle.position.set(side*.18,.9,0);display.add(handle)}
            const plaque=box(display,'trophy plaque','#253344',0,.09,.36,.55,.12,.025,{metalness:.7});plaque.userData.trophyLabel='';
            display.visible=false;dressing.add(display);this.championshipTrophyDisplays.push(display)
          }
        }
        for(const x of [-5.35,5.35]){box(dressing,'vault glass case frame','#b28a43',x,1.9,60,.12,3.3,5.4,{metalness:.82});const glass=new THREE.Mesh(new THREE.BoxGeometry(1.05,2.8,4.8),new THREE.MeshPhysicalMaterial({color:'#b6eaff',transparent:true,opacity:.075,roughness:.08,metalness:.12,depthWrite:false}));glass.position.set(x,1.9,60);dressing.add(glass)}
      }
      else if(theme==='auction'){box(dressing,'auction rostrum','#183b54',0,.6,60.4,3.8,1.2,1.8,{metalness:.7});for(let i=0;i<3;i++)box(dressing,'auction bid screen','#56e8ff',-3.5+i*3.5,2.45,60.4,1.5,1.15,.12,{emissive:'#1c718b'});}
      else if(theme==='arena'||theme==='championship'){
        const championship=theme==='championship',primary=championship?'#6ce9bd':'#ff77b7',secondary=championship?'#bd78ff':'#ffb65f';
        for(const x of [-3.8,3.8])for(const z of [57.8,62.1])box(dressing,'arena corner post',primary,x,1.25,z,.28,2.5,.28,{emissive:primary});
        for(const y of [.75,1.35,1.95])for(const z of [57.8,62.1])box(dressing,'arena energy rope',secondary,0,y,z,7.6,.055,.055,{emissive:'#8a3d80'});
        if(championship){
          // Championship-grade stadium dressing, built from low-poly shared primitives for mobile GPUs.
          for(const side of [-1,1]){
            for(let row=0;row<3;row++){
              const z=57.25+row*.78,x=side*(4.35-row*.18);
              box(dressing,'championship audience bench','#24364b',x,.34+row*.22,z,2.2,.22,.62,{metalness:.62,roughness:.34});
              for(let seat=0;seat<7;seat++){
                const sx=x-1.3+seat*.43,sy=.72+row*.22;
                const body=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.34,3,6),new THREE.MeshStandardMaterial({color:['#315a78','#65417d','#286b68','#8a5274'][seat%4],roughness:.8}));body.position.set(sx,sy,z-.12);dressing.add(body);
                const head=new THREE.Mesh(new THREE.SphereGeometry(.105,8,6),new THREE.MeshStandardMaterial({color:'#b8d5df',roughness:.8}));head.position.set(sx,sy+.27,z-.12);dressing.add(head)
              }
            }
          }
          for(const x of [-4.7,-2.35,0,2.35,4.7])box(dressing,'championship ceiling truss','#34465d',x,4.55,60.2,.08,.08,8.4,{metalness:.78});
          const screen=box(dressing,'championship holographic scoreboard','#142f4b',0,3.75,64.45,6.7,1.55,.16,{emissive:'#124d73',metalness:.45});this.addTextPanel(screen,'NEXUS WORLD CHAMPIONSHIP  /  FINAL','#8df5e2');
          box(dressing,'championship podium','#5c4c77',0,.55,60.2,2.8,1.1,2.8,{metalness:.8});
          for(const x of [-1.8,1.8])box(dressing,'championship podium step','#33455f',x,.28,60.2,1.1,.56,1.5,{metalness:.65});
          const ring=new THREE.Mesh(new THREE.TorusGeometry(2.35,.075,8,64),new THREE.MeshStandardMaterial({color:'#6ce9bd',emissive:'#2b9e88',emissiveIntensity:1.2,metalness:.55,roughness:.2}));ring.name='championship animated ring';ring.rotation.x=Math.PI/2;ring.position.set(0,.12,60.2);dressing.add(ring);this.championshipArenaRing=ring;
          const arch=new THREE.Group();arch.position.set(0,0,63.2);for(const x of [-2.8,2.8])box(arch,'championship entrance arch','#425b78',x,2.05,0,.22,4.1,.32,{metalness:.72});box(arch,'championship entrance arch top',secondary,0,4.05,0,5.8,.18,.32,{emissive:secondary});dressing.add(arch);
          for(let i=0;i<4;i++){const light=new THREE.PointLight(i%2?'#bd78ff':'#55e9ff',18,12,2);light.position.set(i<2?-4.2:4.2,4.25,58.5+(i%2)*3.4);dressing.add(light);this.championshipArenaLights.push(light)}
        }else box(dressing,'arena sparring podium','#5c4c77',0,.55,60.2,2.8,1.1,2.8,{metalness:.8});
      }
      else if(theme==='expedition'){const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,1),new THREE.MeshStandardMaterial({color:'#ffb65f',emissive:'#8c3f16',emissiveIntensity:1.5,metalness:.65,roughness:.2}));core.position.set(0,2.1,60.2);core.name='expedition reactor core';dressing.add(core);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.65,.07,8,48),new THREE.MeshStandardMaterial({color:'#e65cff',emissive:'#9d31b7',emissiveIntensity:1.2}));ring.position.set(0,2.1,60.2);ring.rotation.x=Math.PI/2;dressing.add(ring);}
      else if(theme==='black-site'){for(let x=-3.2;x<=3.21;x+=.8)box(dressing,'containment bar','#e65cff',x,1.8,60.4,.07,3.6,.07,{emissive:'#7a238d'});box(dressing,'containment ceiling','#35213e',0,3.7,60.4,6.8,.18,1.5,{metalness:.6});}
      g.add(dressing);
    }
    this.scene.add(g)}
  syncCityNpcLife(records:readonly {id:string;activity:string;mood:string}[]){for(const record of records){const index=Number(record.id.split('-').at(-1)),resident=this.cityResidents[index];if(!resident)continue;const route=resident.userData.cityRoute as {x:number;z:number;amplitude:number;speed:number;phase:number}|undefined;if(route){const speed:Record<string,number>={commuting:.28,working:.055,shopping:.13,socializing:.17,resting:.018,patrolling:.32};route.speed=speed[record.activity]??.12;route.amplitude=record.activity==='resting'?.08:record.activity==='working'?.22:record.activity==='patrolling'?1.35:.9}resident.userData.motionState=record.activity==='resting'||record.activity==='working'?'browse':record.activity==='shopping'?'pc':'enter';const marker=resident.userData.questMarker as THREE.Mesh|undefined;if(marker){const color=record.mood==='upbeat'?'#5ce6b2':record.mood==='tired'?'#ffc66d':record.mood==='wary'?'#ff657d':'#8df9ff';(marker.material as THREE.MeshStandardMaterial).color.set(color);(marker.material as THREE.MeshStandardMaterial).emissive.set(color)}}}
  syncChampionshipTrophies(trophies:readonly {id:string;name:string;description?:string;source?:string}[]){
    const ordered=[...trophies].slice(-this.championshipTrophyDisplays.length);
    this.championshipTrophyDisplays.forEach((display,i)=>{
      const trophy=ordered[i];display.visible=!!trophy;display.userData.trophyId=trophy?.id??null;display.userData.trophyName=trophy?.name??null;display.userData.trophyDescription=trophy?.description??null;display.userData.trophySource=trophy?.source??null;display.userData.interact=trophy?{kind:'championship-trophy',id:trophy.id}:undefined;if(!this.interactables.includes(display))this.interactables.push(display);
      const elite=!!trophy&&/world|champion|overlord|grand/i.test(`${trophy.id} ${trophy.name} ${trophy.source??''}`),gold=!!trophy&&/national|regional|city|district|season|champion|world/i.test(`${trophy.id} ${trophy.name} ${trophy.source??''}`);
      const color=elite?'#ffd36a':gold?'#e8c16b':'#8adfff',emissive=elite?'#a66c1c':gold?'#76511d':'#174e78';
      display.traverse((object:THREE.Object3D)=>{if(!(object instanceof THREE.Mesh))return;const material=object.material as THREE.MeshStandardMaterial;if(object.name==='trophy cup'||object.name==='trophy gem'||object.name==='trophy pedestal trim'){material.color.set(color);material.emissive.set(emissive);material.emissiveIntensity=elite?.72:.36}if(object.name==='trophy plaque')object.userData.trophyLabel=trophy?.name??''});
    });
  }
  setInteriorTheme(theme:string){const palettes:Record<string,{primary:string;secondary:string;dark:string}>={club:{primary:'#c37cff',secondary:'#4d9dff',dark:'#28183c'},research:{primary:'#64f1c4',secondary:'#56e8ff',dark:'#102d2c'},'black-market':{primary:'#f06bff',secondary:'#ffb45e',dark:'#30162f'},vault:{primary:'#ffd27a',secondary:'#fff0b5',dark:'#30271a'},auction:{primary:'#56e8ff',secondary:'#a36bff',dark:'#12283a'},bazaar:{primary:'#b77cff',secondary:'#56e8ff',dark:'#24183a'},arena:{primary:'#ff77b7',secondary:'#ffb65f',dark:'#35182e'},championship:{primary:'#6ce9bd',secondary:'#bd78ff',dark:'#102e2b'},expedition:{primary:'#ffb65f',secondary:'#e65cff',dark:'#302319'},'black-site':{primary:'#e65cff',secondary:'#ffcf70',dark:'#29132e'}};const p=palettes[theme]??palettes.club;this.interiorGroup.traverse((object:THREE.Object3D)=>{if(!(object instanceof THREE.Mesh))return;const material=object.material as THREE.MeshStandardMaterial;if(object.name.includes('neon rail')){material.color.set(p.primary);material.emissive.set(p.primary)}else if(object.name.includes('wall')||object.name.includes('ceiling')){material.color.set(p.dark)}else if(object.name.includes('holo pedestal')||object.name.includes('hologram')){material.color.set(p.secondary);material.emissive.set(p.primary)}else if(object.name.includes('portal frame')){material.color.set(p.primary);material.emissive.set(p.primary)}else if(object.name.includes('terminal screen')){material.color.set(p.secondary);material.emissive.set(p.secondary)}});this.interiorGroup.userData.theme=theme;this.interiorGroup.children.filter((o:THREE.Object3D)=>o.name.startsWith('interior-dressing-')).forEach((o:THREE.Object3D)=>{o.visible=o.userData.theme===theme});const terminal=this.interiorGroup.getObjectByName('interior terminal');if(terminal)terminal.userData.interact={kind:'interior-terminal',id:theme}}
  /** Modern architectural dressing: layered trims, acoustic ceiling panels, glass display bays and practical lighting. */
  private addModernArchitecture(){
    const glass=new THREE.MeshPhysicalMaterial({color:'#6bcac8',roughness:.12,metalness:.18,transparent:true,opacity:.16,transmission:.25,thickness:.08})
    // Continuous brushed-metal skirting and wall mullions give the room real architectural depth.
    for(const z of [-6.78,6.78])box(this.scene,'architectural wall skirting','#53616c',0,.16,z,13.5,.18,.12,{metalness:.72,roughness:.32})
    for(const x of [-6.78,6.78])box(this.scene,'architectural wall skirting','#53616c',x,.16,0,.12,.18,13.5,{metalness:.72,roughness:.32})
    for(let x=-5.8;x<=5.8;x+=1.45){
      box(this.scene,'wall acoustic panel','#252f3a',x,2.35,-6.84,1.18,3.55,.055,{roughness:.88})
      box(this.scene,'wall panel inset','#344451',x,2.35,-6.79,.94,3.25,.025,{roughness:.62,metalness:.18})
      box(this.scene,'wall panel accent','#3ed9cb',x-.49,2.35,-6.76,.025,2.75,.025,{emissive:'#187f78',metalness:.4})
    }
    // Ceiling coffers and luminous diffusers create a layered, premium retail ceiling.
    for(const z of [-4.8,-1.6,1.6,4.8]){
      box(this.scene,'ceiling cross beam','#303b48',0,4.39,z,13.3,.12,.16,{metalness:.55,roughness:.38})
      const panel=box(this.scene,'ceiling diffuser','#b9e9e6',0,4.32,z-.2,8.2,.025,.72,{emissive:'#5ba9a4',roughness:.25})
      panel.material.emissiveIntensity=.18
    }
    // Premium display windows on the side walls; these are visual surfaces, not UI overlays.
    for(const side of [-1,1])for(const z of [-4.3,-1.0,2.3,5.0]){
      const bay=new THREE.Group();bay.position.set(side*6.83,2.2,z);bay.rotation.y=side<0?Math.PI/2:-Math.PI/2;this.scene.add(bay)
      const frame=box(bay,'display bay frame','#71818d',0,0,0,1.75,2.25,.09,{metalness:.78,roughness:.28})
      const pane=new THREE.Mesh(new THREE.BoxGeometry(1.58,2.06,.035),glass);pane.position.z=.055;bay.add(pane)
      box(bay,'display bay shelf','#64727d',0,-.48,.16,1.5,.07,.36,{metalness:.62,roughness:.34})
      for(let i=0;i<3;i++){
        const pack=box(bay,'showcase card pack',['#286d72','#8050a4','#9b6335'][i],-.48+i*.48,-.08,.18,.28,.58,.08,{emissive:['#154a50','#45265f','#553416'][i],roughness:.42,metalness:.2})
        pack.rotation.z=(i-1)*-.08
        box(bay,'showcase pack seal','#d4eee9',-.48+i*.48,-.08,.23,.16,.025,.012,{emissive:'#70d8cf'})
      }
      box(bay,'display bay header','#354653',0,.96,.12,1.7,.12,.22,{metalness:.55})
      void frame
    }
    // Decorative plants soften the technology-heavy retail space.
    for(const x of [-5.85,5.85]){
      const pot=new THREE.Mesh(new THREE.CylinderGeometry(.24,.3,.38,18),mat('#303b43',.38,.48));pot.position.set(x,.19,5.7);pot.castShadow=true;this.scene.add(pot)
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.82,8),mat('#527d60',.8));stem.position.set(x,.76,5.7);this.scene.add(stem)
      for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),mat(i%2?'#3f936b':'#58a879',.72));leaf.scale.set(.55,1.8,.42);leaf.position.set(x+Math.cos(i*1.25)*.22,1.03+(i%2)*.12,5.7+Math.sin(i*1.25)*.2);leaf.rotation.z=Math.cos(i*1.25)*.48;leaf.castShadow=true;this.scene.add(leaf)}
    }
    // Small emissive wayfinding strips reinforce the cyber-retail identity.
    for(const x of [-6.6,6.6])for(const z of [-3.8,.2,4.2]){
      const marker=box(this.scene,'floor wayfinding marker','#43d9cc',x,.015,z,.045,.018,1.25,{emissive:'#168c83',metalness:.35})
      marker.material.emissiveIntensity=.32
    }
  }
  /** Wall-mounted holographic product beacons add depth without occupying walkable floor space. */
  private addAmbientWorldDetails(){
    for(let i=0;i<2;i++){
      const x=i===0?-3.35:3.35
      const group=new THREE.Group();group.name=`ambient-hologram-${i}`;group.position.set(x,2.35,-6.48)
      const frame=box(group,'ambient holo frame','#263b4b',0,0,0,1.42,1.72,.12,{metalness:.72,roughness:.28})
      box(group,'ambient holo inset','#10232f',0,0,.075,1.25,1.53,.035,{emissive:'#123e50',roughness:.24})
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.39,.025,8,40),new THREE.MeshBasicMaterial({color:i===0?'#56e8ff':'#bd78ff'}))
      ring.position.set(0,.12,.15);group.add(ring)
      const core=new THREE.Mesh(new THREE.OctahedronGeometry(.22,1),new THREE.MeshStandardMaterial({color:i===0?'#56e8ff':'#bd78ff',emissive:i===0?'#167b91':'#6332a0',emissiveIntensity:1.25,metalness:.55,roughness:.2}))
      core.position.set(0,.12,.17);group.add(core)
      for(let n=0;n<3;n++){
        const line=box(group,'ambient holo data line',i===0?'#3b9eae':'#9864c6',0,-.43-n*.13,.15,.72-n*.12,.025,.018,{emissive:i===0?'#1d6e7b':'#59347d'})
        line.material.emissiveIntensity=.65
      }
      frame.castShadow=false;this.scene.add(group);this.ambientHolograms.push({root:group,ring,core,phase:i*Math.PI})
    }
    // Recessed neon corner columns are attached to the walls, keeping the shop floor clear.
    for(const x of [-6.78,6.78]){
      box(this.scene,'ambient wall beacon','#263542',x,2.1,-5.45,.12,3.5,.34,{metalness:.65,roughness:.32})
      box(this.scene,'ambient wall beacon light','#56e8ff',x+(x<0?.075:-.075),2.1,-5.45,.035,2.65,.12,{emissive:'#168fa5',roughness:.25})
    }
  }
  private addShopFixtures(){
    // Checkout and shop computer are fixed facilities; no retail display rack is free.
    const till=new THREE.Group();till.position.set(-4.6,0,-2.2);till.userData.interact={kind:'cashier'};this.scene.add(till);this.interactables.push(till)
    box(till,'counter','#59616a',0,.57,0,2.4,1.12,1.1,{interact:{kind:'cashier'}});box(till,'counter edge','#e2a84e',0,1.14,0,2.5,.08,1.15,{emissive:'#ba7c2b'})
    box(till,'cash register','#202832',-.5,1.34,-.15,.56,.3,.52,{interact:{kind:'cashier'}});box(till,'register screen','#63e2d1',-.5,1.53,-.38,.38,.18,.05,{emissive:'#31b7ad',interact:{kind:'cashier'}})
    const pc=new THREE.Group();pc.position.set(4.9,0,-3.6);pc.userData.interact={kind:'computer'};this.scene.add(pc);this.interactables.push(pc)
    box(pc,'computer desk','#4a4f56',0,.56,0,2.1,1.1,.9,{interact:{kind:'computer'}});box(pc,'desk top','#bc8e5f',0,1.14,0,2.22,.1,1,{interact:{kind:'computer'}});box(pc,'computer monitor','#232b35',0,1.68,-.24,.82,.82,.12,{interact:{kind:'computer'}});box(pc,'monitor glow','#67dfd4',0,1.69,-.165,.69,.62,.025,{emissive:'#1dbcb1',interact:{kind:'computer'}})
    const open=new THREE.Group();open.position.set(4.9,0,1);open.userData.interact={kind:'collection'};this.scene.add(open);this.interactables.push(open)
    box(open,'pack opening table','#433a35',0,.42,0,2.1,.84,1.2,{interact:{kind:'collection'}});box(open,'table top','#c18e59',0,.88,0,2.2,.12,1.3,{interact:{kind:'collection'}})
    const matPad=box(open,'card opening mat','#153f43',0,.95,0,1.24,.025,.72,{emissive:'#0e514b'});matPad.material.emissiveIntensity=.28
    // Staff and business terminal: a physical 3D entry point to the V2.7 management systems.
    const staffBoard=new THREE.Group();staffBoard.position.set(-4.85,0,-4.85);staffBoard.rotation.y=.22;staffBoard.userData.interact={kind:'business'};this.scene.add(staffBoard);this.interactables.push(staffBoard)
    box(staffBoard,'staff terminal base','#27343d',0,.62,0,1.45,1.24,.62,{metalness:.35,interact:{kind:'business'}})
    box(staffBoard,'staff terminal screen','#183c43',0,1.48,-.18,1.18,.72,.08,{emissive:'#1b766f',interact:{kind:'business'}})
    box(staffBoard,'staff terminal status','#69e6cf',0,1.48,-.125,.88,.035,.018,{emissive:'#39cdbd'})
    box(staffBoard,'staff terminal keyboard','#111c25',0,1.08,.2,.92,.06,.28,{interact:{kind:'business'}})
    // Cyber-cafe PCs are rendered from persistent operations data by syncFurniture().
        const arenaSign=new THREE.Group();arenaSign.position.set(4.9,0,4.75);arenaSign.rotation.y=-.18;arenaSign.userData.interact={kind:'arena'};this.scene.add(arenaSign);this.interactables.push(arenaSign)
    box(arenaSign,'arena kiosk base','#30313e',0,.62,0,1.35,1.24,.62,{metalness:.42,interact:{kind:'arena'}})
    box(arenaSign,'arena kiosk screen','#40243b',0,1.46,-.18,1.08,.68,.08,{emissive:'#9b315e',interact:{kind:'arena'}})
    const arenaGlow=box(arenaSign,'arena kiosk glow','#ff77a8',0,1.46,-.12,.76,.035,.02,{emissive:'#e64e88'});arenaGlow.material.emissiveIntensity=.55
    box(this.scene,'wall poster teal','#23413f',-6.8,2.4,2.9,.12,1.6,1.05,{emissive:'#123634'});box(this.scene,'wall poster amber','#513c2c',6.8,2.5,1.8,.12,1.35,.9,{emissive:'#5b3215'})
    for(const z of [-5.7,-.5,4.8]){const s=box(this.scene,'wall light','#48605d',-6.82,3.2,z,.04,.9,1.3,{emissive:'#397f78'});s.material.emissiveIntensity=.35}
    // Premium suspended holo-wayfinding: layered rings and a floating shop identity marker.
    const sign=new THREE.Group();sign.position.set(0,3.55,-1.15);this.scene.add(sign)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.92,.025,8,64),new THREE.MeshBasicMaterial({color:'#56e8ff',transparent:true,opacity:.72}));ring.rotation.x=Math.PI/2;sign.add(ring)
    const inner=new THREE.Mesh(new THREE.TorusGeometry(.68,.012,6,64),new THREE.MeshBasicMaterial({color:'#a36bff',transparent:true,opacity:.82}));inner.rotation.x=Math.PI/2;sign.add(inner)
    const core=box(sign,'holo store core','#183d4c',0,.06,0,.82,.08,.82,{emissive:'#167b91',metalness:.45});core.material.transparent=true;(core.material as THREE.MeshStandardMaterial).opacity=.72
    const beacon=new THREE.PointLight('#54dfff',5,5,2);beacon.name='store holo light';beacon.position.set(0,.3,0);sign.add(beacon);sign.userData.holoSign={ring,inner,core}
    this.scene.userData.storeHoloSign=sign
    // Recessed neon ceiling rails add a second lighting layer without expensive geometry.
    for(const x of [-5.2,5.2]){const rail=box(this.scene,'ceiling neon rail',x<0?'#4adfd3':'#a77aff',x,4.2,0,.035,.025,10,{emissive:x<0?'#1b8f88':'#60349a',metalness:.35});rail.material.emissiveIntensity=.5}
  }
  /** A walk-up, fully modeled 3D deck terminal. The screen is a texture on a 3D surface, not a flat page overlay. */
  private addDeckForgeStation(){
    const root=new THREE.Group();root.position.set(-4.75,0,1.65);root.rotation.y=.18;root.userData.interact={kind:'deck'};this.scene.add(root);this.interactables.push(root);this.deckForgeStation=root
    box(root,'deck forge plinth','#27333e',0,.52,0,1.55,1.04,1.12,{metalness:.38,interact:{kind:'deck'}})
    box(root,'deck forge trim','#4bd9cc',0,1.06,0,1.58,.055,1.15,{emissive:'#27b9ad',metalness:.55,interact:{kind:'deck'}})
    const screenFrame=box(root,'deck forge monitor frame','#111c27',0,1.78,-.34,1.42,1.24,.16,{metalness:.55,interact:{kind:'deck'}})
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=640
    const ctx=canvas.getContext('2d')!;const grad=ctx.createLinearGradient(0,0,768,640);grad.addColorStop(0,'#0c2430');grad.addColorStop(1,'#101722');ctx.fillStyle=grad;ctx.fillRect(0,0,768,640)
    ctx.strokeStyle='#4be0d0';ctx.lineWidth=8;ctx.strokeRect(18,18,732,604)
    ctx.fillStyle='#a9fff2';ctx.font='bold 54px sans-serif';ctx.fillText('DECK FORGE',48,100)
    ctx.fillStyle='#e3f7fa';ctx.font='28px sans-serif';ctx.fillText('BUILD  /  TUNE  /  DEPLOY',48,154)
    for(let i=0;i<5;i++){ctx.fillStyle=i===0?'#3ccbbb':'#27414c';ctx.fillRect(48,210+i*72,672,48);ctx.fillStyle='#d8f8f4';ctx.font='bold 22px sans-serif';ctx.fillText(['ACTIVE DECK','CARD COLLECTION','SYNERGY ANALYSIS','TACTICAL PREVIEW','SAVE CONFIGURATION'][i],68,242+i*72)}
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace
    const display=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.1),new THREE.MeshBasicMaterial({map:tex}));display.position.set(0,1.78,-.252);root.add(display)
    box(root,'deck forge keyboard','#151e27',0,1.13,.34,.92,.07,.34,{metalness:.3,interact:{kind:'deck'}})
    for(let i=0;i<12;i++){const key=box(root,'deck terminal key','#6a8790',-.39+(i%6)*.156,1.18,.23+Math.floor(i/6)*.13,.09,.025,.065,{emissive:i%6===0?'#236f69':''});key.material.roughness=.45}
    const holo=new THREE.Mesh(new THREE.TorusGeometry(.44,.018,8,48),new THREE.MeshBasicMaterial({color:'#53e9d8',transparent:true,opacity:.75}));holo.rotation.x=Math.PI/2;holo.position.set(0,2.52,-.32);root.add(holo)
    const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.16,1),new THREE.MeshStandardMaterial({color:'#b8fff6',metalness:.7,roughness:.18,emissive:'#31bcae',emissiveIntensity:.8}));orb.position.set(0,2.52,-.32);root.add(orb)
    root.userData.holoRing=holo;root.userData.holoOrb=orb
  }
  private buildDuelStage(){
    this.duelScene.background=new THREE.Color('#08091e');this.duelScene.fog=new THREE.Fog('#08091e',15,32)
    this.duelScene.add(new THREE.HemisphereLight('#a9dfff','#160d2b',1.4))
    const arenaBlue=new THREE.PointLight('#287dff',42,20,2);arenaBlue.position.set(-6,5,0);this.duelScene.add(arenaBlue)
    const arenaPurple=new THREE.PointLight('#a34dff',38,20,2);arenaPurple.position.set(6,5,0);this.duelScene.add(arenaPurple)
    const key=new THREE.DirectionalLight('#e2ffff',2.2);key.position.set(-4,8,6);key.castShadow=true;this.duelScene.add(key)
    const floor=new THREE.Mesh(new THREE.CylinderGeometry(8,8,.35,48),mat('#182733',.5,.4));floor.position.y=-.3;floor.receiveShadow=true;this.duelScene.add(floor)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(6.6,.055,10,96),new THREE.MeshStandardMaterial({color:'#55dfff',emissive:'#1768b9',emissiveIntensity:.85,metalness:.65,roughness:.24}));ring.rotation.x=Math.PI/2;ring.position.y=-.1;this.duelScene.add(ring)
    for(const radius of [5.7,7.25]){const halo=new THREE.Mesh(new THREE.TorusGeometry(radius,.018,6,96),new THREE.MeshBasicMaterial({color:radius<6?'#6c8cff':'#d66cff',transparent:true,opacity:.62}));halo.rotation.x=Math.PI/2;halo.position.y=-.08;this.duelScene.add(halo)}
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const pylon=new THREE.Group();pylon.position.set(Math.cos(a)*7.15,.0,Math.sin(a)*7.15);const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.16,3.4,8),mat('#273c4c',.3,.72));shaft.position.y=1.7;pylon.add(shaft);const core=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,2.8,8),new THREE.MeshBasicMaterial({color:i%2?'#a56bff':'#55eaff'}));core.position.y=1.7;pylon.add(core);const cap=new THREE.Mesh(new THREE.OctahedronGeometry(.2,1),new THREE.MeshStandardMaterial({color:'#d9eaff',emissive:'#537dff',emissiveIntensity:1.1,metalness:.55,roughness:.2}));cap.position.y=3.5;pylon.add(cap);this.duelScene.add(pylon)}
    const table=new THREE.Mesh(new THREE.BoxGeometry(8.6,.28,4.2),mat('#203b43',.34,.5,'#0a514c'));table.position.set(0,.35,0);table.castShadow=true;table.receiveShadow=true;this.duelScene.add(table)
    const rim=new THREE.Mesh(new THREE.BoxGeometry(8.8,.12,4.4),mat('#55dcca',.25,.65,'#1db9a9'));rim.position.set(0,.52,0);this.duelScene.add(rim)
    for(const z of [-2.1,2.1])for(let x=-3.6;x<=3.6;x+=1.2){const slot=new THREE.Mesh(new THREE.BoxGeometry(.8,.025,.78),mat('#14242d',.5,.2));slot.position.set(x,.59,z);this.duelScene.add(slot)}
    const wall=new THREE.Mesh(new THREE.CylinderGeometry(10,10,7,48,1,true),new THREE.MeshBasicMaterial({color:'#142536',side:THREE.BackSide,transparent:true,opacity:.65}));wall.position.y=2.8;this.duelScene.add(wall)
    const p=this.makePerson('preferensi','duel-player');p.position.set(-4.3,0,1.1);p.rotation.y=-Math.PI/2;p.scale.setScalar(1.25);this.duelScene.add(p);this.duelActors.push(p)
    const rival=this.makePerson('kolektor','duel-rival');rival.position.set(4.3,0,-1.1);rival.rotation.y=Math.PI/2;rival.scale.setScalar(1.25);this.duelScene.add(rival);this.duelActors.push(rival)
    this.duelCamera.position.copy(this.duelCameraHome);this.duelCamera.lookAt(0,.4,0)
  }
  syncDuelStage(state:DuelState|null){
    if(!state)return
    const signature=[state.turn,state.phase,state.player.hp,state.opponent.hp,state.player.hand.join(','),state.opponent.hand.join(','),state.player.field.map(x=>`${x.uid}:${x.hp}:${x.atk}`).join(','),state.opponent.field.map(x=>`${x.uid}:${x.hp}:${x.atk}`).join(',')].join('|')
    if(signature===this.duelSignature)return
    this.duelSignature=signature
    for(const card of this.duelCards){this.duelScene.remove(card);this.disposeCardVisual(card)};this.duelCards=[]
    for(const unit of this.duelUnits)this.duelScene.remove(unit);this.duelUnits=[]
    for(const [sideIndex,side] of [state.opponent,state.player].entries()){
      const z=sideIndex===0?-1.35:1.35
      side.field.forEach((unit,index)=>{const x=-2.8+index*2.8;const cardIndex=CARDS.findIndex(c=>c.id===unit.cardId);const card=this.make3DCard(cardIndex,x,.78,z,sideIndex===0?Math.PI:0);card.scale.set(1.12,1.12,1.12);card.rotation.x=-.04;this.duelScene.add(card);this.duelCards.push(card)
        const glow=new THREE.PointLight(sideIndex===0?'#ff7b9b':'#54e6d0',.7,2);glow.position.set(x,1.5,z);card.add(glow)
        const avatar=this.make3DUnit(unit.cardId,x,.64,z+(sideIndex===0?-.52:.52),sideIndex===0?Math.PI:0);avatar.userData.floatSeed=index*.9+sideIndex*2.2;avatar.userData.duelUid=unit.uid;avatar.userData.homePosition=avatar.position.clone();avatar.userData.duelSide=sideIndex;this.duelScene.add(avatar);this.duelUnits.push(avatar)
      })
      // Both players' hands are now physical 3D cards arranged at the near/far edge of the arena.
      const handZ=sideIndex===0?-3.05:3.05
      const spacing=Math.min(.82,4.8/Math.max(1,side.hand.length))
      side.hand.forEach((cardId,index)=>{const card=this.make3DCard(CARDS.findIndex(c=>c.id===cardId),(index-(side.hand.length-1)/2)*spacing,.72,handZ,sideIndex===0?Math.PI:0);card.scale.set(.78,.78,.78);card.rotation.x=-.12;this.duelScene.add(card);this.duelCards.push(card)})
    }
  }
  /** Cinematic attack: anticipation, lunge, impact, and camera recovery. */
  playDuelAttack(attacker:string,target?:string,attackingSide:'player'|'opponent'='player'):void {
    const unit=this.duelUnits.find(x=>x.userData.duelUid===attacker)
    const side=unit?((unit.userData.duelSide as number)===0?1:-1):(attackingSide==='opponent'?1:-1)
    const home=(unit?.userData.homePosition as THREE.Vector3|undefined)?.clone()??unit?.position.clone()??new THREE.Vector3(side===1?2.8:-2.8,.72,side===1?-1.35:1.35)
    const targetUnit=target?this.duelUnits.find(x=>x.userData.duelUid===target):undefined
    const targetPos=targetUnit?.position.clone()??new THREE.Vector3(side===1?-2.7:2.7,.7,side===1?1.3:-1.3)
    const direction=new THREE.Vector3().subVectors(targetPos,home);direction.y=0;direction.normalize()
    const to=home.clone().addScaledVector(direction,Math.min(1.05,home.distanceTo(targetPos)*.34));to.y=home.y+.22
    const actorIndex=side===1?1:0;const actorFrom=this.duelActors[actorIndex]?.position.clone()??new THREE.Vector3()
    this.duelAttackAnimation={attacker,target,elapsed:0,duration:.82,from:home,to,side,actorFrom,actorIndex}
    this.duelEffectElapsed=0
    const mid=home.clone().lerp(targetPos,.48);mid.y=1.25
    const cameraFrom=this.duelCamera.position.clone()
    const cameraTo=mid.clone().add(new THREE.Vector3(side*3.2,2.1,side===1?4.8:-4.8))
    const lookFrom=new THREE.Vector3(0,.4,0),lookTo=mid.clone()
    this.duelCameraShot={from:cameraFrom,to:cameraTo,lookFrom,lookTo,elapsed:0,duration:.82}
    this.clearDuelImpact()
    const impact=new THREE.Group()
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,36),new THREE.MeshBasicMaterial({color:'#8effe9',transparent:true,opacity:.98,depthWrite:false}))
    ring.rotation.x=Math.PI/2;impact.add(ring)
    const slash=new THREE.Mesh(new THREE.TorusGeometry(.42,.018,6,48,Math.PI*1.25),new THREE.MeshBasicMaterial({color:'#c4f8ff',transparent:true,opacity:.95,depthWrite:false}))
    slash.rotation.set(Math.PI/2,.2,-.55);impact.add(slash)
    const flash=new THREE.Mesh(new THREE.IcosahedronGeometry(.17,1),new THREE.MeshBasicMaterial({color:'#f1ffff',transparent:true,opacity:.95,wireframe:true,depthWrite:false}))
    impact.add(flash)
    impact.position.copy(targetPos);impact.position.y+=.48;this.duelScene.add(impact);this.duelImpact=impact
    this.duelParticles.burst(impact.position,'#70efff',42,8.5)
    this.duelCameraShake=.18
  }

  private clearDuelImpact():void {
    if(!this.duelImpact)return
    this.duelScene.remove(this.duelImpact)
    this.duelImpact.traverse((o:THREE.Object3D)=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material){const materials=Array.isArray(m.material)?m.material:[m.material];materials.forEach((x:THREE.Material)=>x.dispose())}})
    this.duelImpact=null
  }

  /** Skill, victory and defeat use a layered holographic arena sequence. */
  playDuelEffect(kind:'skill'|'victory'|'defeat'):void {
    this.clearDuelImpact()
    const color=kind==='victory'?'#ffe28a':kind==='defeat'?'#ff6b83':'#75cfff'
    this.duelEffectElapsed=.0001
    const group=new THREE.Group()
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.045,8,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.98,depthWrite:false}))
    ring.rotation.x=Math.PI/2;group.add(ring)
    const outer=new THREE.Mesh(new THREE.TorusGeometry(.58,.018,6,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.78,depthWrite:false}))
    outer.rotation.x=Math.PI/2;group.add(outer)
    const inner=new THREE.Mesh(new THREE.TorusGeometry(.82,.012,6,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,depthWrite:false}))
    inner.rotation.x=Math.PI/2;group.add(inner)
    const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.19,1),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.86,wireframe:kind==='skill'}))
    group.add(core)
    if(kind==='skill'){
      const shield=new THREE.Mesh(new THREE.SphereGeometry(.7,18,14),new THREE.MeshBasicMaterial({color:'#8eeaff',transparent:true,opacity:.13,wireframe:true,depthWrite:false}));shield.position.y=.08;group.add(shield)
      const rays=new THREE.Mesh(new THREE.CylinderGeometry(.018,.12,1.55,8,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}));rays.position.y=.78;group.add(rays)
    }else{
      const column=new THREE.Mesh(new THREE.CylinderGeometry(.12,.62,2.8,16,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false}));column.position.y=1.25;group.add(column)
      const crown=new THREE.Mesh(new THREE.TorusGeometry(1.05,.025,6,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8}));crown.rotation.x=Math.PI/2;crown.position.y=1.9;group.add(crown)
    }
    group.position.set(0,.82,0);group.userData.effectKind=kind
    group.traverse((o:THREE.Object3D)=>{const m=o as THREE.Mesh;if(m.material){const list=Array.isArray(m.material)?m.material:[m.material];list.forEach((material:THREE.Material)=>{const basic=material as THREE.MeshBasicMaterial;if(typeof basic.opacity==='number')o.userData.baseOpacity=basic.opacity})}})
    this.duelScene.add(group);this.duelImpact=group
    this.duelParticles.burst(group.position,color,kind==='victory'?64:kind==='defeat'?42:30,kind==='victory'?9:6.2)
    this.duelCameraShake=kind==='victory'?.28:kind==='defeat'?.2:.1
    if(kind!=='skill'){
      const from=this.duelCamera.position.clone(),to=this.duelCameraHome.clone().add(new THREE.Vector3(kind==='victory'?-1.2:1.5,kind==='victory'?-.65:.35,kind==='victory'?1.8:2.2))
      this.duelCameraShot={from,to,lookFrom:new THREE.Vector3(0,.4,0),lookTo:new THREE.Vector3(0,.65,0),elapsed:0,duration:1.35}
    }
    this.duelAttackAnimation=null
  }

  /** Small stylized 3D cyber-unit model shown behind each active field card. */
  private make3DUnit(cardId:string,x:number,y:number,z:number,rotation=0):THREE.Group{
    const def=CARDS.find(c=>c.id===cardId);const rarity=def?RARITY_COLORS[def.rarity]??'#58e0d0':'#58e0d0'
    const seed=[...cardId].reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,11);const dark=mat('#17242e',.38,.55);const accent=mat(rarity,.28,.48,rarity);const pale=mat('#b9d6d8',.34,.32)
    const root=new THREE.Group();root.position.set(x,y,z);root.rotation.y=rotation
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.31,.38,.09,12),dark);base.position.y=.05;base.castShadow=true;root.add(base)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.29,.025,6,24),new THREE.MeshBasicMaterial({color:rarity}));ring.rotation.x=Math.PI/2;ring.position.y=.105;root.add(ring)
    const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.22,1),accent);core.position.y=.52;core.castShadow=true;root.add(core)
    const chest=new THREE.Mesh(new THREE.BoxGeometry(.36,.34,.23),dark);chest.position.y=.49;chest.castShadow=true;root.add(chest)
    const chestLight=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:rarity}));chestLight.position.set(0,.52,.13);root.add(chestLight)
    const head=new THREE.Mesh(seed%3===0?new THREE.OctahedronGeometry(.16,0):new THREE.SphereGeometry(.145,10,8),pale);head.position.y=.83;head.castShadow=true;root.add(head)
    for(const side of [-1,1]){
      const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.12,9,7),accent);shoulder.position.set(side*.27,.62,0);root.add(shoulder)
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.25,3,6),dark);arm.position.set(side*.34,.43,0);arm.rotation.z=side*-.18;root.add(arm)
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.19,3,6),pale);leg.position.set(side*.11,.23,0);root.add(leg)
    }
    if(seed%3===0){for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.ConeGeometry(.12,.38,5),accent);wing.position.set(side*.38,.7,-.12);wing.rotation.z=side*Math.PI/2;root.add(wing)}}
    else if(seed%3===1){const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.018,.035,.28,6),pale);antenna.position.set(0,1.08,0);root.add(antenna);const tip=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),accent);tip.position.set(0,1.23,0);root.add(tip)}
    else{const halo=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,6,20),accent);halo.position.y=1.02;halo.rotation.x=.25;root.add(halo)}
    root.userData.is3DUnit=true;return root
  }
  /** Builds a real, thick 3D trading card with a generated printed face texture. */
  private make3DCard(cardIndex:number, x:number, y:number, z:number, rotation=0):THREE.Group {
    const card=CARDS[cardIndex % CARDS.length]
    const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=rotation
    const rarity=RARITY_COLORS[card.rarity]??'#65d9ce'
    const edge=new THREE.Mesh(new THREE.BoxGeometry(.48,.68,.035),mat('#101820',.34,.5));edge.castShadow=true;edge.receiveShadow=true;group.add(edge)
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=544
    const ctx=canvas.getContext('2d')!
    const grad=ctx.createLinearGradient(0,0,384,544);grad.addColorStop(0,'#101d2a');grad.addColorStop(.55,'#1c3442');grad.addColorStop(1,'#0b1722');ctx.fillStyle=grad;ctx.fillRect(0,0,384,544)
    ctx.strokeStyle=rarity;ctx.lineWidth=12;ctx.strokeRect(8,8,368,528)
    ctx.fillStyle=rarity;ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(192,270,120,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1
    ctx.fillStyle='#f2fbff';ctx.font='bold 27px sans-serif';ctx.fillText(card.name.slice(0,21),22,48)
    ctx.fillStyle=rarity;ctx.font='bold 18px sans-serif';ctx.fillText(`${card.rarity}  /  ${card.type}`,22,80)
    ctx.strokeStyle=rarity;ctx.lineWidth=5;ctx.beginPath();ctx.arc(192,270,75,0,Math.PI*2);ctx.stroke()
    ctx.fillStyle='#f5ffff';ctx.font='bold 76px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(card.symbol||'◇',192,270)
    ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#d9e8ef';ctx.font='18px sans-serif';ctx.fillText(`ATK ${card.atk}   DEF ${card.def}`,22,472)
    ctx.font='14px sans-serif';ctx.fillStyle='#9fb8c5';ctx.fillText('NEXUS / CARD EXCHANGE',22,510)
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.45,.65),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));face.position.z=.019;group.add(face)
    // Animated foil layer: diagonal spectral bands and a fine scanline shimmer.
    // Shader time is shared through the world's update loop, so the card remains a true 3D object.
    const compactHolo=window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency??8)<=4
    const holoMaterial=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      uniforms:{uTime:{value:0},uTint:{value:new THREE.Color(rarity)}},
      vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:compactHolo?`
        varying vec2 vUv; uniform float uTime; uniform vec3 uTint;
        void main(){float sweep=step(0.91,fract(vUv.x*0.7+vUv.y*0.35-uTime*0.12));float rim=1.0-smoothstep(0.0,0.07,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));gl_FragColor=vec4(mix(uTint,vec3(0.2,0.72,1.0),0.32),0.035+sweep*0.12+rim*0.055);}`:`
        varying vec2 vUv; uniform float uTime; uniform vec3 uTint;
        void main(){
          float sweep=pow(max(0.0,sin((vUv.x*0.82+vUv.y*0.58)*13.0-uTime*1.7)),9.0);
          float scan=0.5+0.5*sin(vUv.y*190.0-uTime*2.8);
          float edge=min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y));
          float rim=1.0-smoothstep(0.0,0.055,edge);
          float alpha=0.025+sweep*0.19+scan*0.018+rim*0.075;
          vec3 spectral=mix(vec3(0.12,0.82,1.0),vec3(0.72,0.32,1.0),0.5+0.5*sin(vUv.x*8.0+uTime));
          gl_FragColor=vec4(mix(uTint,spectral,0.62),alpha);
        }`
    })
    this.holographicMaterials.push(holoMaterial)
    const holo=new THREE.Mesh(new THREE.PlaneGeometry(.45,.65),holoMaterial);holo.position.z=.020;group.add(holo)
    // Four restrained neon corner inlays make the physical frame read clearly at a distance.
    const cornerMat=mat(rarity,.28,.48,rarity)
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const corner=new THREE.Mesh(geo.box,cornerMat)
      corner.scale.set(.075,.012,.006);corner.position.set(sx*.185,sy*.285,.022)
      group.add(corner)
    }
    // Printed reverse side: readable card lore and tactical summary when physically flipped.
    const backCanvas=document.createElement('canvas');backCanvas.width=384;backCanvas.height=544
    const backCtx=backCanvas.getContext('2d')!
    const backGrad=backCtx.createLinearGradient(0,0,384,544);backGrad.addColorStop(0,'#142d3a');backGrad.addColorStop(1,'#101722');backCtx.fillStyle=backGrad;backCtx.fillRect(0,0,384,544)
    backCtx.strokeStyle=rarity;backCtx.lineWidth=10;backCtx.strokeRect(8,8,368,528)
    backCtx.fillStyle=rarity;backCtx.font='bold 25px sans-serif';backCtx.fillText('NEXUS / ARCHIVE',22,48)
    backCtx.fillStyle='#f0fbff';backCtx.font='bold 23px sans-serif';backCtx.fillText(card.name.slice(0,24),22,104)
    backCtx.fillStyle=rarity;backCtx.font='bold 18px sans-serif';backCtx.fillText(`${card.rarity} · ${card.type} · COST ${card.cost}`,22,142)
    backCtx.fillStyle='#d5e5ec';backCtx.font='17px sans-serif'
    const wrap=(text:string,y:number,max=34)=>{const words=text.split(' ');let line='';for(const word of words){const test=line?`${line} ${word}`:word;if(test.length>max){backCtx.fillText(line,22,y);y+=25;line=word}else line=test}if(line)backCtx.fillText(line,22,y);return y+22}
    let by=190;by=wrap(card.description,by);by+=8;backCtx.fillStyle=rarity;backCtx.fillText('TACTICAL DATA',22,by);by+=34;backCtx.fillStyle='#d5e5ec';by=wrap(card.skill,by)
    backCtx.fillStyle='#9fb8c5';backCtx.font='bold 18px sans-serif';backCtx.fillText(`ATK ${card.atk}  /  DEF ${card.def}  /  LV ${card.level}`,22,480)
    backCtx.font='14px sans-serif';backCtx.fillText('NEXUS CARD EXCHANGE · REVERSE',22,514)
    const backTexture=new THREE.CanvasTexture(backCanvas);backTexture.colorSpace=THREE.SRGBColorSpace;backTexture.anisotropy=4
    const backFace=new THREE.Mesh(new THREE.PlaneGeometry(.45,.65),new THREE.MeshBasicMaterial({map:backTexture,side:THREE.DoubleSide}));backFace.position.z=-.019;backFace.rotation.y=Math.PI;group.add(backFace)
    group.userData.cardId=card.id;group.userData.deckForgeBaseRotationY=rotation;return group
  }
  private addPhysicalCardDisplay(){
    const table=new THREE.Group();table.position.set(4.9,.97,1);this.scene.add(table)
    for(let i=0;i<3;i++){const stand=box(table,'card display stand','#24343b',-.58+i*.58,.035,0,.49,.07,.5,{metalness:.45});stand.rotation.z=-.12;const card=this.make3DCard(i,-.58+i*.58,.09,-.02,(i-1)*-.16);card.rotation.x=-.16;table.add(card)}
    this.cardDisplay=table
  }
  /** A walk-up 3D collection cabinet. Owned cards are rendered as physical card meshes. */
  private addCollectionCabinet(){
    const g=new THREE.Group();g.position.set(0,0,-6.42);this.scene.add(g);this.collectionCabinet=g
    box(g,'collection cabinet back','#17232d',0,1.52,-.08,5.55,2.82,.22,{metalness:.28})
    for(const x of [-2.78,2.78])box(g,'collection cabinet upright','#64737c',x,1.52,.04,.12,2.9,.22,{metalness:.62})
    for(const y of [.12,1.02,1.92,2.82])box(g,'collection cabinet shelf','#a6b1b8',0,y,.08,5.55,.09,.48,{metalness:.42})
    for(const y of [.58,1.48,2.38]){
      const rail=box(g,'collection cabinet neon rail','#4bd9cc',0,y,.34,5.35,.025,.025,{emissive:'#27b9ad',metalness:.45});rail.material.emissiveIntensity=.65
    }
    const header=box(g,'collection cabinet header','#202e3a',0,3.04,.02,5.55,.34,.22,{metalness:.35})
    this.addTextPanel(header,'OPERATOR COLLECTION  /  3D ARCHIVE','#a9fff2')
  }
  /** Refreshes up to fifteen owned cards in the physical showroom cabinet. */
  /** Camera-mounted holographic tabletop used by the interactive Deck Forge. */
  private addDeckForgeBoard(){
    const board=new THREE.Group();board.position.set(-.65,-.88,-2.15);board.visible=false;this.camera.add(board);this.deckForgeBoard=board
    const top=box(board,'deck-forge-holographic-table','#102b35',0,0,0,3.25,.12,2.18,{emissive:'#123e48',metalness:.62,roughness:.28})
    top.material.transparent=true;top.material.opacity=.92
    top.userData.deckForgeZone=true
    const rim=box(board,'deck-forge-table-rim','#42e7dc',0,.07,0,3.3,.035,2.23,{emissive:'#22cfc4',metalness:.6})
    rim.material.emissiveIntensity=.9
    for(const x of [-1.58,1.58])for(const z of [-1.04,1.04]){
      const node=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),mat('#a9fff5',.2,.4,'#46eadd'));node.position.set(x,.1,z);board.add(node)
    }
    const makeLabel=(label:string,color:string,x:number)=>{
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96
      const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,512,96);ctx.fillStyle=color;ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,48)
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace
      const plane=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.2),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}))
      plane.position.set(x,.16,.91);board.add(plane)
    }
    makeLabel('COLLECTION','#77e8dc',-.82);makeLabel('ACTIVE DECK','#e6bd70',.83)
    const divider=box(board,'deck-forge-divider','#55dcd3',0,.09,-.02,.025,.025,1.82,{emissive:'#36cfc4'});divider.material.emissiveIntensity=.7
  }
  setDeckForgeVisible(visible:boolean){if(this.deckForgeBoard)this.deckForgeBoard.visible=visible}
  /** Releases per-card textures, geometries and animated foil materials when a display is rebuilt. */
  private disposeCardVisual(card:THREE.Group):void{
    card.traverse((object:THREE.Object3D)=>{
      if(!(object instanceof THREE.Mesh))return
      if(object.geometry!==geo.box&&object.geometry!==geo.sphere&&object.geometry!==geo.cylinder&&object.geometry!==geo.capsule&&object.geometry!==geo.packet)object.geometry.dispose()
      const materials=Array.isArray(object.material)?object.material:[object.material]
      for(const material of materials){
        if(material instanceof THREE.ShaderMaterial){
          const index=this.holographicMaterials.indexOf(material)
          if(index>=0)this.holographicMaterials.splice(index,1)
          material.dispose()
        }else if(material instanceof THREE.MeshBasicMaterial&&material.map){
          material.map.dispose();material.dispose()
        }
      }
    })
  }
  syncDeckForge(collection:Record<string,number>,deckIds:string[],collectionOffset=0){
    const board=this.deckForgeBoard;if(!board)return
    for(const card of this.deckForgeCards){board.remove(card);this.disposeCardVisual(card)}
    this.deckForgeCards=[]
    const owned=Object.entries(collection).filter(([,n])=>n>0).map(([id])=>id).filter(id=>CARDS.some(c=>c.id===id)).slice(collectionOffset,collectionOffset+6)
    owned.forEach((id,index)=>{
      const ci=CARDS.findIndex(c=>c.id===id);const col=index%2,row=Math.floor(index/2)
      const card=this.make3DCard(ci,-1.16+col*.57,.105,-.66+row*.48,(col-.5)*-.08)
      card.rotation.x=-1.08;card.scale.setScalar(.68);card.userData.deckForge={role:'collection',id};card.userData.deckForgeKey=`collection:${id}`;card.userData.deckForgeBaseY=card.position.y
      board.add(card);this.deckForgeCards.push(card)
    })
    deckIds.slice(0,20).forEach((id,index)=>{
      const ci=CARDS.findIndex(c=>c.id===id);if(ci<0)return
      const col=index%4,row=Math.floor(index/4)
      const card=this.make3DCard(ci,.22+col*.34,.11,-.79+row*.37,(col-1.5)*-.035)
      card.rotation.x=-1.08;card.scale.setScalar(.53);card.userData.deckForge={role:'deck',id,index};card.userData.deckForgeKey=`deck:${id}:${index}`;card.userData.deckForgeBaseY=card.position.y
      board.add(card);this.deckForgeCards.push(card)
    })
    // Re-apply the focused card after the physical meshes are rebuilt.
    if(this.deckForgeFocusKey){
      for(const card of this.deckForgeCards){
        const selected=card.userData.deckForgeKey===this.deckForgeFocusKey
        const inspecting=card.userData.deckForgeKey===this.deckForgeInspectKey
        card.userData.deckForgeSelected=selected||inspecting
        card.userData.deckForgeInspect=inspecting
        card.scale.setScalar(selected||inspecting?0.72:(card.userData.deckForge?.role==='collection'?0.68:0.53))
      }
    }
  }
  /** Highlights a physical Deck Forge card with a lifted, gently animated focus pose. */
  setDeckForgeFocus(card:{role:'collection'|'deck';id:string;index?:number}|null){
    const key=card?(card.role==='collection'?`collection:${card.id}`:`deck:${card.id}:${card.index??0}`):null
    this.deckForgeFocusKey=key
    for(const obj of this.deckForgeCards){
      const selected=!!key&&obj.userData.deckForgeKey===key
      obj.userData.deckForgeSelected=selected
      obj.userData.deckForgeBaseScale=selected ? 0.72 : (obj.userData.deckForge?.role==='collection' ? 0.68 : 0.53)
      const target=selected?obj.userData.deckForgeBaseScale as number:(obj.userData.deckForge?.role==='collection' ? 0.68 : 0.53)
      obj.scale.setScalar(target)
    }
  }
  /** Toggles a physical card's reverse side for long-press inspection. */
  toggleDeckForgeInspect(card:{role:'collection'|'deck';id:string;index?:number}){
    const key=card.role==='collection'?`collection:${card.id}`:`deck:${card.id}:${card.index??0}`
    this.deckForgeInspectKey=this.deckForgeInspectKey===key?null:key
    for(const obj of this.deckForgeCards){
      const active=obj.userData.deckForgeKey===this.deckForgeInspectKey
      obj.userData.deckForgeInspect=active
      if(active){obj.userData.deckForgeSelected=true;this.deckForgeFocusKey=key}
    }
    return this.deckForgeInspectKey===key
  }
  pickDeckForge(ndcX:number,ndcY:number):{role:'collection'|'deck';id:string;index?:number}|null{
    if(!this.deckForgeBoard?.visible)return null
    this.deckForgeRaycaster.setFromCamera(new THREE.Vector2(ndcX,ndcY),this.camera)
    const hits=this.deckForgeRaycaster.intersectObjects(this.deckForgeCards,true)
    for(const hit of hits){let node:THREE.Object3D|null=hit.object;while(node&&node!==this.deckForgeBoard){const data=node.userData.deckForge;if(data)return data as {role:'collection'|'deck';id:string;index?:number};node=node.parent}}
    const tableHits=this.deckForgeRaycaster.intersectObject(this.deckForgeBoard.children[0],false)
    if(tableHits.length){const local=this.deckForgeBoard.worldToLocal(tableHits[0].point.clone());return {role:local.x<0?'collection':'deck',id:''}}
    return null
  }
  syncCollectionDisplay(collection:Record<string,number>){
    if(!this.collectionCabinet)return
    for(const card of this.cabinetCards){this.collectionCabinet.remove(card);this.disposeCardVisual(card)}
    this.cabinetCards=[]
    const owned=Object.entries(collection).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1]).slice(0,15)
    owned.forEach(([id],index)=>{
      const cardIndex=CARDS.findIndex(c=>c.id===id);if(cardIndex<0)return
      const row=Math.floor(index/5),col=index%5
      const card=this.make3DCard(cardIndex,-2.05+col*1.025,.58+row*.9,.37,(col-2)*-.055)
      card.scale.set(.9,.9,.9);card.rotation.x=-.04;this.collectionCabinet!.add(card);this.cabinetCards.push(card)
    })
  }
  /** Plays a physical booster opening on the in-world opening table. */
  playPackReveal(cardIds:string[],packColor='#57d7cb'){
    this.clearPackReveal();const root=new THREE.Group();root.position.set(4.9,.97,1);this.scene.add(root);this.packRevealGroup=root;this.revealElapsed=0
    const pack=this.makePhysicalPack(packColor,root,0,.22,.02);pack.scale.set(1.25,1.25,1.25);pack.userData.isRevealPack=true;this.revealObjects.push(pack)
    const ids=cardIds.slice(0,6)
    const burstCount=72;const burstPositions=new Float32Array(burstCount*3);const burstColors=new Float32Array(burstCount*3);this.revealBurstVelocities=[]
    for(let i=0;i<burstCount;i++){const a=Math.random()*Math.PI*2;const v=.45+Math.random()*1.7;const cardSlot=i%Math.max(1,ids.length);const cardId=ids[cardSlot];const cardDef=CARDS.find(c=>c.id===cardId);const tint=new THREE.Color(cardDef?RARITY_COLORS[cardDef.rarity]??'#55dfff':'#55dfff');const originX=(cardSlot-(ids.length-1)/2)*.34;this.revealBurstVelocities.push(new THREE.Vector3(originX+Math.cos(a)*v*.16,.35+Math.random()*1.55,Math.sin(a)*v*.16));burstColors.set([tint.r,tint.g,tint.b],i*3)}
    const burstGeometry=new THREE.BufferGeometry();burstGeometry.setAttribute('position',new THREE.BufferAttribute(burstPositions,3));burstGeometry.setAttribute('color',new THREE.BufferAttribute(burstColors,3));const burst=new THREE.Points(burstGeometry,new THREE.PointsMaterial({size:.055,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));burst.position.set(0,.28,.12);root.add(burst);this.revealBurst=burst
    ids.forEach((id,index)=>{const cardIndex=CARDS.findIndex(c=>c.id===id);if(cardIndex<0)return
      const card=this.make3DCard(cardIndex,(index-(ids.length-1)/2)*.34,.16,.34,0)
      card.scale.setScalar(.01);card.userData.revealIndex=index;card.userData.revealBaseY=.16;card.userData.revealTargetX=(index-(ids.length-1)/2)*.34;card.userData.revealTargetY=.28+Math.min(index,2)*.055;card.userData.revealRarity=CARDS[cardIndex].rarity;root.add(card);this.revealObjects.push(card)
    })
  }
  clearPackReveal(){if(this.packRevealGroup){this.scene.remove(this.packRevealGroup);this.packRevealGroup.traverse((o:THREE.Object3D)=>{if(o instanceof THREE.Mesh){if(o.geometry!==geo.box&&o.geometry!==geo.packet)o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if('map' in m&&m.map)m.map.dispose();if(m instanceof THREE.ShaderMaterial)m.dispose()}}if(o instanceof THREE.Points){o.geometry.dispose();(o.material as THREE.Material).dispose()}})}this.packRevealGroup=null;this.revealBurst=null;this.revealBurstVelocities=[];this.revealObjects=[];this.revealElapsed=0}
  private makePhysicalPack(color:string, parent:THREE.Object3D, x:number,y:number,z:number){
    const pack=new THREE.Group();pack.position.set(x,y,z);parent.add(pack)
    const body=new THREE.Mesh(geo.packet,mat(color,.28,.34,color));body.castShadow=true;body.receiveShadow=true;pack.add(body)
    const band=box(pack,'foil pack stripe','#d7e8e8',0,.015,.063,.34,.055,.012,{metalness:.8,roughness:.2});band.material.transparent=true;(band.material as THREE.MeshStandardMaterial).opacity=.78
    const seal=box(pack,'foil crimp','#aebfc6',0,.25,0,.38,.035,.14,{metalness:.75,roughness:.25});
    const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.075,0),mat('#efffff',.25,.65,'#8efff0'));emblem.position.set(0,.02,.07);pack.add(emblem)
    return pack
  }
  private addTextPanel(panel:THREE.Mesh,text:string,color:string){
    const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d')!;ctx.clearRect(0,0,1024,160);ctx.font='bold 62px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=color;ctx.shadowBlur=18;ctx.fillStyle=color;ctx.fillText(text,512,82);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(4.8,.75),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));m.position.set(0,0,.105);panel.add(m)
  }
  syncFurniture(state:MarketState){
    const boothAlive=new Set(state.operations.booths.map(b=>b.id));for(const[id,obj]of this.boothObjects)if(!boothAlive.has(id)){this.scene.remove(obj);this.boothObjects.delete(id)}
    for(const b of state.operations.booths){let obj=this.boothObjects.get(b.id);if(!obj){obj=new THREE.Group();obj.userData.interact={kind:'booth',id:b.id};const pcGlow=b.pcClass==='premium'?'#ffc45c':b.pcClass==='gaming'?'#b77cff':'#54eaff';box(obj,'cyber booth desk','#263b49',0,.58,0,1.45,1.16,.78,{interact:{kind:'booth',id:b.id}});box(obj,'cyber booth screen','#102d3a',0,1.43,-.2,.78,.72,.08,{emissive:'#168fa5',interact:{kind:'booth',id:b.id}});box(obj,'cyber booth screen glow',pcGlow,0,1.44,-.15,.62,.035,.02,{emissive:pcGlow});box(obj,'cyber booth chair','#4c5362',0,.46,.72,.58,.8,.55,{interact:{kind:'booth',id:b.id}});box(obj,'cyber booth divider','#374d5d',0,1.5,.55,1.55,2.8,.08,{metalness:.4,interact:{kind:'booth',id:b.id}});this.boothObjects.set(b.id,obj);this.scene.add(obj);this.interactables.push(obj)}obj.position.set(b.x,0,b.z);obj.rotation.y=b.rotation}
    const alive=new Set(state.furniture.map(f=>f.id));for(const[id,obj]of this.furniture)if(!alive.has(id)){this.scene.remove(obj.root);this.furniture.delete(id)}
    for(const f of state.furniture){const signature=JSON.stringify({kind:f.kind,stock:f.stock,level:f.level});const existing=this.furniture.get(f.id);if(existing?.signature===signature)continue;if(existing)this.scene.remove(existing.root);const root=this.makeFurniture(f);this.furniture.set(f.id,{root,signature});this.scene.add(root);this.interactables.push(root)}
    this.interactables=this.interactables.filter(o=>o.parent)
  }
  private makeFurniture(f:Furniture):THREE.Group{
    const g=new THREE.Group();g.position.set(f.x,0,f.z);g.rotation.y=f.rotation;g.userData.interact={kind:f.kind==='rack'?'rack':'battle',id:f.id}
    if(f.kind==='rack'){
      box(g,'rack base','#353e49',0,.15,0,1.45,.3,.63,{interact:{kind:'rack',id:f.id}});for(const x of [-.65,.65])box(g,'rack post','#4e5964',x,1.03,0,.1,1.9,.1,{interact:{kind:'rack',id:f.id}})
      for(const y of [.47,1.05,1.62]){box(g,'rack shelf','#a8b0b8',0,y,0,1.38,.07,.7,{metalness:.18,interact:{kind:'rack',id:f.id}});box(g,'shelf lip','#d1a65d',0,y+.05,.33,1.38,.09,.055,{interact:{kind:'rack',id:f.id}})}
      const stock=Object.entries(f.stock).filter(([,n])=>(n??0)>0);let slot=0
      for(const[pid,count]of stock){const p=PACK_BY_ID[pid as keyof typeof PACK_BY_ID];const shown=Math.min(8,count??0);for(let i=0;i<shown;i++){const row=Math.floor(slot/4),col=slot%4;const pack=this.makePhysicalPack(p.color,g,-.49+col*.32,.56+row*.57,.015);pack.userData.interact={kind:'rack',id:f.id};slot++}}
      const badge=box(g,'rack sign','#1d2833',0,1.93,0,1.3,.28,.07,{interact:{kind:'rack',id:f.id}});badge.material.color.set('#173b3e')
    }else{
      box(g,'battle table base','#272e39',0,.58,0,1.85,1.16,1.22,{interact:{kind:'battle',id:f.id}});box(g,'battle tabletop','#253b41',0,1.2,0,2.05,.12,1.42,{emissive:'#155d57',interact:{kind:'battle',id:f.id}});box(g,'battle center','#a05e34',0,1.275,0,.64,.035,.48,{emissive:'#5c2f20',interact:{kind:'battle',id:f.id}})
      for(const x of [-1.42,1.42]){const seat=box(g,'battle seat','#4c5362',x,.43,0,.56,.78,.58,{interact:{kind:'battle',id:f.id}});seat.rotation.z=-x*.17}
      for(const x of [-.55,.55]){const rail=box(g,'card rail','#8a9ba1',x,1.29,0,.03,.02,.75,{emissive:'#36595b'});rail.castShadow=false}
    }
    g.userData.furnitureId=f.id;return g
  }
  setGhost(kind:'rack'|'battle',x:number,z:number,rotation:number){this.removeGhost();const fake:Furniture={id:'ghost',kind,x,z,rotation,level:1,stock:{}};const ghost=this.makeFurniture(fake);ghost.traverse((o:THREE.Object3D)=>{const m=(o as THREE.Mesh).material;if(m){const list=Array.isArray(m)?m:[m];for(const a of list){a.transparent=true;a.opacity=.48;a.depthWrite=false}}});this.ghost=ghost;this.scene.add(ghost)}
  setBoothGhost(x:number,z:number,rotation:number){this.removeGhost();const ghost=new THREE.Group();ghost.position.set(x,0,z);ghost.rotation.y=rotation;box(ghost,'PC ghost desk','#263b49',0,.58,0,1.45,1.16,.78);box(ghost,'PC ghost screen','#168fa5',0,1.43,-.2,.78,.72,.08,{emissive:'#168fa5'});box(ghost,'PC ghost chair','#4c5362',0,.46,.72,.58,.8,.55);ghost.traverse((o:THREE.Object3D)=>{const m=(o as THREE.Mesh).material;if(m){const list=Array.isArray(m)?m:[m];for(const a of list){a.transparent=true;a.opacity=.48;a.depthWrite=false}}});this.ghost=ghost;this.scene.add(ghost)}
  removeGhost(){if(this.ghost){this.scene.remove(this.ghost);this.ghost=null}}
  setCustomers(list:CustomerVisual[]){const ids=new Set(list.map(c=>c.id));for(const[id,obj]of this.customers)if(!ids.has(id)){this.scene.remove(obj);this.customers.delete(id)}for(const c of list){let root=this.customers.get(c.id);if(!root){root=this.makePerson(c.type,c.id);this.customers.set(c.id,root);this.scene.add(root)}root.position.set(c.x,0,c.z);root.rotation.y=c.look;root.position.y=Math.sin(c.phase)*.012;root.userData.walkPhase=c.phase;root.userData.motionState=c.state??'browse';const mood=root.userData.moodRing as THREE.Mesh|undefined;if(mood){const patience=Math.max(0,Math.min(100,c.patience??100));const color=patience>55?'#5ce6b2':patience>25?'#ffc66d':'#ff657d';(mood.material as THREE.MeshBasicMaterial).color.set(color);mood.visible=c.state==='queue'||c.state==='browse';mood.rotation.z=c.phase*.08}}}
  /** Procedural stylized-realistic humanoid with layered clothing, facial features and articulated limbs. */
  private makePerson(type:string,identity='guest'):THREE.Group{
    const root=new THREE.Group();const hash=[...identity].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)
    const palette=['#bd77ff','#e4b65f','#8995a7','#55d5c5','#6095bc','#e47777','#83b76c','#d48aa8','#6b9fe8','#d18b4d']
    const color=type==='kolektor'?'#bd77ff':type==='kaya'?'#e4b65f':type==='cuma lihat'?'#8995a7':type==='preferensi'?'#55d5c5':palette[hash%palette.length]
    const skin=['#d7b89b','#a97859','#f0c9a5','#8c604b'][Math.floor(hash/7)%4]
    const hair=['#20232d','#49352d','#b9a16e','#242b42','#d8dce2'][Math.floor(hash/13)%5]
    const shirtMat=mat(color,.62,.12),skinMat=mat(skin,.68,.02),dark=mat('#202733',.62,.18),hairMat=mat(hair,.82,.04)
    const add=(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1)=>{
      const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
    }
    const capsule=(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>add(parent,geo.capsule,material,x,y,z,sx,sy,sz)
    const sphere=(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1)=>add(parent,geo.sphere,material,x,y,z,sx,sy,sz)
    // Tailored torso, waist, collar and jacket panels.
    capsule(root,shirtMat,0,1.03,0,.245,.34,.18)
    const pelvis=add(root,geo.box,dark,0,.755,0,.34,.2,.27);pelvis.rotation.x=-.04
    capsule(root,mat('#dce6e7',.46,.04),0,1.305,-.012,.115,.055,.105)
    const jacketLine=box(root,'jacket center seam','#d8e8e8',0,1.02,-.184,.018,.42,.012,{roughness:.5});jacketLine.castShadow=false
    box(root,'jacket pocket',color,-.145,.98,-.18,.075,.105,.018,{metalness:.12,roughness:.52})
    const belt=box(root,'utility belt','#394955',0,.83,-.012,.32,.055,.285,{metalness:.5,roughness:.38});void belt
    box(root,'belt buckle','#d7b56c',0,.83,-.165,.075,.06,.018,{metalness:.75,roughness:.28})
    // Neck and head with ears, jaw, nose, eyes, irises and brows.
    capsule(root,skinMat,0,1.37,0,.075,.095,.075)
    sphere(root,skinMat,0,1.57,0,.165,.205,.15)
    sphere(root,skinMat,0,1.475,-.012,.135,.095,.14)
    for(const side of [-1,1]){
      sphere(root,skinMat,side*.164,1.565,0,.04,.065,.035)
      sphere(root,mat('#f4f4ed',.38),side*.061,1.585,-.132,.035,.024,.014)
      sphere(root,mat('#253443',.32),side*.061,1.585,-.145,.015,.018,.009)
      sphere(root,mat('#101b24',.25),side*.061,1.585,-.152,.007,.009,.005)
      const brow=box(root,'eyebrow',hair,side*.061,1.626,-.143,.062,.014,.018);brow.rotation.z=side*-.08
    }
    sphere(root,skinMat,0,1.555,-.157,.027,.035,.035)
    const hairCap=sphere(root,hairMat,0,1.68,.005,.178,.125,.16)
    // Layered hair silhouette and a subtle side fade.
    for(let i=0;i<4;i++){
      const lock=sphere(root,hairMat,(i-1.5)*.065,1.675-(i%2)*.025,-.085,.07,.095,.105);lock.rotation.z=(i-1.5)*-.12
    }
    sphere(root,hairMat,-.145,1.59,.015,.035,.095,.12);void hairCap
    // Shoulder pads and articulated arms, including forearms and hands.
    const armL=new THREE.Group();armL.position.set(-.285,1.23,0);const armR=new THREE.Group();armR.position.set(.285,1.23,0)
    for(const [arm,side] of [[armL,-1],[armR,1]] as const){
      sphere(arm,shirtMat,0,-.035,0,.125,.12,.13)
      capsule(arm,shirtMat,0,-.19,0,.085,.18,.085)
      const elbow=new THREE.Group();elbow.position.y=-.36;arm.add(elbow)
      sphere(elbow,skinMat,0,0,0,.073,.07,.073)
      capsule(elbow,mat(color,.58,.18),0,-.145,0,.07,.15,.072)
      const cuff=add(elbow,geo.cylinder,mat('#c3d5d7',.36,.55),0,-.27,0,.078,.035,.078);cuff.rotation.x=Math.PI/2
      sphere(elbow,skinMat,0,-.34,-.008,.064,.07,.055)
      for(let f=0;f<3;f++)capsule(elbow,skinMat,(f-1)*.027,-.39,-.01,.012,.035,.012)
      arm.userData.elbow=elbow;root.add(arm)
      const shoulderMark=box(root,'shoulder insignia',side<0?'#6be2d4':'#e5bd70',side*.29,1.24,-.09,.085,.055,.025,{emissive:side<0?'#1b756d':'#73521e'});shoulderMark.material.emissiveIntensity=.18
    }
    // Segmented legs and shoes; pivot points are animated while walking.
    const legs:THREE.Group[]=[]
    for(const x of [-.115,.115]){
      const leg=new THREE.Group();leg.position.set(x,.72,0)
      capsule(leg,dark,0,-.17,0,.095,.2,.095)
      sphere(leg,dark,0,-.37,0,.09,.09,.09)
      capsule(leg,mat('#303d49',.58,.14),0,-.55,0,.075,.2,.08)
      const shoe=add(leg,geo.box,mat('#d4dfe2',.38,.28),0,-.69,-.055,.17,.085,.28);shoe.rotation.x=.035
      box(leg,'shoe sole','#111b24',0,-.735,-.055,.175,.025,.285,{roughness:.72})
      box(leg,'shoe accent','#4bd6c7',0,-.67,-.19,.09,.018,.018,{emissive:'#1c8e84'})
      root.add(leg);legs.push(leg)
    }
    // Role-specific wearable details make NPC classes readable in the store.
    if(type==='kolektor'||hash%3===0){
      const pack=box(root,'collector backpack','#34495b',0,1.02,.205,.31,.39,.14,{metalness:.28,roughness:.62});
      box(root,'backpack clasp','#d6b66d',0,1.05,.282,.11,.07,.018,{metalness:.72})
      for(const x of [-.12,.12])box(root,'backpack strap','#647985',x,1.12,.13,.035,.28,.035,{roughness:.5})
      void pack
    }
    if(type==='kaya'||hash%4===0){
      const visor=box(root,'premium smart glasses','#183a43',0,1.585,-.151,.34,.065,.035,{emissive:'#1e8e88',metalness:.5,roughness:.22});visor.material.emissiveIntensity=.24
      for(const x of [-.105,.105])box(root,'visor lens','#79eee0',x,1.585,-.174,.085,.043,.012,{emissive:'#2aaba0',roughness:.2})
    }
    if(hash%5===0){const cap=add(root,geo.cylinder,mat('#e2aa55',.5,.22),0,1.755,0,.19,.035,.19);cap.rotation.x=.02}
    // Distinctive cyberpunk wearable kit: wrist terminals, luminous piping and an ear comm.
    for(const side of [-1,1]){
      const wrist=box(root,'wrist data terminal',side<0?'#4bd9d0':'#a878ff',side*.36,.99,-.015,.105,.055,.13,{emissive:side<0?'#1b8d86':'#57329a',metalness:.55,roughness:.28});wrist.material.emissiveIntensity=.42
      const piping=box(root,'jacket neon piping',side<0?'#48dcd1':'#9d75ff',side*.205,1.08,-.176,.018,.27,.014,{emissive:side<0?'#1a8e83':'#56318c'});piping.material.emissiveIntensity=.28
    }
    const commMaterial=mat('#79e9e4',.24,.48,'#2eaaa3');commMaterial.emissiveIntensity=.55
    add(root,geo.sphere,commMaterial,-.17,1.57,.005,.045,.045,.045)
    const badge=box(root,'jacket badge','#e9b95e',-.145,1.03,-.2,.065,.09,.025,{emissive:'#f1b347',metalness:.35});badge.material.emissiveIntensity=.2
    // Identity-specific silhouette details: shoulder shells, collar lights and a compact back module.
    const shoulderTone=hash%2?'#253b50':'#3b2c55'
    for(const side of [-1,1]){
      const pad=add(root,geo.sphere,mat(shoulderTone,.38,.42),side*.285,1.245,0,.145,.085,.16);pad.rotation.z=side*-.12
      const padGlow=box(root,'shoulder status light',side<0?'#55e9dc':'#b47aff',side*.29,1.27,-.135,.075,.018,.018,{emissive:side<0?'#1c9a90':'#6d3caf'});padGlow.material.emissiveIntensity=.42
    }
    if(hash%3===1){const hood=add(root,geo.sphere,mat('#202d3b',.8,.12),0,1.53,.095,.205,.22,.17);hood.scale.z=.82;void hood}
    if(hash%4===2){const satchel=box(root,'crossbody tech satchel','#263746',-.18,.91,.17,.19,.32,.12,{metalness:.36,roughness:.48});satchel.rotation.z=-.22;box(root,'satchel signal','#5ce8dc',-.18,.94,.105,.09,.025,.014,{emissive:'#258e86'})}
    const moodRing=new THREE.Mesh(new THREE.TorusGeometry(.19,.018,6,24),new THREE.MeshBasicMaterial({color:'#5ce6b2',transparent:true,opacity:.9}));moodRing.name='customer mood indicator';moodRing.position.set(0,2.03,0);moodRing.rotation.x=Math.PI/2;root.add(moodRing);root.userData.moodRing=moodRing;root.userData.rig={armL,armR,legs,phase:hash%100/10};return root
  }
  setArenaGuests(list:{id:string;x:number;z:number;rotation:number;phase:number}[]){const ids=new Set(list.map(x=>x.id));for(const[id,o]of this.guests)if(!ids.has(id)){this.scene.remove(o);this.guests.delete(id)}for(const p of list){let o=this.guests.get(p.id);if(!o){o=this.makePerson('kolektor',p.id);this.guests.set(p.id,o);this.scene.add(o)}o.position.set(p.x,.02+Math.sin(p.phase*4)*.02,p.z);o.rotation.y=p.rotation;o.scale.set(.78,.82,.78);o.userData.walkPhase=p.phase;o.userData.motionState='browse'}}
  updatePlayerAvatar(x:number,z:number,yaw:number,visible:boolean){if(!this.playerAvatar)return;this.playerAvatar.position.set(x,0,z);this.playerAvatar.rotation.y=yaw;this.playerAvatar.visible=visible}
  setInteriorVisible(visible:boolean){this.interiorGroup.visible=visible}
  setShopTheme(theme:ShopTheme){const palettes:Record<ShopTheme,{primary:string;secondary:string;emissive:string;accent:string}>={'neon-blue':{primary:'#56e8ff',secondary:'#a36bff',emissive:'#167b91',accent:'#4adfd3'},violet:{primary:'#bd78ff',secondary:'#4d9dff',emissive:'#6332a0',accent:'#9e69ff'},emerald:{primary:'#64f1c4',secondary:'#39b9a8',emissive:'#176f60',accent:'#40dca8'},amber:{primary:'#ffc66e',secondary:'#ff7d9c',emissive:'#8a5423',accent:'#e7a64b'}};const p=palettes[theme],sign=this.scene.userData.storeHoloSign as THREE.Group|undefined,rig=sign?.userData.holoSign as {ring:THREE.Mesh;inner:THREE.Mesh;core:THREE.Mesh}|undefined;if(rig){(rig.ring.material as THREE.MeshBasicMaterial).color.set(p.primary);(rig.inner.material as THREE.MeshBasicMaterial).color.set(p.secondary);(rig.core.material as THREE.MeshStandardMaterial).color.set(p.emissive);(rig.core.material as THREE.MeshStandardMaterial).emissive.set(p.primary)}this.scene.traverse((object:THREE.Object3D)=>{if(object.name==='store holo light'&&object instanceof THREE.PointLight)object.color.set(p.primary);if(object.name==='ceiling neon rail'&&object instanceof THREE.Mesh){const material=object.material as THREE.MeshStandardMaterial;material.color.set(object.position.x<0?p.accent:p.secondary);material.emissive.set(object.position.x<0?p.emissive:p.secondary)}if(object.name==='wall light'&&object instanceof THREE.Mesh){const material=object.material as THREE.MeshStandardMaterial;material.color.set(p.accent);material.emissive.set(p.emissive)}})}
  resolveCameraPosition(origin:THREE.Vector3,desired:THREE.Vector3):THREE.Vector3{const delta=desired.clone().sub(origin),distance=delta.length();if(distance<.001)return desired;this.cameraRaycaster.set(origin,delta.normalize());this.cameraRaycaster.near=.18;this.cameraRaycaster.far=distance;const ignored=new Set<THREE.Object3D>([...(this.playerAvatar?[this.playerAvatar]:[]),...this.cityResidents,...(!this.interiorGroup.visible?[this.interiorGroup]:[])]);const hits=this.cameraRaycaster.intersectObjects(this.scene.children,true);const hit=hits.find((item:THREE.Intersection<THREE.Object3D>)=>{let node:THREE.Object3D|null=item.object;while(node){if(ignored.has(node))return false;node=node.parent}return item.distance<distance});if(!hit)return desired;return origin.clone().addScaledVector(delta.normalize(),Math.max(.8,hit.distance-.22))}
  intersect(raycaster:THREE.Raycaster):{kind:string;id?:string}|null {const hits=raycaster.intersectObjects(this.interactables,true);for(const hit of hits){let o:THREE.Object3D|null=hit.object,inside=false;while(o){if(o===this.interiorGroup){inside=true;break}o=o.parent}if(inside&&!this.interiorGroup.visible)continue;o=hit.object;while(o){const data=o.userData.interact as {kind:string;id?:string}|undefined;if(data)return data;o=o.parent}}return null}
  update(dt:number,reducedMotion=false){this.clock+=dt;const daylight=.5+.5*Math.sin(this.clock*Math.PI/150-Math.PI/2),sky=new THREE.Color('#080b1c').lerp(new THREE.Color('#18344f'),daylight*.42);(this.scene.background as THREE.Color).copy(sky);(this.scene.fog as THREE.Fog).color.copy(sky);this.cityAmbient.intensity=1.05+daylight*.5;this.citySun.intensity=.72+daylight*1.25
    if(!reducedMotion){for(const material of this.holographicMaterials)material.uniforms.uTime.value=this.clock;for(const holo of this.ambientHolograms){holo.ring.rotation.z=this.clock*.42+holo.phase;holo.ring.scale.setScalar(1+Math.sin(this.clock*1.8+holo.phase)*.045);holo.core.rotation.y=this.clock*.72+holo.phase;holo.core.rotation.x=Math.sin(this.clock*1.1+holo.phase)*.12;holo.core.position.y=.12+Math.sin(this.clock*1.65+holo.phase)*.055}}
    if(reducedMotion){this.duelParticles.clear();this.clearDuelImpact();this.duelEffectElapsed=0;this.duelCameraShake=0;this.duelCameraShot=null;this.duelCamera.position.lerp(this.duelCameraHome,Math.min(1,dt*8));this.duelCamera.lookAt(0,.4,0)}else this.duelParticles.update(dt)
    if(!reducedMotion&&this.duelCameraShot){const shot=this.duelCameraShot;shot.elapsed+=dt;const t=Math.min(1,shot.elapsed/shot.duration);const ease=t<.22?(.5-Math.cos(Math.PI*t/.22)*.5)*.32:t>.76?.32+.68*(.5-.5*Math.cos(Math.PI*(t-.76)/.24)):.32+((t-.22)/.54)*.68;const blend=Math.max(0,Math.min(1,ease));this.duelCamera.position.copy(shot.from).lerp(shot.to,blend);const look=shot.lookFrom.clone().lerp(shot.lookTo,blend);this.duelCamera.lookAt(look);if(t>=1)this.duelCameraShot=null}
    else if(!reducedMotion&&this.duelCameraShake>0){this.duelCameraShake=Math.max(0,this.duelCameraShake-dt);const k=this.duelCameraShake/.28;this.duelCamera.position.set(this.duelCameraHome.x+(Math.random()-.5)*k*.16,this.duelCameraHome.y+(Math.random()-.5)*k*.12,this.duelCameraHome.z);this.duelCamera.lookAt(0,.4,0)}else if(!this.duelCameraShot&&this.duelCameraShake<=0){this.duelCamera.position.lerp(this.duelCameraHome,Math.min(1,dt*5));this.duelCamera.lookAt(0,.4,0)}
    if(reducedMotion){
      if(this.packRevealGroup){this.revealElapsed+=dt;if(this.revealElapsed>.75)this.clearPackReveal()}
      if(this.duelAttackAnimation){const a=this.duelAttackAnimation;const unit=this.duelUnits.find(x=>x.userData.duelUid===a.attacker);if(unit)unit.position.copy(a.from);const actor=this.duelActors[a.actorIndex];if(actor){actor.position.copy(a.actorFrom);actor.rotation.z=0}this.duelAttackAnimation=null}
      return
    }
    for(const card of this.deckForgeCards){
      const base=card.userData.deckForgeBaseY as number
      const selected=!!card.userData.deckForgeSelected
      const phase=(card.userData.deckForgeKey as string||'').length*.13
      const lift=selected ? 0.13+Math.sin(this.clock*4+phase)*.018:0
      card.position.y=base+lift
      const target=selected ? 0.72 : (card.userData.deckForge?.role==='collection' ? 0.68 : 0.53)
      const scale=card.scale.x+(target-card.scale.x)*Math.min(1,dt*12)
      card.scale.setScalar(scale)
      if(selected)card.rotation.z=Math.sin(this.clock*2.5+phase)*.025
      else card.rotation.z+=(0-card.rotation.z)*Math.min(1,dt*8)
      const baseYaw=card.userData.deckForgeBaseRotationY as number??0
      const flipTarget=card.userData.deckForgeInspect?baseYaw+Math.PI:baseYaw
      card.rotation.y+=(flipTarget-card.rotation.y)*Math.min(1,dt*7)
    }
    const forge=this.deckForgeStation;if(forge){const ring=forge.userData.holoRing as THREE.Object3D|undefined;const orb=forge.userData.holoOrb as THREE.Object3D|undefined;if(ring){ring.rotation.z+=dt*.55;ring.scale.setScalar(1+Math.sin(this.clock*2)*.035)}if(orb){orb.rotation.y+=dt*.9;orb.rotation.x+=dt*.4;orb.position.y=2.52+Math.sin(this.clock*2.2)*.045}}
    if(this.packRevealGroup){this.revealElapsed+=dt;const t=this.revealElapsed;for(const obj of this.revealObjects){if(obj.userData.isRevealPack){const k=Math.min(1,t/.48);obj.rotation.y=Math.sin(t*8)*.22*(1-k)+Math.min(1,t/.5)*Math.PI*.72;obj.rotation.x=Math.sin(t*5)*.12;obj.position.y=.22+Math.sin(Math.min(1,t/.48)*Math.PI)*.27;const tear=Math.max(0,Math.min(1,(t-.36)/.28));obj.scale.setScalar(1.25*(1-tear*.72))}else{const delay=(obj.userData.revealIndex as number)*.17;const k=Math.max(0,Math.min(1,(t-.38-delay)/.62));const eased=1-Math.pow(1-k,3);const index=obj.userData.revealIndex as number;obj.scale.setScalar(.9*eased);obj.position.x=(obj.userData.revealTargetX as number)*eased;obj.position.y=(obj.userData.revealBaseY as number)+eased*(.12+Math.sin(t*3+index)*.025);obj.rotation.y=(1-eased)*Math.PI*1.7+Math.sin(t*2+index)*.055;obj.rotation.x=-.08+Math.sin(t*2.5)*.025;obj.rotation.z=Math.sin(t*2+index)*.018}}if(this.revealBurst){const attr=this.revealBurst.geometry.getAttribute('position') as THREE.BufferAttribute;for(let i=0;i<this.revealBurstVelocities.length;i++){const v=this.revealBurstVelocities[i];attr.setXYZ(i,v.x*t,Math.max(-.2,v.y*t-.8*t*t),v.z*t)}attr.needsUpdate=true;(this.revealBurst.material as THREE.PointsMaterial).opacity=Math.max(0,1-t/1.8)}if(t>7)this.clearPackReveal()}
    for(const unit of this.duelUnits){const seed=unit.userData.floatSeed as number;const home=unit.userData.homePosition as THREE.Vector3|undefined;unit.position.y=(home?.y??.64)+Math.sin(this.clock*2.3+seed)*.045;unit.rotation.y+=dt*.18}
    if(this.duelAttackAnimation){
      const a=this.duelAttackAnimation;a.elapsed+=dt;const t=Math.min(1,a.elapsed/a.duration);const unit=this.duelUnits.find(x=>x.userData.duelUid===a.attacker)
      // Wind-up (0-.2), forward strike (.2-.58), recoil and return (.58-1).
      const strike=t<.2?0:t<.58?(t-.2)/.38:1-(t-.58)/.42
      const eased=strike<.5?2*strike*strike:1-Math.pow(-2*strike+2,2)/2
      if(unit){unit.position.copy(a.from).lerp(a.to,Math.max(0,eased));unit.position.y+=Math.sin(Math.PI*Math.max(0,Math.min(1,strike)))*.16;unit.rotation.x=.3*Math.sin(Math.PI*Math.max(0,Math.min(1,strike)));unit.rotation.z=(a.side*.08)*Math.sin(Math.PI*Math.max(0,Math.min(1,strike)))}
      const actor=this.duelActors[a.actorIndex];if(actor){actor.position.copy(a.actorFrom);actor.position.x+=(-a.side)*.58*Math.max(0,eased);actor.rotation.z=.06*Math.sin(Math.PI*Math.max(0,Math.min(1,strike)))}
      if(this.duelImpact){const impactT=Math.max(0,Math.min(1,(t-.28)/.5));this.duelImpact.scale.setScalar(.25+impactT*2.8);for(const child of this.duelImpact.children){const material=(child as THREE.Mesh).material as THREE.MeshBasicMaterial;material.opacity=Math.max(0,1-impactT);child.rotation.z+=dt*3.5}}
      if(t>=1){if(unit){unit.position.copy(a.from);unit.rotation.set(0,0,0)}if(actor){actor.position.copy(a.actorFrom);actor.rotation.z=0}this.duelAttackAnimation=null;this.clearDuelImpact()}
    }
    if(this.duelEffectElapsed>0&&!this.duelAttackAnimation&&this.duelImpact){this.duelEffectElapsed+=dt;const t=Math.min(1,this.duelEffectElapsed/1.25);this.duelImpact.scale.setScalar(.35+2.1*(1-Math.pow(1-t,2)));this.duelImpact.rotation.y+=dt*.75;for(const child of this.duelImpact.children){const material=(child as THREE.Mesh).material as THREE.MeshBasicMaterial;if(material.transparent)material.opacity=Math.max(0,(child.userData.baseOpacity as number??.8)*(1-t))}if(t>=1)this.clearDuelImpact()}
    for(const g of [...this.guests.values(),...this.customers.values(),...this.duelActors,...this.cityResidents,...(this.playerAvatar?[this.playerAvatar]:[])]){const rig=g.userData.rig as {armL:THREE.Group;armR:THREE.Group;legs:THREE.Group[];phase:number}|undefined;if(!rig)continue;const state=g.userData.motionState as string|undefined;const phase=this.clock*5+rig.phase+g.position.x;const stride=Math.sin(phase);const walking=!state||state==='enter'||state==='leave';const browsing=state==='browse';const queued=state==='queue';const atPc=state==='pc';const walk=walking?1:0;const idleWave=Math.sin(this.clock*2.1+rig.phase);rig.armL.rotation.x=stride*.3*walk+(browsing?-.72+idleWave*.12:queued?-.3:atPc?-.9+idleWave*.08:0);rig.armR.rotation.x=-stride*.3*walk+(browsing?-.18:queued?-.58:atPc?-.72-idleWave*.08:0);rig.armL.rotation.z=-.035+(browsing?-.12:0)+(atPc?-.08:0);rig.armR.rotation.z=.035+(queued?.08:0)+(atPc?.08:0);rig.legs[0].rotation.x=-stride*.24*walk;rig.legs[1].rotation.x=stride*.24*walk;const leftElbow=rig.armL.userData.elbow as THREE.Group|undefined;const rightElbow=rig.armR.userData.elbow as THREE.Group|undefined;if(leftElbow)leftElbow.rotation.x=queued?-.62:-.12+Math.max(0,stride)*.16*walk;if(rightElbow)rightElbow.rotation.x=browsing?-.45:queued?-.5:atPc?-.82:-.12+Math.max(0,-stride)*.16*walk;const torsoBob=state==='queue'?Math.sin(this.clock*2+rig.phase)*.008:state==='browse'?Math.sin(this.clock*1.7+rig.phase)*.012:atPc?Math.sin(this.clock*3+rig.phase)*.018:Math.sin(this.clock*1.7+rig.phase)*.012;g.position.y=torsoBob;const mood=g.userData.moodRing as THREE.Mesh|undefined;if(mood){mood.position.y=2.03+Math.sin(this.clock*2.2+rig.phase)*.035;mood.rotation.z=this.clock*.25+rig.phase*.1}}
    this.cityTraffic.forEach(car=>{car.root.position.z=8+((this.clock*car.speed+car.offset)%33);car.root.position.x=car.lane+Math.sin(this.clock*.7+car.offset)*.08});this.cityDrones.forEach((drone,i)=>{drone.rotation.y=this.clock*(.4+i*.12);drone.position.y=4.1+Math.sin(this.clock*1.5+i*2)*.22;drone.position.x=-5+i*5+Math.sin(this.clock*.5+i)*.5});const weatherPhase=Math.floor(this.clock/180)%3;if(this.weatherLines&&this.weatherPositions){this.weatherLines.visible=weatherPhase!==0;(this.weatherLines.material as THREE.LineBasicMaterial).color.set(weatherPhase===1?'#56e8ff':'#bd78ff');for(let i=0;i<this.weatherPositions.length;i+=6){let y=this.weatherPositions[i+1]-dt*(weatherPhase===1?8:5);if(y<0){this.weatherPositions[i]=-22+Math.random()*44;y=7+Math.random()*5;this.weatherPositions[i+2]=7+Math.random()*35;this.weatherPositions[i+3]=this.weatherPositions[i]+.02;this.weatherPositions[i+5]=this.weatherPositions[i+2]}this.weatherPositions[i+1]=y;this.weatherPositions[i+4]=y-.55}this.weatherLines.geometry.attributes.position.needsUpdate=true;}
    this.cityResidents.forEach((resident,i)=>{const route=resident.userData.cityRoute as {x:number;z:number;amplitude:number;speed:number;phase:number}|undefined;if(route){const t=this.clock*route.speed+route.phase;resident.position.x=route.x+Math.sin(t*.62)*.22;resident.position.z=route.z+Math.sin(t)*route.amplitude;resident.rotation.y=Math.cos(t)>=0?0:Math.PI}const marker=resident.userData.questMarker as THREE.Mesh|undefined;if(marker){marker.rotation.y=this.clock*1.8+i;marker.position.y=1.98+Math.sin(this.clock*2.2+i)*.055}})
    this.interiorGroup.traverse((object:THREE.Object3D)=>{if(object.name==='interior terminal screen')object.rotation.y=Math.sin(this.clock*1.5)*.025;if(object.name==='interior portal core'){const material=(object as THREE.Mesh).material as THREE.MeshStandardMaterial;material.emissiveIntensity=.55+Math.sin(this.clock*2.3)*.18}const holo=(object as THREE.Mesh).userData?.holo as THREE.Mesh|undefined;if(holo){holo.rotation.y=this.clock*.8;holo.position.y=1.45+Math.sin(this.clock*1.7)*.09}if(object.name==='championship trophy display'&&object.visible){const seed=Number(object.userData.floatSeed??0);object.rotation.y=Math.sin(this.clock*.45+seed)*.08;const gem=object.getObjectByName('trophy gem');if(gem){gem.rotation.y=this.clock*.8+seed;gem.position.y=1.12+Math.sin(this.clock*1.8+seed)*.035}}})
    if(this.championshipArenaRing){this.championshipArenaRing.rotation.z=this.clock*.18;this.championshipArenaRing.scale.setScalar(1+Math.sin(this.clock*1.4)*.025)}
    this.championshipArenaLights.forEach((light,i)=>{light.intensity=14+Math.sin(this.clock*1.9+i*1.7)*4;light.position.x=(i<2?-4.2:4.2)+Math.sin(this.clock*.32+i)*.32})
    this.cityVehicles.forEach((vehicle,i)=>{const base=11+i*10;vehicle.position.z=10+((this.clock*(i===1?1.35:.82)+base-10)%29);vehicle.position.y=.43+Math.sin(this.clock*3+i)*.045;vehicle.rotation.y=i===1?Math.PI:0})
    const storeSign=this.scene.userData.storeHoloSign as THREE.Group|undefined;const signRig=storeSign?.userData.holoSign as {ring:THREE.Mesh;inner:THREE.Mesh;core:THREE.Mesh}|undefined;if(signRig){signRig.ring.rotation.z=this.clock*.22;signRig.inner.rotation.z=-this.clock*.34;signRig.core.position.y=.06+Math.sin(this.clock*1.7)*.025}const cityBeacon=this.scene.userData.cityBeacon as THREE.Mesh|undefined;if(cityBeacon){cityBeacon.rotation.y=this.clock*.34;cityBeacon.position.y=2.1+Math.sin(this.clock*1.3)*.16}}
  dispose(){
    this.clearDuelImpact();this.duelCameraShot=null;this.duelAttackAnimation=null
    this.clearPackReveal(); this.removeGhost()
    const geometries=new Set<THREE.BufferGeometry>(), materials=new Set<THREE.Material>(), textures=new Set<THREE.Texture>()
    for(const scene of [this.scene,this.duelScene]) scene.traverse((object:THREE.Object3D)=>{
      const mesh=object as THREE.Mesh
      if(mesh.geometry) geometries.add(mesh.geometry)
      if(mesh.material){for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
        materials.add(material)
        for(const value of Object.values(material)) if(value instanceof THREE.Texture) textures.add(value)
      }}
    })
    for(const texture of textures) texture.dispose()
    for(const material of materials) material.dispose()
    for(const geometry of geometries) geometry.dispose()
    this.furniture.clear();this.customers.clear();this.guests.clear();this.cityResidents.length=0;this.cityVehicles.length=0;this.playerAvatar=null;this.duelActors.length=0;this.duelCards.length=0;this.duelUnits.length=0
  }
}
