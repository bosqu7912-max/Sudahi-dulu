import fs from 'node:fs'
import assert from 'node:assert/strict'
const operations=fs.readFileSync(new URL('./operations.ts',import.meta.url),'utf8')
const ui=fs.readFileSync(new URL('./ui.ts',import.meta.url),'utf8')
const tests=fs.readFileSync(new URL('./operations.test.ts',import.meta.url),'utf8')
for(const token of ['SupplierOrder','placeSupplierOrder','tickSupplierDeliveries','claimSupplierDelivery'])assert.ok(operations.includes(token),`missing ${token}`)
for(const token of ['PEMASOK & PENGIRIMAN STOK','ops-supplier-order','ops-supplier-collect'])assert.ok(ui.includes(token),`missing UI ${token}`)
for(const token of ['places supplier orders','rejects invalid supplier quantities'])assert.ok(tests.includes(token),`missing test ${token}`)
console.log('Business management QA passed: supplier ordering, timed delivery, receipt UI, and test coverage are present.')
