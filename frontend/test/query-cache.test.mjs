import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { queryClient, queryKeys, clearPrivateQueries, invalidateAfterWrite } from '../src/services/queryClient.ts'
import { dateRange } from '../src/utils/dashboard.ts'
afterEach(()=>queryClient.clear())
test('parallel readers share a request and fresh public responses are reused',async()=>{
  let reads=0
  const options={queryKey:queryKeys.catalog,staleTime:30_000,queryFn:async()=>{reads++;await new Promise(r=>setTimeout(r,10));return {products:['one']}}}
  const results=await Promise.all([queryClient.fetchQuery(options),queryClient.fetchQuery(options)])
  assert.equal(reads,1);assert.deepEqual(results[0],results[1]);await queryClient.fetchQuery(options);assert.equal(reads,1)
})
test('order mutations invalidate orders, history, customers and overview without touching the catalog',async()=>{
  const keys=['orders','summary','history','customers','dashboard','catalog'].map(r=>queryKeys.private('a','admin',r))
  keys.forEach(key=>queryClient.setQueryData(key,{version:1}));queryClient.setQueryData(queryKeys.catalog,{products:[]})
  await invalidateAfterWrite('/admin/orders/order-id')
  keys.forEach(key=>assert.equal(queryClient.getQueryState(key).isInvalidated,key[3]!=='catalog'))
  assert.equal(queryClient.getQueryState(queryKeys.catalog).isInvalidated,false)
  await invalidateAfterWrite('/admin/catalog/products/card');assert.equal(queryClient.getQueryState(queryKeys.catalog).isInvalidated,true)
})
test('logout cancels private work and removes all user scopes while preserving public data',async()=>{
  const a=queryKeys.private('a','customer','orders'),b=queryKeys.private('b','admin','customers')
  queryClient.setQueryData(a,['private a']);queryClient.setQueryData(b,['private b']);queryClient.setQueryData(queryKeys.catalog,['public'])
  clearPrivateQueries();assert.equal(queryClient.getQueryData(a),undefined);assert.equal(queryClient.getQueryData(b),undefined);assert.deepEqual(queryClient.getQueryData(queryKeys.catalog),['public'])
  assert.notDeepEqual(a,queryKeys.private('b','customer','orders'))
})
test('cost updates invalidate monthly, product and order profitability without exposing the public catalog',async()=>{
  const keys=['finance-monthly','finance-product','finance-order'].map(r=>queryKeys.private('admin','admin',r));keys.forEach(k=>queryClient.setQueryData(k,{value:1}));queryClient.setQueryData(queryKeys.catalog,{products:[]});
  await invalidateAfterWrite('/admin/finance/products/card/one-qr');keys.forEach(k=>assert.equal(queryClient.getQueryState(k).isInvalidated,true));assert.equal(queryClient.getQueryState(queryKeys.catalog).isInvalidated,false);
});
test('overview presets use India calendar boundaries across months and leap days',()=>{
  assert.deepEqual(dateRange(7,new Date('2026-12-09T19:00:00Z')),{from:'2026-12-04',to:'2026-12-10'})
  assert.deepEqual(dateRange(7,new Date('2028-03-01T00:00:00Z')),{from:'2028-02-24',to:'2028-03-01'})
})
