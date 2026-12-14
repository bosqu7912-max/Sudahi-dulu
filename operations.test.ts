import { describe, expect, it } from 'vitest'
import { advanceBusinessDay, beginCheckout, checkoutTotal, closeBusinessDay, defaultOperationsState, sanitizeOperationsState, scanCheckoutItem, serviceBooth, settleCheckout, startBoothRental, tickOperations, placeSupplierOrder, claimSupplierDelivery, refreshMarketDemand, marketDemandMultiplier, dynamicRetailPrice, recordCustomerFeedback, customerTrafficMultiplier, hireShopEmployee, tickShopEmployees, setEmployeeShift, competitorPurchasePenalty, setMultiplayerRivalOverride } from './operations'

describe('V4.0 shop and cyber-cafe operations',()=>{
  it('sanitizes missing or malformed legacy operations safely',()=>{const s=sanitizeOperationsState({booths:[{id:'x',health:900}],checkout:{lines:[{sku:'x',quantity:999,unitPrice:-5}]}});expect(s.booths[0].health).toBe(100);expect(s.checkout.lines[0].quantity).toBe(99);expect(s.checkout.lines[0].unitPrice).toBe(0);expect(s.booths.length).toBe(1)})

  it('places supplier orders, advances delivery time and claims arrivals',()=>{
    const s=defaultOperationsState();const placed=placeSupplierOrder(s,'starter',5,9)
    expect(placed.ok).toBe(true);expect(placed.cost).toBe(45);expect(s.supplierOrders).toHaveLength(1)
    tickOperations(s,39);expect(s.supplierOrders[0].status).toBe('transit')
    tickOperations(s,1);expect(s.supplierOrders[0].status).toBe('arrived')
    const received=claimSupplierDelivery(s,s.supplierOrders[0].id);expect(received?.quantity).toBe(5);expect(s.supplierOrders).toHaveLength(0)
  })
  it('rejects invalid supplier quantities and excessive concurrent deliveries',()=>{
    const s=defaultOperationsState();expect(placeSupplierOrder(s,'starter',0,10).ok).toBe(false)
    for(let i=0;i<8;i++)expect(placeSupplierOrder(s,`sku-${i}`,1,1).ok).toBe(true)
    expect(placeSupplierOrder(s,'overflow',1,1).ok).toBe(false)
  })


  it('records customer reviews, complaints and reputation changes safely',()=>{const s=defaultOperationsState();const first=recordCustomerFeedback(s,'Nara',5);expect(first.rating).toBe(5);expect(s.reviews.positive).toBe(1);expect(s.reputation).toBe(2);recordCustomerFeedback(s,'Nara',1);expect(s.reviews.complaints).toBe(1);expect(s.loyalty.Nara.complaints).toBe(1);expect(s.reputation).toBe(0);expect(s.loyalty.Nara.ratingCount).toBe(2)})
  it('uses review quality and service quality to bound visitor traffic',()=>{const s=defaultOperationsState();const baseline=customerTrafficMultiplier(s);for(let i=0;i<20;i++)recordCustomerFeedback(s,`happy-${i}`,5);expect(customerTrafficMultiplier(s)).toBeGreaterThan(baseline);s.serviceQuality=0;expect(customerTrafficMultiplier(s)).toBeGreaterThanOrEqual(.75);s.reputation=999999;s.serviceQuality=100;expect(customerTrafficMultiplier(s)).toBeLessThanOrEqual(1.4)})
  it('migrates legacy saves without review data',()=>{const legacy={...defaultOperationsState()} as Record<string,unknown>;delete legacy.reviews;const loaded=sanitizeOperationsState(legacy);expect(loaded.reviews).toEqual({count:0,ratingTotal:0,positive:0,negative:0,complaints:0,lastRating:0})})
  it('uses friend competitors without mutating saved AI rivals and restores offline AI behavior',()=>{
    const s=defaultOperationsState();s.phase='open';const saved=JSON.stringify(s.rivals)
    const friend={...s.rivals[0],id:'friend-1',name:'Friend Market',priceMarkup:150,reputation:80}
    const localPenalty=competitorPurchasePenalty(s,110)
    setMultiplayerRivalOverride([friend])
    try{
      expect(competitorPurchasePenalty(s,110)).not.toBe(localPenalty)
      tickOperations(s,100)
      expect(JSON.stringify(s.rivals)).toBe(saved)
    }finally{setMultiplayerRivalOverride(null)}
    tickOperations(s,100)
    expect(JSON.stringify(s.rivals)).not.toBe(saved)
  })
  it('scans POS lines and returns correct change and profit',()=>{const s=defaultOperationsState();beginCheckout(s,'test-customer');expect(scanCheckoutItem(s,'booster','Booster Pack',20,2)).toBe(true);expect(checkoutTotal(s)).toBe(40);const r=settleCheckout(s,50,'cash');expect(r.ok).toBe(true);expect(r.change).toBe(10);expect(r.profit).toBe(18);expect(s.checkout.active).toBe(false)})
  it('rejects insufficient payment without clearing the transaction',()=>{const s=defaultOperationsState();beginCheckout(s,'x');scanCheckoutItem(s,'sleeves','Sleeves',30);const r=settleCheckout(s,10);expect(r.ok).toBe(false);expect(s.checkout.active).toBe(true)})
  it('supports customer archetypes, timed sessions, maintenance and VIP gating',()=>{const s=defaultOperationsState();s.phase='open';expect(startBoothRental(s,'booth-1','vip').ok).toBe(false);s.reputation=40;s.booths[0].tier=3;expect(startBoothRental(s,'booth-1','vip').ok).toBe(true);tickOperations(s,65);expect(s.booths[0].renter).toBe(null);expect(serviceBooth(s,'booth-1','clean').ok).toBe(true);expect(serviceBooth(s,'booth-1','collect').ok).toBe(true)})
  it('closes and advances the daily operating cycle',()=>{const s=defaultOperationsState();s.phase='open';s.electricityDebt=20;s.bandwidthDebt=10;const r=closeBusinessDay(s);expect(r.costs).toBeGreaterThanOrEqual(48);expect(s.phase).toBe('night');advanceBusinessDay(s);expect(s.day).toBe(2);expect(s.phase).toBe('morning')})
  it('includes POS and booth income in one daily report, then resets the daily ledger',()=>{const s=defaultOperationsState();s.dailyRevenue=240;s.booths[0].earnings=90;s.electricityDebt=10;s.bandwidthDebt=5;const r=closeBusinessDay(s);expect(r.revenue).toBe(240);expect(r.net).toBe(240-r.costs);expect(s.dailyRevenue).toBe(0);expect(s.booths[0].earnings).toBe(90)})
  it('migrates older operational saves by seeding the daily ledger from unclaimed booth earnings',()=>{const s=defaultOperationsState();s.booths[0].earnings=125;const legacy={...s} as Record<string,unknown>;delete legacy.dailyRevenue;const loaded=sanitizeOperationsState(legacy);expect(loaded.dailyRevenue).toBe(125)})
})

describe('V4.0 operational expansion safeguards',()=>{
  it('quotes broker stock without mutating state and rejects unaffordable purchases atomically at adapter level',async()=>{
    const {quoteShadowSupply,purchaseShadowSupply}=await import('./operations')
    const s=defaultOperationsState();const before=JSON.stringify(s.shadowStock)
    const quote=quoteShadowSupply('card-sleeves',3)
    expect(quote).toMatchObject({ok:true,cost:42,quantity:3})
    expect(JSON.stringify(s.shadowStock)).toBe(before)
    const bought=purchaseShadowSupply(s,'card-sleeves',3)
    expect(bought.ok).toBe(true);expect(s.shadowStock['card-sleeves']).toBe(3)
  })
  it('buys separate PC units at chosen positions, rejects overlaps and respects room bounds',async()=>{
    const {purchasePcUnit}=await import('./operations')
    const s=defaultOperationsState();const first=purchasePcUnit(s,500,-2.4,-1.2,0)
    expect(first.ok).toBe(true);expect(first.cost).toBe(220);expect(s.booths.length).toBe(5);expect(first.booth?.pcRig).toBe(1);expect(first.booth?.rotation).toBe(0);expect(first.booth?.x).toBe(-2.5)
    expect(purchasePcUnit(s,100,0,0).ok).toBe(false)
    expect(purchasePcUnit(s,500,-2.4,-1.2).ok).toBe(false)
    expect(purchasePcUnit(s,500,8,0).ok).toBe(false)
    const positions=[[-2.4,1.3],[-2.4,3.8],[0,-1.2],[0,1.3],[0,3.8],[2.4,-1.2],[2.4,1.3],[2.4,3.8],[4.8,-1.2],[4.8,3.8]] as const
    for(const [x,z] of positions)expect(purchasePcUnit(s,500,x,z).ok).toBe(true)
    expect(purchasePcUnit(s,500,4.8,3.8).ok).toBe(false)
  })
  it('applies firewall mitigation to inspections and reduces accumulated pressure',async()=>{
    const {resolveInspection}=await import('./operations')
    const s=defaultOperationsState();s.inspectionPressure=60;s.activeCards=['firewall-shield']
    const result=resolveInspection(s,false)
    expect(result.severity).toBe(60-24);expect(result.fine).toBeGreaterThan(0);expect(s.inspectionPressure).toBe(48)
  })
})


describe('V4.0 separate PC classes',()=>{
  it('charges class-specific prices and persists the selected class',async()=>{
    const {purchasePcUnit,PC_CLASSES}=await import('./operations')
    const s=defaultOperationsState()
    expect(purchasePcUnit(s,499,-2.4,-1.2,0,'gaming').ok).toBe(false)
    const gaming=purchasePcUnit(s,500,-2.4,-1.2,0,'gaming')
    expect(gaming).toMatchObject({ok:true,cost:500})
    expect(gaming.booth?.pcClass).toBe('gaming')
    const premium=purchasePcUnit(s,1000,-2.4,1.3,0,'premium')
    expect(premium).toMatchObject({ok:true,cost:1000})
    expect(premium.booth?.pcClass).toBe('premium')
    expect(PC_CLASSES.premium.incomeMultiplier).toBeGreaterThan(PC_CLASSES.gaming.incomeMultiplier)
    const loaded=sanitizeOperationsState(JSON.parse(JSON.stringify(s)))
    expect(loaded.booths.find(b=>b.id===gaming.booth?.id)?.pcClass).toBe('gaming')
    expect(loaded.booths.find(b=>b.id===premium.booth?.id)?.pcClass).toBe('premium')
  })
  it('premium PC earns a higher session fee than standard PC',async()=>{
    const {purchasePcUnit,startBoothRental}=await import('./operations')
    const s=defaultOperationsState();s.phase='open'
    const premium=purchasePcUnit(s,1000,-2.4,-1.2,0,'premium')
    expect(premium.ok).toBe(true)
    const standardFee=startBoothRental(s,'booth-1','casual').fee
    const premiumFee=startBoothRental(s,premium.booth!.id,'casual').fee
    expect(premiumFee).toBeGreaterThan(standardFee)
  })
})


describe('V4.0 dynamic market demand',()=>{
  it('refreshes bounded per-product demand on the next business day and persists it',()=>{
    const s=defaultOperationsState();refreshMarketDemand(s,['starter','rare']);
    const first=marketDemandMultiplier(s,'starter');expect(first).toBeGreaterThanOrEqual(.82);expect(first).toBeLessThanOrEqual(1.18);
    expect(marketDemandMultiplier(s,'rare')).toBeGreaterThanOrEqual(.82);
    advanceBusinessDay(s);refreshMarketDemand(s,['starter','rare']);
    const loaded=sanitizeOperationsState(JSON.parse(JSON.stringify(s)));
    expect(loaded.marketDemand).toEqual(s.marketDemand);
    expect(marketDemandMultiplier(loaded,'starter')).toBe(s.marketDemand.starter);
  })
  it('uses product demand in trend pricing while preserving price safety bounds',()=>{
    const low=dynamicRetailPrice(100,0,0,false,.82),high=dynamicRetailPrice(100,0,0,false,1.18);
    expect(high).toBeGreaterThan(low);expect(dynamicRetailPrice(100,0,0,false,9)).toBeLessThanOrEqual(140);
    expect(dynamicRetailPrice(100,0,0,false,.1)).toBeGreaterThanOrEqual(1);
  })
  it('clamps malformed saved demand multipliers',()=>{
    const s=sanitizeOperationsState({marketDemand:{starter:99,rare:-5}});
    expect(s.marketDemand.starter).toBe(1.4);expect(s.marketDemand.rare).toBe(.7);
  })
})

describe('V4.0 customer reputation and loyalty network',()=>{
  it('records visits and promotes regular, loyal and VIP customers',async()=>{
    const {recordCustomerVisit,customerTier,customerSpendMultiplier,customerPatienceBonus}=await import('./operations')
    const s=defaultOperationsState()
    expect(customerTier(s.loyalty['Collector-7'])).toBe('new')
    recordCustomerVisit(s,'Collector-7',40)
    expect(customerTier(s.loyalty['Collector-7'])).toBe('regular')
    recordCustomerVisit(s,'Collector-7',80);recordCustomerVisit(s,'Collector-7',100)
    expect(customerTier(s.loyalty['Collector-7'])).toBe('loyal')
    for(let i=0;i<3;i++)recordCustomerVisit(s,'Collector-7',120)
    expect(customerTier(s.loyalty['Collector-7'])).toBe('vip')
    expect(customerSpendMultiplier('vip')).toBeGreaterThan(customerSpendMultiplier('new'))
    expect(customerPatienceBonus('vip')).toBeGreaterThan(customerPatienceBonus('new'))
    expect(s.reputation).toBeGreaterThan(0)
  })
  it('persists and sanitizes loyalty records safely',()=>{
    const s=defaultOperationsState();s.loyalty['VIP Customer']={visits:8,spent:900,lastVisitDay:4,points:160}
    const loaded=sanitizeOperationsState(JSON.parse(JSON.stringify(s)))
    expect(loaded.loyalty['VIP Customer']).toMatchObject({visits:8,spent:900,lastVisitDay:4,points:160})
    const malformed=sanitizeOperationsState({loyalty:{bad:{visits:99999999,spent:-3,lastVisitDay:-2,points:99999999}}})
    expect(malformed.loyalty.bad.visits).toBe(999999);expect(malformed.loyalty.bad.spent).toBe(0)
  })
})


describe('V4.0 employee management',()=>{
  it('hires role-specific staff, persists them and enforces the active limit',async()=>{const {hireShopEmployee,sanitizeOperationsState}=await import('./operations');const s=defaultOperationsState();const hired=hireShopEmployee(s,'cashier');expect(hired.ok).toBe(true);expect(hired.employee?.salary).toBe(35);expect(sanitizeOperationsState(JSON.parse(JSON.stringify(s))).employees).toHaveLength(1);for(let i=0;i<11;i++)expect(hireShopEmployee(s,'technician').ok).toBe(true);expect(hireShopEmployee(s,'restocker').ok).toBe(false)})
  it('charges daily wages and applies staff effects while the shop is open',async()=>{const {hireShopEmployee,tickOperations,closeBusinessDay}=await import('./operations');const s=defaultOperationsState();hireShopEmployee(s,'cashier');hireShopEmployee(s,'technician');s.phase='open';s.queuePressure=10;s.booths[0].health=80;tickOperations(s,60);expect(s.queuePressure).toBeLessThan(10);expect(s.booths[0].health).toBeGreaterThan(80);const report=closeBusinessDay(s);expect(report.costs).toBeGreaterThanOrEqual(80)})
  it('dismisses staff without deleting historical employee records',async()=>{const {hireShopEmployee,dismissShopEmployee}=await import('./operations');const s=defaultOperationsState();const e=hireShopEmployee(s,'restocker').employee!;expect(dismissShopEmployee(s,e.id).ok).toBe(true);expect(s.employees[0].active).toBe(false)})
})

describe('V4.0 employee skills and training',()=>{
  it('trains active employees through bounded skill levels with escalating costs',async()=>{const {hireShopEmployee,trainShopEmployee,sanitizeOperationsState}=await import('./operations');const s=defaultOperationsState();const e=hireShopEmployee(s,'cashier').employee!;expect(trainShopEmployee(s,e.id)).toMatchObject({ok:true,cost:180,skill:2});expect(trainShopEmployee(s,e.id)).toMatchObject({ok:true,cost:420,skill:3});expect(trainShopEmployee(s,e.id).ok).toBe(false);expect(sanitizeOperationsState(JSON.parse(JSON.stringify(s))).employees[0].skill).toBe(3)})
  it('rejects training inactive or unknown staff without changing records',async()=>{const {hireShopEmployee,dismissShopEmployee,trainShopEmployee}=await import('./operations');const s=defaultOperationsState();const e=hireShopEmployee(s,'technician').employee!;dismissShopEmployee(s,e.id);expect(trainShopEmployee(s,e.id).ok).toBe(false);expect(trainShopEmployee(s,'missing').ok).toBe(false);expect(e.skill).toBe(1)})
  it('higher skill strengthens cashier and technician effects',async()=>{const {hireShopEmployee,tickOperations}=await import('./operations');const a=defaultOperationsState(),b=defaultOperationsState();const ea=hireShopEmployee(a,'cashier').employee!,eb=hireShopEmployee(b,'cashier').employee!;ea.skill=1;eb.skill=3;a.phase=b.phase='open';a.queuePressure=b.queuePressure=20;tickOperations(a,100);tickOperations(b,100);expect(b.queuePressure).toBeLessThan(a.queuePressure)})
})


describe('V4.0 employee AI and work scheduling',()=>{
 it('persists schedules, fatigue and breaks while migrating legacy staff',()=>{const s=defaultOperationsState();const hired=hireShopEmployee(s,'cashier');expect(hired.ok).toBe(true);const e=hired.employee!;expect(e.shift).toBe('flex');e.fatigue=44;e.breakSeconds=20;const loaded=sanitizeOperationsState(s);expect(loaded.employees[0].fatigue).toBe(44);expect(loaded.employees[0].breakSeconds).toBe(20);expect(loaded.employees[0].shift).toBe('flex')})
 it('switches employee shift and rejects inactive employees',()=>{const s=defaultOperationsState();const e=hireShopEmployee(s,'technician').employee!;expect(setEmployeeShift(s,e.id,'opening').ok).toBe(true);expect(e.shift).toBe('opening');e.active=false;expect(setEmployeeShift(s,e.id,'closing').ok).toBe(false)})
 it('applies scheduled work, reduces fatigue efficiency and triggers automatic rest',()=>{const s=defaultOperationsState();s.phase='open';s.minute=10*60;const e=hireShopEmployee(s,'cashier').employee!;e.shift='opening';s.queuePressure=50;tickShopEmployees(s,10);expect(s.queuePressure).toBeLessThan(50);const before=s.queuePressure;e.fatigue=99.9;tickShopEmployees(s,10);expect(e.breakSeconds).toBeGreaterThan(0);const after=s.queuePressure;tickShopEmployees(s,10);expect(e.breakSeconds).toBeLessThan(90);expect(after).toBeGreaterThanOrEqual(before)})
 it('does not allow opening shift staff to work during closing hours',()=>{const s=defaultOperationsState();s.phase='open';s.minute=18*60;const e=hireShopEmployee(s,'cashier').employee!;e.shift='opening';s.queuePressure=40;tickShopEmployees(s,10);expect(s.queuePressure).toBe(40);expect(e.fatigue).toBe(0)})
})


describe('V4.0 advanced recruitment and employee morale',()=>{
 it('generates role, skill and wage differentiated candidates and persists the board',async()=>{const {makeEmployeeCandidates,sanitizeOperationsState}=await import('./operations');const candidates=makeEmployeeCandidates(4);expect(candidates).toHaveLength(3);expect(new Set(candidates.map(c=>c.role)).size).toBe(3);expect(candidates.some(c=>c.skill>1)).toBe(true);expect(sanitizeOperationsState({candidates}).candidates).toHaveLength(3)})
 it('recruits a candidate with their negotiated skill and salary',async()=>{const {hireEmployeeCandidate}=await import('./operations');const s=defaultOperationsState(),candidate=s.candidates[0];const result=hireEmployeeCandidate(s,candidate.id);expect(result.ok).toBe(true);expect(result.employee?.skill).toBe(candidate.skill);expect(result.employee?.salary).toBe(candidate.salary);expect(s.candidates.some(c=>c.id===candidate.id)).toBe(false)})
 it('pays a bonus to raise morale and performance within bounds',async()=>{const {hireShopEmployee,rewardEmployee}=await import('./operations');const s=defaultOperationsState(),e=hireShopEmployee(s,'cashier').employee!;e.morale=60;e.performance=70;expect(rewardEmployee(s,e.id)).toMatchObject({ok:true,cost:80});expect(e.morale).toBe(82);expect(e.performance).toBe(75)})
 it('recovers morale and fatigue during rest and daily close',async()=>{const {hireShopEmployee,closeBusinessDay}=await import('./operations');const s=defaultOperationsState(),e=hireShopEmployee(s,'technician').employee!;e.fatigue=80;e.morale=40;closeBusinessDay(s);expect(e.fatigue).toBe(52);expect(e.morale).toBe(48)})
})

describe('Checkpoint 41 automatic restock',()=>{
 it('moves purchased warehouse stock to physical racks only when enabled and open',async()=>{const {defaultOperationsState,tickAutomaticRestock}=await import('./operations');const s=defaultOperationsState();s.phase='open';s.autoRestock=true;const warehouse:any={starter:5};const racks:any=[{kind:'rack',stock:{}},{kind:'battle',stock:{}}];const moved=tickAutomaticRestock(s,warehouse,racks,1);expect(moved).toBe(2);expect(warehouse.starter).toBe(3);expect(racks[0].stock.starter).toBe(2);expect(racks[1].stock.starter).toBeUndefined()});
 it('does not restock while disabled or closed',async()=>{const {defaultOperationsState,tickAutomaticRestock}=await import('./operations');const s=defaultOperationsState();const warehouse:any={starter:5};const racks:any=[{kind:'rack',stock:{}}];expect(tickAutomaticRestock(s,warehouse,racks,1)).toBe(0);s.autoRestock=true;s.phase='night';expect(tickAutomaticRestock(s,warehouse,racks,1)).toBe(0);expect(warehouse.starter).toBe(5)});
});

describe('Checkpoint 42 financial reporting',()=>{
 it('tracks POS cost of goods separately and includes it in the daily report',()=>{const s=defaultOperationsState();beginCheckout(s,'walk-in');scanCheckoutItem(s,'starter','Starter',100,2);const settled=settleCheckout(s,200);expect(settled.ok).toBe(true);expect(s.dailyCogs).toBe(116);s.electricityDebt=10;s.bandwidthDebt=5;const report=closeBusinessDay(s);expect(report.revenue).toBe(200);expect(report.costs).toBeGreaterThanOrEqual(131);expect(s.reportHistory[0]).toMatchObject({day:1,revenue:200,cogs:116,electricity:10,bandwidth:5,net:report.net});expect(s.dailyCogs).toBe(0)})
 it('keeps the latest 14 daily reports and safely migrates older saves',()=>{const s=defaultOperationsState();for(let day=1;day<=16;day++){s.day=day;s.dailyRevenue=day*10;closeBusinessDay(s);s.phase='open'}expect(s.reportHistory).toHaveLength(14);expect(s.reportHistory[0].day).toBe(3);const loaded=sanitizeOperationsState(JSON.parse(JSON.stringify(s)));expect(loaded.reportHistory).toHaveLength(14);expect(sanitizeOperationsState({}).dailyCogs).toBe(0)})
 it('persists lifetime revenue per physical PC separately from unclaimed earnings',()=>{const s=defaultOperationsState();s.booths[0].earnings=40;s.booths[0].totalEarned=240;const loaded=sanitizeOperationsState(JSON.parse(JSON.stringify(s)));expect(loaded.booths[0].earnings).toBe(40);expect(loaded.booths[0].totalEarned).toBe(240)})
})

describe('V4.0 rival store competition AI',()=>{
  it('seeds three offline competitors and safely migrates old saves',()=>{const s=defaultOperationsState();expect(s.rivals).toHaveLength(3);const legacy={...s} as Record<string,unknown>;delete legacy.rivals;delete legacy.rivalUpdateTimer;const loaded=sanitizeOperationsState(legacy);expect(loaded.rivals.map(r=>r.id)).toEqual(['rival-neon','rival-arcade','rival-void']);expect(loaded.rivalUpdateTimer).toBe(0)})
  it('runs rival promotions and updates competitive market share on simulation time',()=>{const s=defaultOperationsState();s.phase='open';s.day=2;s.minute=600;s.rivalUpdateTimer=0;tickOperations(s,1);expect(s.rivalUpdateTimer).toBe(75);expect(s.rivals.some(r=>r.promotionSeconds>0||r.lastMove!=='Harga stabil')).toBe(true);expect(s.rivals.reduce((n,r)=>n+r.marketShare,0)).toBeGreaterThanOrEqual(99);expect(s.rivals.reduce((n,r)=>n+r.marketShare,0)).toBeLessThanOrEqual(101)})
  it('lets rival promotions influence bounded customer traffic and price competition',async()=>{const {competitorTrafficFactor,competitorPurchasePenalty}=await import('./operations');const s=defaultOperationsState();const baseline=competitorTrafficFactor(s);s.rivals.forEach(r=>{r.promotionSeconds=90;r.promotionDiscount=15;r.reputation=95});expect(competitorTrafficFactor(s)).toBeLessThan(baseline);expect(competitorPurchasePenalty(s,150)).toBeGreaterThan(0);expect(competitorTrafficFactor(s)).toBeGreaterThanOrEqual(.78)})
})
