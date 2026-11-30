import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {exhibitionProducts} from '../src/components/nfc/data.ts'
const products=JSON.parse(await readFile(new URL('../../backend/src/data/products.json',import.meta.url),'utf8'))
test('exhibition uses real card products in card, slanted stand, luxury stand order',()=>{
  const entries=exhibitionProducts(products)
  assert.equal(entries.length,3)
  assert.deepEqual(entries.map(p=>p.kind),["card","slanted","luxury"])
  assert.equal(entries[1].product.variants[0].price,null)
  assert.deepEqual(entries[2].product.variants.map(v=>v.price),[900,1100])
  assert.equal(entries[0].product.id,'premium-nfc-card')
  assert.deepEqual(entries[0].product.variants.map(v=>v.price),[350,400])
  assert.equal(entries[0].front,products[0].images[0])
})
test('new card catalog entries participate without duplicating or rewriting their commerce data',()=>{
  const next={...products[0],id:'future-approved-card',name:'Future approved card'}
  const entries=exhibitionProducts([...products,next])
  assert.equal(entries.length,4)
  assert.equal(entries[3].product,next)
  assert.deepEqual(exhibitionProducts([]),[])
})
