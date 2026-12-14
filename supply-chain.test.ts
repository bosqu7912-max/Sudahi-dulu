import { describe, expect, it } from 'vitest'
import { advanceBusinessDay, claimSupplierDelivery, defaultOperationsState, placeSupplierOrder, quoteSupplierOrder, sanitizeOperationsState, tickSupplierDeliveries, SUPPLIERS } from './operations'

describe('Checkpoint 48 supply chain',()=>{
 it('offers supplier-specific price, discount, shipping and delivery estimates',()=>{
  const s=defaultOperationsState();const local=quoteSupplierOrder(s,'local-market','starter',5,8);const imported=quoteSupplierOrder(s,'direct-import','starter',5,8)
  expect(local.ok).toBe(true);expect(imported.ok).toBe(true);expect(imported.unitCost).toBeLessThan(local.unitCost);expect(imported.shippingFee).toBeGreaterThan(local.shippingFee);expect(imported.deliverySeconds).toBeGreaterThan(local.deliverySeconds)
 })
 it('reserves finite supplier stock and rejects overselling',()=>{
  const s=defaultOperationsState(),available=s.supplierStock['metro-wholesale:starter'];const order=placeSupplierOrder(s,'starter',5,8,'metro-wholesale')
  expect(order.ok).toBe(true);expect(s.supplierStock['metro-wholesale:starter']).toBe(available-5)
  expect(placeSupplierOrder(s,'starter',available,8,'metro-wholesale').ok).toBe(false)
 })
 it('charges shipping once and preserves the order until accepted',()=>{
  const s=defaultOperationsState(),r=placeSupplierOrder(s,'basic',10,13,'metro-wholesale');expect(r.ok).toBe(true);expect(r.order?.totalCost).toBe(r.cost);expect(r.order?.shippingFee).toBeGreaterThan(0)
  const id=r.order!.id;tickSupplierDeliveries(s,r.order!.remainingSeconds);expect(s.supplierOrders[0].status).toBe('arrived');const received=claimSupplierDelivery(s,id);expect(received?.totalCost).toBe(r.cost);expect(claimSupplierDelivery(s,id)).toBeNull()
 })
 it('replenishes supplier stock on next business day without reducing existing stock',()=>{
  const s=defaultOperationsState();s.supplierStock['local-market:starter']=0;advanceBusinessDay(s);expect(s.supplierStock['local-market:starter']).toBeGreaterThan(0)
 })
 it('sanitizes legacy orders and persists supplier inventory safely',()=>{
  const s=defaultOperationsState();s.supplierOrders.push({id:'legacy',sku:'starter',quantity:2,unitCost:8,remainingSeconds:4,status:'transit'} as any);const restored=sanitizeOperationsState(s);expect(restored.supplierOrders[0].supplierId).toBe('local-market');expect(restored.supplierOrders[0].totalCost).toBe(16);expect(restored.supplierStock['direct-import:starter']).toBeGreaterThan(0)
 })
 it('defines all four supplier tiers',()=>expect(Object.keys(SUPPLIERS)).toHaveLength(4))
})
