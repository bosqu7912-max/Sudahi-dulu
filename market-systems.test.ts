import { describe, expect, it } from 'vitest'
import { defaultMarketState, parseMarketSave, buyFurniture, buyWholesale, restockShelf, placeFurniture, buyPersonalPack, openPack, adjustDeckCard, deckValid, addDeck, MISSION_DEFS, MarketStore, MARKET_SAVE_KEY, awardCardXp, getCardProgress, upgradeCard, evolveCard, fuseCard, craftEvolutionCrystal, hireStaff, fireStaff, payPayroll, upgradeBusiness, setBusinessMarkup, retailPrice, businessSalesBonus, getCardMarketQuote, sellCardToMarket, buyCardFromMarket, repairCard, toggleCardLock, toggleCardFavorite, scanCardResearch, claimClubMission, buyBlackMarketOffer, setShopTheme, getSkillTree, unlockSkill, getLeagueProgress, claimLeagueReward, isLeagueTierUnlocked, syncLeagueMilestones, LEAGUE_TIERS } from '../market'
import { createDuel, playCard, beginBattle, attack, endTurn, aiTakeTurn } from '../duel'
import { PACKS, rollCard, CARD_BY_ID, CARDS, RARITIES } from '../cards'
import { NPC_ROSTER, buildNpcDeck } from '../expansion'

describe('connected market systems',()=>{

  it('adds persistent cyber-cafe operations to legacy saves with safe defaults',()=>{const legacy={...defaultMarketState(),operations:undefined};const loaded=parseMarketSave(JSON.stringify(legacy));expect(loaded.operations.booths).toHaveLength(4);expect(loaded.operations.phase).toBe('morning');expect(loaded.operations.booths[0].health).toBe(100)})

  it('starts without free display shelves or battle tables and buys then places them',()=>{const s=defaultMarketState();expect(s.furniture).toHaveLength(0);expect(buyFurniture(s,'rack').ok).toBe(true);expect(s.inventory.rack).toBe(1);expect(placeFurniture(s,'rack',0,-2).ok).toBe(true);expect(s.furniture[0].kind).toBe('rack');expect(s.inventory.rack).toBe(0)})
  it('separates wholesale warehouse stock from rack stock',()=>{const s=defaultMarketState();buyFurniture(s,'rack');placeFurniture(s,'rack',0,-2);expect(buyWholesale(s,'starter',5).ok).toBe(true);expect(s.warehouse.starter).toBe(5);const r=s.furniture[0];expect(restockShelf(s,r.id,'starter',3).ok).toBe(true);expect(s.warehouse.starter).toBe(2);expect(r.stock.starter).toBe(3)})
  it('keeps pack purchase separate from opening and persists the actual random cards',()=>{const s=defaultMarketState();buyPersonalPack(s,'starter');expect(s.packs.starter).toBe(1);const got=openPack(s,'starter',()=>0.02);expect(got.ok).toBe(true);expect(got.cards).toHaveLength(3);expect(s.packs.starter).toBe(0);for(const id of got.cards)expect(s.collection[id]).toBeGreaterThan(0)})
  it('enforces deck size and owned-copy limits',()=>{const s=defaultMarketState();const deck=s.decks[0];expect(deckValid(deck.cards,s.collection)).toBe(true);expect(adjustDeckCard(s,deck.id,'cyber-agent',1).ok).toBe(false);expect(adjustDeckCard(s,deck.id,'ghost-hacker',1).ok).toBe(false)})
  it('migrates v1 save and rejects corrupt data safely',()=>{const migrated=parseMarketSave(JSON.stringify({version:1,money:70}));expect(migrated.cash).toBe(70);expect(migrated.version).toBe(3);expect(parseMarketSave('{bad').cash).toBe(480)})
  it('tracks daily and weekly mission activity from real gameplay actions',()=>{const s=defaultMarketState();buyFurniture(s,'rack');placeFurniture(s,'rack',0,-2);buyWholesale(s,'starter',5);restockShelf(s,s.furniture[0].id,'starter',3);buyPersonalPack(s,'starter');openPack(s,'starter',()=>0.02);addDeck(s);expect(s.activity.daily.restocks).toBe(3);expect(s.activity.weekly.restocks).toBe(3);expect(s.activity.daily.packs).toBe(1);expect(s.activity.weekly.packs).toBe(1);expect(s.activity.daily.decks).toBe(1);expect(s.activity.weekly.decks).toBe(1)})
  it('provides separate daily, weekly, and permanent mission groups',()=>{expect(MISSION_DEFS.filter(m=>m.period==='daily').length).toBeGreaterThanOrEqual(5);expect(MISSION_DEFS.filter(m=>m.period==='weekly').length).toBeGreaterThanOrEqual(5);expect(MISSION_DEFS.filter(m=>m.period==='ever').length).toBeGreaterThanOrEqual(10)})
  it('loads older version-2 saves with safe defaults for new mission counters',()=>{const s=defaultMarketState();const raw=JSON.stringify({...s,activity:{...s.activity,daily:{key:s.activity.daily.key,sales:2,packs:1,wins:0},weekly:{key:s.activity.weekly.key,sales:4,packs:2,wins:1,rentals:30}}});const loaded=parseMarketSave(raw);expect(loaded.activity.daily.restocks).toBe(0);expect(loaded.activity.weekly.rareCards).toBe(0);expect(loaded.activity.daily.sales).toBe(2)})
  it('loads V2.4 saves with an empty campaign completion list and preserves V2.5 campaign progress',()=>{const s=defaultMarketState();const legacy={...s,stats:{...s.stats,wins:3},activity:{...s.activity,campaignCompleted:undefined,rankedWins:undefined,rankedLosses:undefined}};const oldLoaded=parseMarketSave(JSON.stringify(legacy));expect(oldLoaded.activity.campaignCompleted).toEqual([]);expect(oldLoaded.activity.rankedWins).toBe(3);expect(oldLoaded.activity.rankedLosses).toBe(0);s.activity.campaignCompleted=['1','2','10'];expect(parseMarketSave(JSON.stringify(s)).activity.campaignCompleted).toEqual(['1','2','10']);s.activity.rankedWins=4;s.activity.rankedLosses=2;const ranked=parseMarketSave(JSON.stringify(s));expect(ranked.activity.rankedWins).toBe(4);expect(ranked.activity.rankedLosses).toBe(2)})
  it('rotates expired daily and weekly mission counters when loading a save',()=>{const s=defaultMarketState();s.activity.daily={...s.activity.daily,key:'2000-1-1',sales:9,packs:4,wins:3,restocks:8,decks:2,rareCards:2};s.activity.weekly={...s.activity.weekly,key:'2000-1-3',sales:20,packs:8,wins:5,rentals:200,restocks:25,decks:3,rareCards:5};const mem=new Map<string,string>([[MARKET_SAVE_KEY,JSON.stringify(s)]]);const store=new MarketStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v)}});expect(store.state.activity.daily.sales).toBe(0);expect(store.state.activity.weekly.wins).toBe(0)})
  it('protects card copies used by every saved deck, not only the active deck',()=>{const s=defaultMarketState();s.collection['cyber-agent']=2;s.decks.push({id:'deck-extra',name:'Deck Cadangan',cards:['cyber-agent']});expect(sellCardToMarket(s,'cyber-agent').ok).toBe(false);expect(s.collection['cyber-agent']).toBe(2)})
  it('keeps the transaction history bounded after card-market sales',()=>{const s=defaultMarketState();s.collection['ghost-hacker']=40;for(let i=0;i<40;i++)sellCardToMarket(s,'ghost-hacker');expect(s.stats.history.length).toBeLessThanOrEqual(30)})
  it('recovers a corrupt primary save from a valid backup without losing cash',()=>{const backup=JSON.stringify({...defaultMarketState(),cash:9876});const mem=new Map<string,string>([[MARKET_SAVE_KEY,'{broken'],['hackermarket.save.backup',backup]]);const store=new MarketStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v)}});expect(store.recoveredFromBackup).toBe(true);expect(store.state.cash).toBe(9876);expect(JSON.parse(mem.get(MARKET_SAVE_KEY)!).cash).toBe(9876)})
})
describe('duel referee',()=>{
  it('moves a used program to Graveyard and ends turns without losing field units',()=>{const d=createDuel(['system-override',...Array(8).fill('cyber-agent')],Array(8).fill('cyber-agent'), 'Test', 'Normal',()=>0.1);d.player.hand=['system-override'];d.player.energy=10;expect(playCard(d,0)).toBe(true);expect(d.player.graveyard).toContain('system-override');d.player.hand=['cyber-agent'];d.player.energy=10;playCard(d,0);const unit=d.player.field[0];expect(unit).toBeTruthy();beginBattle(d);attack(d,unit.uid);endTurn(d);expect(d.player.field).toContain(unit);expect(d.opponent.graveyard).toBeDefined()})
  it('runs an AI turn through the same zones and action rules',()=>{const d=createDuel(Array(3).fill(['cyber-agent','firewall-soldier']).flat(),Array(8).fill('cyber-agent'),'AI','Hard',()=>0.2);aiTakeTurn(d,'opponent');expect(d.turnSide).toBe('player');expect(d.opponent.deck.length+d.opponent.hand.length+d.opponent.graveyard.length+d.opponent.field.length+(d.opponent.trap?1:0)).toBeGreaterThan(0)})
  it('does not consume an attack when the selected target is invalid',()=>{const d=createDuel(Array(8).fill('cyber-agent'),Array(8).fill('cyber-agent'));d.player.field=[{uid:'test-unit',cardId:'cyber-agent',hp:3,atk:3,shield:0,attacked:false,locked:false}];d.phase='battle';expect(attack(d,'test-unit','missing-target','player')).toBe(false);expect(d.player.field[0].attacked).toBe(false)})
})

describe('NPC rival roster',()=>{
  it('provides 20 unique rivals with archetype-built legal decks',()=>{
    expect(NPC_ROSTER).toHaveLength(20)
    expect(new Set(NPC_ROSTER.map(n=>n.id)).size).toBe(20)
    expect(new Set(NPC_ROSTER.map(n=>n.archetype)).size).toBe(5)
    for(const npc of NPC_ROSTER){
      const deck=buildNpcDeck(npc)
      expect(deck).toHaveLength(20)
      expect(deck.every(id=>!!id)).toBe(true)
      expect(new Set(deck).size).toBeGreaterThan(8)
    }
  })
  it('builds stable decks for the same rival profile',()=>{
    const npc=NPC_ROSTER[0]
    expect(buildNpcDeck(npc)).toEqual(buildNpcDeck(npc))
  })
})


describe('themed pack expansion',()=>{
  it('activates 25 themed packs with valid rarity odds',()=>{
    const themed=PACKS.filter(pack=>pack.id.startsWith('theme-'))
    expect(themed).toHaveLength(25)
    for(const pack of themed){
      expect(Object.values(pack.odds).reduce((a,b)=>a+b,0)).toBe(100)
      expect(pack.count).toBeGreaterThan(0)
      expect(pack.theme).toBe(pack.id)
      for(const rarity of RARITIES){
        if(pack.odds[rarity]>0) expect(CARDS.some(card=>card.themeId===pack.id&&card.rarity===rarity)).toBe(true)
      }
    }
  })
  it('draws cards from the selected theme pool',()=>{
    const card=rollCard('theme-01',()=>0.001)
    expect(CARD_BY_ID[card.id].themeId).toBe('theme-01')
  })
})


describe('V2.6 card progression and crafting',()=>{
  it('migrates V2.5.1 saves with safe card progression and material defaults',()=>{
    const old=defaultMarketState() as any;delete old.cardProgress;delete old.materials;
    const loaded=parseMarketSave(JSON.stringify(old));
    expect(loaded.cardProgress).toEqual({});
    expect(loaded.materials.digitalFragments).toBe(18);
    expect(loaded.materials.evolutionCrystals).toBe(0);
  });
  it('awards card EXP from progression and levels cards without changing collection counts',()=>{
    const s=defaultMarketState();const before=s.collection['cyber-agent'];
    awardCardXp(s,['cyber-agent'],100);
    expect(getCardProgress(s,'cyber-agent').level).toBeGreaterThan(1);
    expect(s.collection['cyber-agent']).toBe(before);
  });
  it('trains a card by spending cash and fragments',()=>{
    const s=defaultMarketState();const before=s.cash;
    const result=upgradeCard(s,'cyber-agent');
    expect(result.ok).toBe(true);expect(s.cash).toBeLessThan(before);
    expect(getCardProgress(s,'cyber-agent').level).toBeGreaterThan(1);
  });
  it('crafts evolution crystals with explicit material and cash costs',()=>{
    const s=defaultMarketState();s.materials.digitalFragments=60;s.materials.cyberCores=2;
    const result=craftEvolutionCrystal(s);
    expect(result.ok).toBe(true);expect(s.materials.evolutionCrystals).toBe(1);
  });
  it('requires level and evolution materials before evolving a card',()=>{
    const s=defaultMarketState();s.cardProgress['cyber-agent']={level:5,xp:0,stage:0};
    s.materials.evolutionCrystals=1;s.materials.cyberCores=2;
    expect(evolveCard(s,'cyber-agent').ok).toBe(true);
    expect(getCardProgress(s,'cyber-agent').stage).toBe(1);
  });
  it('fuses three extra copies into a higher-rarity card while protecting the active deck',()=>{
    const s=defaultMarketState();s.collection['cyber-agent']=5;s.materials.cyberCores=2;
    const result=fuseCard(s,'cyber-agent');
    expect(result.ok).toBe(true);expect(s.collection['cyber-agent']).toBe(2);
    expect(result.result).toBeTruthy();
    expect(s.collection[result.result!]).toBeGreaterThan(0);
  });
});

describe('V2.7 advanced business simulator',()=>{
  it('migrates V2.6 data with additive business defaults and preserves card progress',()=>{
    const old=defaultMarketState() as any;old.version=2;old.cardProgress['cyber-agent']={level:4,xp:12,stage:1};delete old.business;
    const loaded=parseMarketSave(JSON.stringify(old));
    expect(loaded.version).toBe(3);expect(loaded.business.shopTier).toBe(1);
    expect(loaded.cardProgress['cyber-agent']).toEqual({level:4,xp:12,stage:1});
    expect(loaded.collection['cyber-agent']).toBe(old.collection['cyber-agent']);
  });
  it('hires staff, applies cashier bonuses, and pays payroll only on request',()=>{
    const s=defaultMarketState();
    expect(hireStaff(s,'cashier').ok).toBe(true);
    expect(businessSalesBonus(s)).toBeGreaterThan(0);
    const cash=s.cash;
    expect(payPayroll(s).ok).toBe(true);expect(s.cash).toBeLessThan(cash);
    expect(fireStaff(s,s.business.staff[0].id).ok).toBe(true);
    expect(s.business.staff).toHaveLength(0);
  });
  it('limits expansion tiers and increases warehouse capacity',()=>{
    const s=defaultMarketState();s.cash=10000;
    expect(upgradeBusiness(s).ok).toBe(true);
    expect(s.business.shopTier).toBe(2);expect(s.warehouseCapacity).toBe(60);
  });
  it('clamps markup and applies it to retail prices',()=>{
    const s=defaultMarketState();const base=retailPrice(s,'starter');
    setBusinessMarkup(s,150);
    expect(s.business.priceMarkup).toBe(150);expect(retailPrice(s,'starter')).toBeGreaterThan(base);
    setBusinessMarkup(s,999);expect(s.business.priceMarkup).toBe(160);
  });
  it('trades cards while protecting the active deck copy',()=>{
    const s=defaultMarketState();const starting=s.cash;
    expect(sellCardToMarket(s,'cyber-agent').ok).toBe(false);
    s.collection['cyber-agent']=3;
    expect(sellCardToMarket(s,'cyber-agent').ok).toBe(true);expect(s.cash).toBeGreaterThan(starting);
    const candidate=CARDS.find(c=>(s.collection[c.id]??0)===0)!;
    expect(buyCardFromMarket(s,candidate.id).ok).toBe(true);
    expect(s.collection[candidate.id]).toBe(1);
  });

  it('awards league points only from ranked record counters and resolves the current tier',()=>{
    const s=defaultMarketState()
    s.activity.rankedWins=14
    s.activity.rankedLosses=12
    const league=getLeagueProgress(s)
    expect(league.points).toBe(254)
    expect(league.tier.name).toBe('Gold')
    expect(league.next?.name).toBe('Platinum')
    expect(league.pointsToNext).toBe(246)
  })
  it('claims each unlocked league promotion reward once and blocks locked tiers',()=>{
    const s=defaultMarketState()
    expect(claimLeagueReward(s,'silver').ok).toBe(false)
    s.activity.rankedWins=10
    expect(getLeagueProgress(s).tier.name).toBe('Gold')
    const cash=s.cash,exp=s.exp
    expect(claimLeagueReward(s,'silver').ok).toBe(true)
    expect(s.cash).toBe(cash+LEAGUE_TIERS[1].reward)
    expect(s.exp).toBe(exp+LEAGUE_TIERS[1].exp)
    expect(claimLeagueReward(s,'silver').ok).toBe(false)
    expect(claimLeagueReward(s,'gold').ok).toBe(true)
  })
  it('keeps league progression data compatible with V2.8 saves without changing the save schema',()=>{
    const s=defaultMarketState()
    s.activity.rankedWins=4
    s.activity.rankedLosses=1
    const loaded=parseMarketSave(JSON.stringify(s))
    expect(loaded.activity.rankedWins).toBe(4)
    expect(loaded.activity.rankedLosses).toBe(1)
    expect(getLeagueProgress(loaded).points).toBe(92)
    expect(loaded.version).toBe(3)
  })


  it('keeps promotion rewards unlocked after a later ranked loss lowers current RP',()=>{
    const s=defaultMarketState()
    s.activity.rankedWins=10
    syncLeagueMilestones(s)
    expect(isLeagueTierUnlocked(s,'gold')).toBe(true)
    s.activity.rankedLosses=20
    expect(getLeagueProgress(s).points).toBe(90)
    expect(isLeagueTierUnlocked(s,'gold')).toBe(true)
    expect(claimLeagueReward(s,'gold').ok).toBe(true)
  })

});


describe('V3.0 save portability and recovery',()=>{
  it('restores a valid backup when the primary save is corrupt and repairs the primary record',()=>{
    const backup=defaultMarketState();backup.cash=9876
    const mem=new Map<string,string>([[MARKET_SAVE_KEY,'{broken'],['hackermarket.save.backup',JSON.stringify(backup)]])
    const store=new MarketStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v)}})
    expect(store.recoveredFromBackup).toBe(true)
    expect(store.state.cash).toBe(9876)
    expect(JSON.parse(mem.get(MARKET_SAVE_KEY)!).cash).toBe(9876)
    expect(store.saveStatus).toBe('saved')
  })
  it('exports and safely imports a save while retaining the current backup',()=>{
    const mem=new Map<string,string>()
    const store=new MarketStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v)}})
    store.commit(s=>{s.cash=4321})
    const exported=store.exportSave()
    store.commit(s=>{s.cash=12})
    expect(store.importSave(exported)).toBe(true)
    expect(store.state.cash).toBe(4321)
    expect(JSON.parse(mem.get('hackermarket.save.backup')!).cash).toBe(12)
    expect(store.importSave('{"version":99}')).toBe(false)
    expect(store.state.cash).toBe(4321)
  })
  it('keeps the game playable and reports memory-only mode when storage writes fail',()=>{
    const store=new MarketStore({getItem:()=>null,setItem:()=>{throw new Error('quota')}})
    store.commit(s=>{s.cash+=10})
    expect(store.state.cash).toBe(490)
    expect(store.saveStatus).toBe('memory-only')
  })
})

describe('dynamic Nexus card exchange',()=>{
  it('produces stable deterministic quotes for a given market hour',()=>{const s=defaultMarketState();const a=getCardMarketQuote(s,'cyber-agent',1_800_000);const b=getCardMarketQuote(s,'cyber-agent',1_800_000);expect(a).toEqual(b);expect(a.buy).toBeGreaterThan(a.sell);expect(a.index).toBeGreaterThan(0)})
  it('reacts to player supply and rarity scarcity without save migration',()=>{const s=defaultMarketState();const base=getCardMarketQuote(s,'cyber-agent',1_800_000);s.collection['cyber-agent']=9;const oversupplied=getCardMarketQuote(s,'cyber-agent',1_800_000);expect(oversupplied.sell).toBeLessThanOrEqual(base.sell);const rare=getCardMarketQuote(s,'root-access',1_800_000);expect(rare.sell).toBeGreaterThan(0);expect(parseMarketSave(JSON.stringify(s)).version).toBe(3)})
  it('uses live quotes for actual buy and sell transactions while protecting active deck copies',()=>{const s=defaultMarketState();const quote=getCardMarketQuote(s,'cyber-agent');expect(sellCardToMarket(s,'cyber-agent').ok).toBe(false);s.collection['cyber-agent']=3;const before=s.cash;const sold=sellCardToMarket(s,'cyber-agent');expect(sold.ok).toBe(true);expect(s.cash-before).toBeGreaterThan(0);const bought=buyCardFromMarket(s,'ghost-hacker');expect(bought.ok).toBe(true);expect(s.collection['ghost-hacker']).toBe(1);expect(quote.buy).toBeGreaterThan(quote.sell)})
  it('protects copies reserved in every saved deck, not only the active deck',()=>{const s=defaultMarketState();s.collection['ghost-hacker']=1;s.decks.push({id:'backup-deck',name:'Backup',cards:['ghost-hacker']});expect(sellCardToMarket(s,'ghost-hacker').ok).toBe(false);s.decks.find(d=>d.id==='backup-deck')!.cards=[];expect(sellCardToMarket(s,'ghost-hacker').ok).toBe(true)})
})


describe('card provenance and condition',()=>{
  it('backfills V3 collection cards with safe legacy provenance metadata',()=>{const s=defaultMarketState();const loaded=parseMarketSave(JSON.stringify({...s,cardMeta:undefined}));expect(loaded.cardMeta['cyber-agent'].provenance).toBe('LEGACY COLLECTION');expect(loaded.cardMeta['cyber-agent'].condition).toBeGreaterThanOrEqual(1);expect(loaded.cardMeta['cyber-agent'].condition).toBeLessThanOrEqual(100)})
  it('records pack origin and condition for newly acquired cards',()=>{const s=defaultMarketState();s.packs.starter=1;const result=openPack(s,'starter',()=>0.02);expect(result.ok).toBe(true);for(const id of result.cards){expect(s.cardMeta[id].provenance).toBe('PACK: Starter Pack');expect(s.cardMeta[id].condition).toBe(80)}})
  it('repairs a card to perfect condition using credits and fragments',()=>{const s=defaultMarketState();s.cardMeta['cyber-agent']={condition:70,provenance:'TEST',acquiredAt:0};const result=repairCard(s,'cyber-agent');expect(result.ok).toBe(true);expect(s.cardMeta['cyber-agent'].condition).toBe(100)})
  it('uses card condition when calculating exchange prices',()=>{const s=defaultMarketState();s.cardMeta['cyber-agent']={condition:30,provenance:'TEST',acquiredAt:0};const worn=getCardMarketQuote(s,'cyber-agent',1_800_000);s.cardMeta['cyber-agent'].condition=100;const mint=getCardMarketQuote(s,'cyber-agent',1_800_000);expect(mint.sell).toBeGreaterThan(worn.sell)})
})


describe('Vault protection',()=>{
  it('locks cards against selling and auctioning while preserving favorite tags',()=>{const s=defaultMarketState();s.collection['cyber-agent']=3;expect(toggleCardLock(s,'cyber-agent')).toBe(true);expect(sellCardToMarket(s,'cyber-agent').ok).toBe(false);expect(toggleCardFavorite(s,'cyber-agent')).toBe(true);expect(s.favoriteCards).toContain('cyber-agent');expect(parseMarketSave(JSON.stringify(s)).lockedCards).toContain('cyber-agent');expect(parseMarketSave(JSON.stringify(s)).favoriteCards).toContain('cyber-agent')})
})

describe('deck copy protection',()=>{
  it('protects fusion copies reserved by every saved deck',()=>{const s=defaultMarketState();s.collection['cyber-agent']=5;s.decks.push({id:'reserve',name:'Reserve',cards:['cyber-agent']});expect(fuseCard(s,'cyber-agent').ok).toBe(false)})
})


describe('Collector Club and Research Lab',()=>{
  it('authenticates a card after three paid research scans',()=>{const s=defaultMarketState();s.cash=2000;s.materials.digitalFragments=40;expect(scanCardResearch(s,'cyber-agent').scans).toBe(1);expect(scanCardResearch(s,'cyber-agent').scans).toBe(2);const final=scanCardResearch(s,'cyber-agent');expect(final.authenticated).toBe(true);expect(s.cardResearch['cyber-agent'].scans).toBe(3)})
  it('claims elite missions once and unlocks the sealed Mythic card at 100 reputation',()=>{const s=defaultMarketState();s.stats.wins=5;expect(claimClubMission(s,'champion-record').ok).toBe(true);expect(claimClubMission(s,'champion-record').ok).toBe(false);s.clubReputation=100;const reward=claimClubMission(s,'mythic-reward');expect(reward.cardId).toBe('root-access');expect(s.collection['root-access']).toBe(1)})
  it('records black-market seller provenance and consumes credits safely',()=>{const s=defaultMarketState();s.cash=10000;const before=s.cash;const result=buyBlackMarketOffer(s,'root-access','Null Cartel',400,88);expect(result.ok).toBe(true);expect(s.collection['root-access']).toBe(1);expect(s.cardMeta['root-access'].provenance).toContain('Null Cartel');expect(s.cash).toBeLessThan(before)})
})


describe('shop identity customization',()=>{
  it('changes the persisted shop theme after the customization fee',()=>{const s=defaultMarketState();s.cash=1000;const result=setShopTheme(s,'violet');expect(result.ok).toBe(true);expect(s.shopTheme).toBe('violet');expect(s.cash).toBe(650)})
})


describe('Operator skill tree',()=>{
  it('awards skill points on level-up and unlocks specialization nodes',()=>{const mem=new Map<string,string>(),store=new MarketStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v)}});store.commit(s=>{s.exp=300});expect(store.state.level).toBe(4);expect(store.state.skillPoints).toBe(3);expect(getSkillTree(store.state).find(x=>x.id==='market-eye')?.available).toBe(true);expect(unlockSkill(store.state,'market-eye').ok).toBe(true);expect(store.state.skillUnlocks).toContain('market-eye');expect(store.state.skillPoints).toBe(2)})
  it('backfills legacy skill points from existing Operator level',()=>{const s=defaultMarketState();s.level=5;const loaded=parseMarketSave(JSON.stringify({...s,skillPoints:undefined}));expect(loaded.skillPoints).toBe(4)})
})
