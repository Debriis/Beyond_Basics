const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createCache } = require('../src/services/cache');
const { overviewFilters } = require('../src/services/dashboard');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
test('overview filters validate actual dates, ranges, status and request types', () => {
  assert.deepEqual(overviewFilters({},new Date('2026-12-09T19:00:00Z')),{from:'2026-11-11',to:'2026-12-10',status:'all',type:'all'});
  for(const values of [{from:'2026-02-30'},{from:['2026-01-01']},{from:'2025-01-01',to:'2026-12-10'},{from:'2026-12-10',to:'2026-12-01'},{status:'paid'},{type:'warehouse'}])assert.throws(()=>overviewFilters(values),{status:400});
});
test('disabled Redis and connection failures use the database without changing its result or error',async()=>{
  const disabled=createCache({url:''});assert.equal(await disabled.remember({resource:'test'},async()=>42),42);assert.equal(disabled.stats().bypasses,1);
  const unavailable=createCache({url:'redis://127.0.0.1:1',connectMs:80});
  const start=performance.now();assert.equal(await unavailable.remember({resource:'test'},async()=>42),42);assert.ok(performance.now()-start<1500);
  await unavailable.invalidate('orders');assert.equal(unavailable.stats().bypassing,true);
  await assert.rejects(unavailable.remember({resource:'test'},async()=>{throw new Error('Database error')}),/Database error/);await unavailable.close();
});
test('stalled cache commands have bounded deadlines and fail open',async()=>{
  const fake={isOpen:true,isReady:true,on(){},async connect(){},withCommandOptions(){return {get(){return new Promise(()=>{})}}},destroy(){this.isOpen=false;this.isReady=false}};
  const cache=createCache({url:'redis://fake',commandMs:30,clientFactory:()=>fake});const start=performance.now();
  assert.equal(await cache.remember({resource:'test',tags:['orders']},async()=>99),99);assert.ok(performance.now()-start<500);assert.equal(fake.isOpen,false);await cache.close();
});
test('real Redis: scoped hits, coalescing, cross-worker invalidation, stale-read fencing, TTL and outages', {skip:!process.env.TEST_REDIS_URL}, async()=>{
  const namespace=`bb-test:${randomUUID()}`,options={url:process.env.TEST_REDIS_URL,namespace},a=createCache(options),b=createCache(options);
  const request={resource:'dashboard',scope:'admin:a',tags:['orders'],filters:{from:'2026-12-01'},ttl:1};let reads=0;
  const load=async()=>{reads++;await sleep(25);return {value:reads}};
  try {
    const first=await a.remember(request,load);assert.equal(reads,1);assert.deepEqual(await a.remember(request,load),first);assert.equal(reads,1);
    await a.remember({...request,scope:'admin:b'},load);await a.remember({...request,filters:{from:'2026-12-02'}},load);assert.equal(reads,3);
    await b.invalidate('orders');const values=await Promise.all(Array.from({length:12},()=>a.remember(request,load)));assert.equal(reads,4);assert.ok(values.every(v=>v.value===4));assert.ok(a.stats().coalesced>0);
    // Two processes contend for the same Redis lock; only its owner reads the database.
    await b.invalidate('orders');await Promise.all([a.remember(request,load),b.remember(request,load)]);assert.equal(reads,5);
    await a.invalidate('orders');let release,started;
    const pending=new Promise(resolve=>{started=resolve});
    const old=a.remember(request,()=>{started();return new Promise(resolve=>{release=()=>resolve({value:'before-write'})})});
    await pending;await b.invalidate('orders');release();await old;
    assert.deepEqual(await b.remember(request,async()=>({value:'after-write'})),{value:'after-write'});
    await sleep(1100);assert.deepEqual(await a.remember(request,async()=>({value:'expired'})),{value:'expired'});
    assert.ok(a.stats().hits>0);assert.ok(a.stats().invalidations>0);
  }finally{await a.close();await b.close();}
});
