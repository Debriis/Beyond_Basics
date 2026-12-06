import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { restoreCart, cartEstimate, makeOrderMessage, orderUrl, cartKey } from '../src/utils/order.ts'
const products=JSON.parse(readFileSync(new URL('../../backend/src/data/products.json',import.meta.url),'utf8'))
const customer={name:'Demo Customer',phone:'9876543210',email:'demo@example.com',business:'A & B Studio',address:'Test address',city:'Delhi',state:'Delhi',pincode:'110001',notes:'Black & gold\nPlease confirm artwork.'}
const card={productId:'premium-nfc-card',variantId:'two-qr',quantity:3,additionalQr:2,destination:'Website'}
test('cart estimate multiplies both base prices and QR ranges by quantity',()=>{
  assert.deepEqual(cartEstimate([card],products),{base:1200,qrMin:300,qrMax:600,quoteRequired:false,shipping:120,totalMin:1620,totalMax:1920})
})
test('quote-required items never become zero-price orders',()=>{
  const stand={...card,productId:'slanted-acrylic-stand',variantId:'standard',quantity:2,additionalQr:1}
  const estimate=cartEstimate([card,stand],products)
  assert.equal(estimate.quoteRequired,true)
  assert.equal(estimate.base,1200)
  assert.equal(estimate.qrMin,400)
  assert.match(makeOrderMessage([stand],products,customer),/Quote Required/)
})
test('order message preserves products, customer details and encoded text for the supplied WhatsApp number',()=>{
  const message=makeOrderMessage([card],products,customer,true)
  for(const value of ['bulk order quote','Glossy NFC','2 QR Codes','Quantity: 3','Additional QR codes per item: 2','Demo Customer','A & B Studio','Test address','110001','no payment has been made'])assert.ok(message.includes(value),value)
  const url=new URL(orderUrl(message))
  assert.equal(url.pathname,'/917018859073')
  assert.equal(url.searchParams.get('text'),message)
})
test('unavailable products and variants prevent preparing a partial order',()=>{
  assert.throws(()=>makeOrderMessage([{...card,variantId:'missing'}],products,customer),/unavailable/)
  assert.throws(()=>makeOrderMessage([],products,customer),/unavailable/)
})
test('stored cart rejects invalid quantities and options; line keys distinguish configurations',()=>{
  assert.deepEqual(restoreCart([card,{...card,quantity:-1},{...card,quantity:1.5},{...card,additionalQr:100},null]),[card])
  assert.notEqual(cartKey(card),cartKey({...card,additionalQr:0}))
  assert.deepEqual(restoreCart({}),[])
})

test('shipping applies once across mixed products and quote totals remain unknown',()=>{
  const other={...card,productId:'matte-nfc-card',variantId:'two-qr',quantity:2,additionalQr:0}
  const total=cartEstimate([{...card,quantity:10,additionalQr:0},other],products)
  assert.equal(total.base,4900);assert.equal(total.shipping,120);assert.equal(total.totalMin,5020)
  assert.equal(cartEstimate([],products).shipping,0)
  assert.equal(cartEstimate([{...card,productId:'slanted-acrylic-stand',variantId:'standard'}],products).totalMin,null)
  const unavailable=products.map(p=>({...p,inquiryAvailability:false}))
  assert.throws(()=>makeOrderMessage([card],unavailable,customer),/unavailable/)
})
