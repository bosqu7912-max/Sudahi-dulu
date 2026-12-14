import { describe, expect, it } from 'vitest'
import { defaultMarketState, parseMarketSave } from './market'
import { addBoosterRecipeCard, buyManufacturingFacility, buyPrintMachine, manufactureCustomBooster, openCustomBooster, removeBoosterRecipeCard, listCustomBooster, sellCustomBooster } from './manufacturing'

describe('Nexus custom booster manufacturing',()=>{
 it('persists recipe and inventory through save migration',()=>{
  const s=defaultMarketState();s.manufacturing.boosterRecipe=['cyber-agent','ghost-hacker'];
  const loaded=parseMarketSave(JSON.stringify(s));expect(loaded.manufacturing.boosterRecipe).toEqual(['cyber-agent','ghost-hacker']);expect(loaded.manufacturing.boosterInventory).toEqual([])
 })
 it('requires five owned distinct cards and charges packaging materials atomically',()=>{
  const s=defaultMarketState();s.cash=10000;s.materials.digitalFragments=100;s.materials.cyberCores=10;for(const id of ['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'])s.collection[id]=1;buyManufacturingFacility(s);buyPrintMachine(s,'printer');
  for(const id of ['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'])expect(addBoosterRecipeCard(s,id).ok).toBe(true)
  const cash=s.cash,fragments=s.materials.digitalFragments;const result=manufactureCustomBooster(s);expect(result.ok).toBe(true);expect(s.cash).toBe(cash-180);expect(s.materials.digitalFragments).toBe(fragments-10);expect(s.manufacturing.boosterInventory).toHaveLength(1)
 })
 it('rejects incomplete recipe without consuming resources and opens a pack only once',()=>{
  const s=defaultMarketState();s.cash=10000;s.materials.digitalFragments=100;s.materials.cyberCores=10;for(const id of ['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'])s.collection[id]=1;buyManufacturingFacility(s);buyPrintMachine(s,'printer');addBoosterRecipeCard(s,'cyber-agent');const cash=s.cash;expect(manufactureCustomBooster(s).ok).toBe(false);expect(s.cash).toBe(cash)
  for(const id of ['ghost-hacker','network-guardian','data-phantom','firewall-soldier'])addBoosterRecipeCard(s,id)
  const pack=manufactureCustomBooster(s);const id=pack.id!;const opened=openCustomBooster(s,id,()=>0);expect(opened.ok).toBe(true);expect(opened.cards).toHaveLength(5);expect(openCustomBooster(s,id).ok).toBe(false)
 })
 it('supports editing a recipe and sanitizes invalid save entries',()=>{
  const s=defaultMarketState();s.cash=10000;s.collection['cyber-agent']=1;buyManufacturingFacility(s);addBoosterRecipeCard(s,'cyber-agent');expect(removeBoosterRecipeCard(s,'cyber-agent').ok).toBe(true);const loaded=parseMarketSave(JSON.stringify({...s,manufacturing:{...s.manufacturing,boosterRecipe:['missing-card','ghost-hacker'],boosterInventory:[{id:'bad',cards:['missing'],createdAt:1}]}}));expect(loaded.manufacturing.boosterRecipe).toEqual(['ghost-hacker']);expect(loaded.manufacturing.boosterInventory).toHaveLength(0)
 })
})

describe('Custom booster retail',()=>{
 it('lists one manufactured pack at a player-selected price and sells it exactly once',()=>{
  const s=defaultMarketState();s.cash=10000;s.materials.digitalFragments=100;s.materials.cyberCores=10;for(const id of ['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'])s.collection[id]=1;buyManufacturingFacility(s);buyPrintMachine(s,'printer');for(const id of ['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'])addBoosterRecipeCard(s,id);const made=manufactureCustomBooster(s);expect(listCustomBooster(s,made.id!,725).ok).toBe(true);expect(s.manufacturing.boosterInventory).toHaveLength(0);const cash=s.cash;const sale=sellCustomBooster(s,made.id!);expect(sale.ok).toBe(true);expect(sale.revenue).toBe(725);expect(s.cash).toBe(cash+725);expect(s.manufacturing.boosterListings[0].stock).toBe(0);expect(sellCustomBooster(s,made.id!).ok).toBe(false)
 })
 it('persists retail listings and rejects invalid price or missing stock',()=>{
  const s=defaultMarketState();const ids=['cyber-agent','ghost-hacker','network-guardian','data-phantom','firewall-soldier'];s.manufacturing.boosterInventory.push({id:'retail-1',name:'NEXUS',cards:ids,createdAt:1});expect(listCustomBooster(s,'retail-1',0).ok).toBe(false);expect(listCustomBooster(s,'retail-1',400).ok).toBe(true);const loaded=parseMarketSave(JSON.stringify(s));expect(loaded.manufacturing.boosterListings[0].price).toBe(400);expect(sellCustomBooster(loaded,'retail-1').ok).toBe(true);expect(loaded.manufacturing.boosterListings[0].stock).toBe(0)
 })
})
