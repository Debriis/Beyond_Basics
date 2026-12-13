import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalogHandler } from '../server/catalogCache.ts'
import { publicCatalog } from '../shared/publicCatalog.ts'
import { catalogRequestBase, markCatalogUpdated } from '../src/utils/catalogDelivery.ts'

const read = name => JSON.parse(readFileSync(new URL(`../../backend/src/data/${name}.json`,import.meta.url)))
const fixture = Object.fromEntries(['products','services','profile','branding','projects','socials','faqs'].map(key=>[key,read(key)]))
fixture.categories = [...new Set(fixture.products.map(p=>p.category))]

test('Vercel public response caches only validated catalogue data and never forwards sessions or upstream headers',async()=>{
  let call
  const input=structuredClone(fixture)
  input.orders=[{customer:'private'}];input.products[0].manufacturing=100
  input.products[0].variants[0].cost=99;input.profile.secret='private'
  const handler=createCatalogHandler({origin:'https://origin.example/api',fetcher:async(url,options)=>{
    call={url,options};return Response.json({data:input},{headers:{'Set-Cookie':'bad=session','Authorization':'secret','Cache-Control':'no-store'}})
  }})
  const response=await handler(new Request('https://store.example/api/catalog?target=/admin/orders',{headers:{Authorization:'Bearer private',Cookie:'private=session'}}))
  assert.equal(response.status,200);assert.equal(call.url,'https://origin.example/api/catalog')
  assert.deepEqual(call.options.headers,{Accept:'application/json'})
  assert.equal(response.headers.get('set-cookie'),null);assert.equal(response.headers.get('authorization'),null)
  assert.match(response.headers.get('vercel-cdn-cache-control'),/s-maxage=60.*stale-while-revalidate=300/)
  const body=await response.json();assert.equal(body.data.orders,undefined);assert.equal(body.data.products[0].manufacturing,undefined)
  assert.equal(body.data.products[0].variants[0].cost,undefined);assert.equal(body.data.profile.secret,undefined)
  assert.equal(body.data.products[2].variants[0].price,null)
})

test('private paths, writes, invalid origins, upstream failures and invalid documents are never edge cached',async()=>{
  for(const [url,method,status] of [['https://store.example/api/admin/orders','GET',404],['https://store.example/api/catalog','POST',405]]){
    const r=await createCatalogHandler({origin:'https://origin.example',fetcher:async()=>{throw new Error('Must not fetch')}})(new Request(url,{method}))
    assert.equal(r.status,status);assert.equal(r.headers.get('cache-control'),'no-store')
  }
  for(const fetcher of [async()=>{throw new Error('private internal error')},async()=>new Response('down',{status:503}),async()=>Response.json({data:{products:[]}})]){
    const r=await createCatalogHandler({origin:'https://origin.example',fetcher})(new Request('https://store.example/api/catalog'))
    assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('vercel-cdn-cache-control'),null)
    assert.doesNotMatch(await r.text(),/private internal/)
  }
  const bad=await createCatalogHandler({origin:'http://127.0.0.1',fetcher:async()=>{throw new Error('Must not fetch')}})(new Request('https://store.example/api/catalog'))
  assert.equal(bad.status,503)
})

test('catalogue upstream waits have a bounded cancellation signal; HEAD contains no body',async()=>{
  const start=Date.now()
  const handler=createCatalogHandler({origin:'https://origin.example',timeout:20,fetcher:async(_url,{signal})=>{
    await new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('test deadline')),1000);signal.addEventListener('abort',()=>{clearTimeout(timer);reject(signal.reason)},{once:true})})
  }})
  assert.equal((await handler(new Request('https://store.example/api/catalog'))).status,503);assert.ok(Date.now()-start<800)
  const head=await createCatalogHandler({origin:'https://origin.example',fetcher:async()=>Response.json({data:fixture})})(new Request('https://store.example/api/catalog',{method:'HEAD'}))
  assert.equal(head.status,200);assert.equal(await head.text(),'')
})

test('public sanitization preserves actual edited prices instead of replacing them with seed prices',()=>{
  const input=structuredClone(fixture);input.products[0].variants[0].price=349
  assert.equal(publicCatalog(input).products[0].variants[0].price,349)
  input.products[0].variants[0].price='free';assert.throws(()=>publicCatalog(input),/price/)
})

test('admin catalogue edits bypass stale public edge responses while private API routing stays on the origin',()=>{
  assert.equal(catalogRequestBase(true,'https://origin.example/api',1_000_000),'/api')
  markCatalogUpdated(1_000_000)
  assert.equal(catalogRequestBase(true,'https://origin.example/api',1_000_001),'https://origin.example/api')
  assert.equal(catalogRequestBase(true,'https://origin.example/api',1_360_001),'/api')
  assert.equal(catalogRequestBase(false,'/api',1_360_001),'/api')
})
