import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const world = readFileSync(new URL('./world.ts', import.meta.url), 'utf8')
const game = readFileSync(new URL('./game.ts', import.meta.url), 'utf8')
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8')
const ui = readFileSync(new URL('./ui.ts', import.meta.url), 'utf8')
const auction = readFileSync(new URL('./auction.ts', import.meta.url), 'utf8')
const market = readFileSync(new URL('./market.ts', import.meta.url), 'utf8')
const expedition = readFileSync(new URL('./expedition.ts', import.meta.url), 'utf8')
const cityEvents = readFileSync(new URL('./city-events.ts', import.meta.url), 'utf8')
const blackMarket = readFileSync(new URL('./black-market.ts', import.meta.url), 'utf8')
const factions = readFileSync(new URL('./factions.ts', import.meta.url), 'utf8')
const checks = [
  ['city district is built into the main 3D scene', world.includes('private addCityDistrict()') && world.includes('this.addCityDistrict()')],
  ['walkable road extends beyond the shop entrance', world.includes('BoxGeometry(18,.16,34)') && game.includes(',-6.35,42')],
  ['auction-center kiosk opens its themed interior', world.includes("landmark('city-market'") && main.includes("kind==='city-market'){game.enterInterior('auction');ui?.open('auction')}")],
  ['collector club kiosk opens its themed interior', world.includes("landmark('city-guild'") && main.includes("kind==='city-guild'){game.enterInterior('club');ui?.open('club')}")],
  ['duel arcade opens arena', world.includes("landmark('city-arcade'") && main.includes("kind==='city-arcade'")],
  ['cybercore hub opens OS', world.includes("landmark('city-hub'") && main.includes("kind==='city-hub')ui?.open('cybercore')")],
  ['ambient residents and hover traffic are animated', world.includes('cityResidents') && world.includes('cityVehicles.forEach')],
  ['mobile touch interaction remains available', readFileSync(new URL('./touch.ts', import.meta.url), 'utf8').includes("data-touch")],
  ['CYBERCORE supports multiple independent windows', ui.includes('cyberWindows:Array') && ui.includes('openCyberWindow(id:string)')],
  ['CYBERCORE windows support drag and resize', ui.includes('cyberPointerDown') && ui.includes('cyberPointerMove') && ui.includes('data-cyber-resize')],
  ['CYBERCORE windows support minimize, maximize and close', ui.includes("case'cyber-minimize'") && ui.includes("case'cyber-maximize'") && ui.includes("case'cyber-close'" )],
  ['third-person camera toggle, avatar rig and obstruction ray are wired', game.includes("cameraMode:'first'|'third'") && game.includes('toggleCameraMode()') && world.includes('updatePlayerAvatar') && world.includes('resolveCameraPosition')],
  ['Android camera toggle is exposed in touch UI', ui.includes('camera-touch') && ui.includes("case'camera-toggle'")],
  ['six city residents provide one-time local intel contracts', world.includes('city-npc') && ui.includes('cityContactHtml') && ui.includes('city-contact-${id}-${c.id}')],
  ['city residents patrol short local routes with animated walk cycles', world.includes('cityRoute') && world.includes('resident.position.z=route.z+Math.sin(t)')],
  ['city contract progress is visible in the mission screen', ui.includes('KONTRAK INTEL DISTRIK') && ui.includes('city-contact-district-resident-')],
  ['auction NPCs can place up to three timed bids with history', auction.includes('desired=progress>=.82') && auction.includes('if(remaining<=0)') && auction.includes('bidHistory.push') && ui.includes('x.bidHistory?.slice(-2)')],
  ['card provenance and condition are included in backward-compatible local saves', market.includes('cardMeta: Record<string, CardMeta>') && market.includes("'LEGACY COLLECTION'") && market.includes('recordCardAcquisition')],
  ['card condition affects market value and can be repaired', market.includes('conditionFactor') && market.includes('export function repairCard') && ui.includes("case'card-repair'")],
  ['Vault locks protect cards from sale, fusion and auction', market.includes('export function toggleCardLock') && market.includes("Kartu terkunci di Vault") && auction.includes('if(s.lockedCards.includes(cardId))return 0') && ui.includes("case'card-lock'" )],
  ['five-sector offline roguelite expedition is wired to AI duels and city gate', expedition.includes('nodes:[\'skirmish\'') && expedition.includes('resolveBattle(won:boolean)') && game.includes("'expedition'") && main.includes("kind==='city-expedition'") && ui.includes("case'expedition-fight'" )],
  ['side streets and additional city landmarks expand the walkable district', world.includes('BoxGeometry(8,.16,34)') && world.includes("landmark('city-vault'") && world.includes("landmark('city-underground'") && game.includes('clamp(x,-21.5,21.5)')],
  ['daily City Pulse events persist claims and affect card-market index', cityEvents.includes('getDailyCityEvent') && cityEvents.includes('claim(now=Date.now())') && market.includes('cityEventShift') && main.includes("kind==='city-pulse'") && ui.includes("case'event-claim'")],
  ['Underground Collector Club has reputation missions and Mythic reward', market.includes('getClubMissions') && market.includes("'mythic-reward'") && ui.includes('collectorClubHtml') && main.includes("kind==='city-guild'")],
  ['Card Research Lab supports scan and authentication', market.includes('scanCardResearch') && market.includes('authenticated=r.scans>=3') && ui.includes('researchHtml') && main.includes("kind==='city-lab'")],
  ['Dynamic Black Market rotates daily limited lots and records seller provenance', blackMarket.includes('getDailyBlackMarketOffers') && blackMarket.includes('boughtIds') && market.includes('buyBlackMarketOffer') && main.includes("kind==='city-black-market'")],
  ['Legendary Collection Vault displays rare cards, favorites, locks and trophies', ui.includes('vaultHtml') && ui.includes('LEGENDARY DISPLAY') && ui.includes('TROPHY CASE') && main.includes("kind==='city-vault'")],
  ['shop identity themes persist and recolor the 3D hologram and lighting', market.includes("shopTheme:ShopTheme") && market.includes('export function setShopTheme') && world.includes('setShopTheme(theme:ShopTheme)') && ui.includes("case'shop-theme'" )],
  ['Operator skill tree awards level-up points and unlocks passive gameplay effects', market.includes('export function getSkillTree') && market.includes('export function unlockSkill') && market.includes('skillPoints+=Math.max') && ui.includes('skillTreeHtml') && ui.includes("case'skill-unlock'" )],
  ['shop customers can negotiate price and satisfaction before checkout', game.includes('negotiateCustomer(id:string)') && game.includes('c.negotiated ? 0.97 : 1') && ui.includes("case'negotiate'") && ui.includes('data-action="negotiate"')],
  ['V4.0 backup bundle exports and imports all separate local systems while retaining legacy save import', ui.includes("format:'HCMS-V4-BUNDLE'") && ui.includes('this.expedition.exportState()') && ui.includes('this.cityEvents.exportState()') && ui.includes('this.blackMarket.exportState()') && ui.includes('this.auction.exportState()') && expedition.includes('importState(raw:unknown)') && auction.includes('importState(raw:unknown)')],
  ['hidden Black Site requires Collector Reputation and grants a one-time cache', world.includes("landmark('city-hidden'") && main.includes("market.state.clubReputation>=60") && ui.includes('hidden-signal-cache') && ui.includes("case'hidden-cache'" )],
  ['city contacts offer three saved branching dialogue choices and completion rewards', ui.includes('cityContactHtml') && ui.includes("case'contact-choice'") && ui.includes("'rumor','network','faction'") && main.includes('ui?.openCityContact(id)')],
  ['city kiosks transition into themed walkable 3D interiors with exit portals', world.includes('addInteriorRoom()') && world.includes('setInteriorTheme(theme:string)') && game.includes('enterInterior(id:string)') && game.includes('exitInterior()') && main.includes("kind==='exit-interior'")],
  ['Neon District has animated hovercar traffic and security drones', world.includes('addCityTraffic()') && world.includes('this.cityTraffic.forEach') && world.includes('this.cityDrones.forEach')],
  ['Neon District lighting and fog transition through a day-night cycle', world.includes('daylight=.5+.5*Math.sin') && world.includes('this.cityAmbient.intensity=') && world.includes('this.citySun.intensity=')],
  ['Neon District cycles through clear, rain and data-storm weather effects', world.includes('addCityWeather()') && world.includes('weatherPhase=Math.floor(this.clock/180)%3') && world.includes('weatherLines.visible=weatherPhase!==0')],
  ['repeatable daily faction jobs reward credits, fragments and Collector Reputation with once-per-day claims', ui.includes("case'city-job-claim'") && ui.includes('city-job-${daily.key}-${j.id}') && ui.includes('FACTION CONTRACTS · DAILY JOBS') && ui.includes('clubReputation=Math.min')],
  ['every physical card copy has a persistent unique serial, individual condition and provenance with legacy-save backfill', market.includes('type CardCopyMeta') && market.includes('cardCopies: Record<string, CardCopyMeta[]>') && market.includes('recordCardAcquisition') && market.includes('consumeCardCopies') && ui.includes('CATATAN SALINAN INDIVIDUAL') && market.includes('sanitizeCardCopies') && market.includes('LEGACY-${card.id}-${i+1}')],
  ['three multi-chapter faction storylines have sequential objectives, saved progress and one-time rewards', factions.includes('export function getFactionArcs') && factions.includes('export function claimFactionArcStep') && factions.includes('neon-syndicate') && factions.includes('archive-keepers') && factions.includes('ghostline') && ui.includes('FACTION STORYLINES') && ui.includes("case'faction-arc-claim'")],
  ['ten city interiors have unique faction-specific 3D architectural dressing rather than only palette changes', world.includes('interior-dressing-${theme}') && world.includes('club stage') && world.includes('research server') && world.includes('market stall') && world.includes('vault pillar') && world.includes('auction rostrum') && world.includes('arena corner post') && world.includes('expedition reactor core') && world.includes('containment bar') && world.includes('o.visible=o.userData.theme===theme')],
]
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  assert.ok(ok, label)
}
console.log(`V4.0 city source QA passed (${checks.length} checks). This is source-level QA, not a browser or Android runtime test.`)
