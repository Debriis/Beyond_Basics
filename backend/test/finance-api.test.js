const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const app=require('../src/app');
const orderId='20000000-0000-4000-8000-000000000001';
let server,base,member=true,version=0,lookups=0;const invalidations=[];
const doc={lines:[{index:0,productId:'premium-nfc-card',variantId:'one-qr',name:'Card',quantity:1,unitRevenue:35000,manufacturing:null,packaging:null,additional:null}],discount:0,shippingRevenue:12000,shippingCost:null,processingFee:null,orderAdditional:null};
const db={auth:{async getUser(token){return {data:{user:['admin','customer'].includes(token)?{id:token,email_confirmed_at:'2026-01-01'}:null},error:null}}},from(table){let user;const q={select(){return q},eq(k,v){if(k==='user_id')user=v;return q},maybeSingle(){return q},then(resolve,reject){if(table==='admin_users'){lookups++;return Promise.resolve({data:member&&user==='admin'?{user_id:user}:null,error:null}).then(resolve,reject)}return Promise.resolve({data:{document:doc},error:null}).then(resolve,reject)}};return q},async rpc(name,p){
  if(name==='studio_monthly_finance')return {data:{months:[],from:p.p_from,to:p.p_to,unrecognizedOrders:0},error:null};
  if(name==='studio_order_profitability')return {data:{record:{document:doc,version},metrics:{revenue:null,cost:null},contributions:[]},error:null};
  if(p.p_version!==version)return {error:{code:'P0001'}};
  if(name==='studio_save_product_cost')return {data:{...p.p_values,version:++version},error:null};
  if(name==='studio_save_order_finance')return {data:{document:p.p_document,version:++version},error:null};
  throw Error('Unexpected RPC');
}};
before(async()=>{app.locals.db=db;app.locals.cache={remember:async(_options,load)=>load(),invalidate:async(...tags)=>invalidations.push(tags),stats:()=>({})};server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});base=`http://127.0.0.1:${server.address().port}/api`});
after(()=>new Promise(resolve=>server.close(resolve)));
const request=(path,token,body)=>fetch(base+path,{method:body?'PUT':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
test('finance APIs deny anonymous/customer access and recheck membership even for cached reads',async()=>{
  for(const path of ['/admin/finance/monthly',`/admin/finance/orders/${orderId}`,'/admin/finance/products/premium-nfc-card']){
    assert.equal((await request(path)).status,401);assert.equal((await request(path,'customer')).status,403);
  }
  const before=lookups;assert.equal((await request('/admin/finance/monthly','admin')).status,200);assert.equal(lookups-before,1);
  member=false;assert.equal((await request('/admin/finance/monthly','admin')).status,403);member=true;
});
test('finance input validation, stale revisions and mutation invalidation are enforced through HTTP',async()=>{
  assert.equal((await request('/admin/finance/monthly?from=2026-02-30','admin')).status,400);
  const costs={manufacturing:10000,packaging:0,shipping:5000,additional:0,targetMargin:3000,version:0,reason:'Invoice'};
  assert.equal((await request('/admin/finance/products/premium-nfc-card/one-qr','admin',{...costs,manufacturing:-1})).status,400);
  assert.equal((await request('/admin/finance/products/premium-nfc-card/one-qr','admin',costs)).status,200);assert.deepEqual(invalidations.at(-1),['finance']);
  assert.equal((await request('/admin/finance/products/premium-nfc-card/one-qr','admin',costs)).status,409);
  assert.equal((await request(`/admin/finance/orders/${orderId}`,'admin',{...doc,version,reason:'Confirmed carrier fee',shippingCost:8000})).status,200);
  const record=await(await request(`/admin/finance/orders/${orderId}`,'admin')).json();assert.ok(record.data.record.document);assert.equal(invalidations.length,2);
});
