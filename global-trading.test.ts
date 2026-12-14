import { describe, expect, it } from 'vitest'
import { defaultMarketState, parseMarketSave } from './market'
import { buyGlobalOffer, defaultGlobalTradeState, getGlobalTradeBoard, sanitizeGlobalTradeState, sellToGlobalOrder } from './global-trading'

describe('global card exchange',()=>{
 const day=new Date('2026-12-14T12:00:00')
 it('generates stable daily NPC offers and faction buy orders',()=>{
  const a=getGlobalTradeBoard(day),b=getGlobalTradeBoard(day)
  expect(a).toEqual(b);expect(a.offers).toHaveLength(12);expect(a.orders).toHaveLength(10)
  expect(new Set(a.offers.map(x=>x.id)).size).toBe(12)
 })
 it('buys an NPC offer once and records a unique copy serial',()=>{
  const s=defaultMarketState(),offer=getGlobalTradeBoard(day).offers[0],cash=s.cash;s.cash=999999
  const first=buyGlobalOffer(s,offer.id,day)
  expect(first.ok).toBe(true);expect(s.cash).toBe(999999-offer.price)
  expect(s.collection[offer.cardId]).toBeGreaterThan(0)
  expect(s.cardCopies[offer.cardId].some(x=>x.provenance.includes('GLOBAL TRADE'))).toBe(true)
  expect(buyGlobalOffer(s,offer.id,day).ok).toBe(false)
 })
 it('fulfills an NPC buy order using the selected serial and charges a 3 percent fee',()=>{
  const s=defaultMarketState(),order=getGlobalTradeBoard(day).orders[0];s.collection[order.cardId]=(s.collection[order.cardId]??0)+1;s.cardCopies[order.cardId]??=[];s.cardCopies[order.cardId].push({serial:'TEST-EXTRA',condition:100,provenance:'TEST',acquiredAt:1});
  const copy=s.cardCopies[order.cardId].at(-1)!,before=s.collection[order.cardId],cash=s.cash
  const r=sellToGlobalOrder(s,order.id,copy.serial,day)
  expect(r.ok).toBe(true);expect(s.collection[order.cardId]??0).toBe(before-1);expect(s.cash).toBeGreaterThan(cash)
  expect(s.globalTrade.history[0].fee).toBeGreaterThan(0)
  expect(sellToGlobalOrder(s,order.id,copy.serial,day).ok).toBe(false)
 })
 it('blocks selling deck-reserved, locked, or missing serial copies',()=>{
  const s=defaultMarketState(),order=getGlobalTradeBoard(day).orders[0];s.collection[order.cardId]=(s.collection[order.cardId]??0)+1;s.cardCopies[order.cardId]??=[];s.cardCopies[order.cardId].push({serial:'TEST-EXTRA',condition:90,provenance:'TEST',acquiredAt:1})
  expect(sellToGlobalOrder(s,order.id,'not-a-real-serial',day).ok).toBe(false)
  s.lockedCards.push(order.cardId)
  expect(sellToGlobalOrder(s,order.id,'TEST-EXTRA',day).ok).toBe(false)
 })
 it('sanitizes persisted trading state and migrates older market saves',()=>{
  const state=defaultMarketState();state.globalTrade={...defaultGlobalTradeState(),reputation:42,volume:1200}
  const loaded=parseMarketSave(JSON.stringify(state))
  expect(loaded.globalTrade.reputation).toBe(42);expect(loaded.globalTrade.volume).toBe(1200)
  expect(sanitizeGlobalTradeState({version:1,reputation:99999,history:[{side:'bogus'}]}).reputation).toBe(1000)
  const legacy={...state,globalTrade:undefined};expect(parseMarketSave(JSON.stringify(legacy)).globalTrade.reputation).toBe(0)
 })
})
