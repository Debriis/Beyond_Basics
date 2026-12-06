import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {exhibitionProducts} from '../src/components/nfc/data.ts'
const products=JSON.parse(await readFile(new URL('../../backend/src/data/products.json',import.meta.url),'utf8'))
test('exhibition uses glossy/matte cards followed by slanted and luxury stands',()=>{
  const entries=exhibitionProducts(products)
  assert.equal(entries.length,4)
  assert.deepEqual(entries.map(p=>p.kind),["card","card","slanted","luxury"])
  assert.equal(entries[2].product.variants[0].price,null)
  assert.deepEqual(entries[3].product.variants.map(v=>v.price),[900,1100])
  assert.equal(entries[0].product.id,'premium-nfc-card')
  assert.deepEqual(entries[0].product.variants.map(v=>v.price),[350,400])
  assert.equal(entries[0].front,products[0].images[0])
})
test('new card catalog entries participate without duplicating or rewriting their commerce data',()=>{
  const next={...products[0],id:'future-approved-card',name:'Future approved card'}
  const entries=exhibitionProducts([...products,next])
  assert.equal(entries.length,5)
  assert.equal(entries[4].product,next)
  assert.deepEqual(exhibitionProducts([]),[])
})
