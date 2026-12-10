const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const app=require('../src/app');
const products=require('../src/data/products.json');
const services=require('../src/data/services.json');
let server,base;
const entries=[...products.map(content=>({kind:'products',id:content.id,content:structuredClone(content),version:0})),...services.map(content=>({kind:'services',id:content.id,content,version:0}))];
const enquiries=[];
function from(table){
  let filters=[],single=false,insert,update,kindValues,head=false,start=0,end=Infinity;
  const q={select(_columns,options){head=!!options?.head;return q},eq(k,v){filters.push([k,v]);return q},in(k,v){kindValues=[k,v];return q},order(){return q},range(a,b){start=a;end=b;return q},maybeSingle(){single=true;return q},insert(value){insert=value;return q},update(value){update=value;return q},then(resolve,reject){
    let rows=table==='studio_catalog'?entries:table==='admin_users'?[{user_id:'admin'}]:enquiries;
    if(insert){if(enquiries.some(e=>e.idempotency_key===insert.idempotency_key))return Promise.resolve({error:{code:'23505'}}).then(resolve,reject);const row={...insert,id:randomUUID(),status:'new',version:0};enquiries.push(row);rows=[row]}
    rows=rows.filter(row=>filters.every(([k,v])=>row[k]===v)&&(!kindValues||kindValues[1].includes(row[kindValues[0]])));
    if(update)rows.forEach(row=>Object.assign(row,update));
    return Promise.resolve({data:head?null:single?rows[0]||null:rows.slice(start,end+1),error:null,count:rows.length}).then(resolve,reject);
  }};return q;
}
const db={auth:{getUser:async token=>({data:{user:['admin','customer'].includes(token)?{id:token,email_confirmed_at:'2026-01-01'}:null},error:null})},from,async rpc(name,p){
  if(name==='studio_save_catalog'){
    const row=entries.find(row=>row.kind===p.p_kind&&row.id===p.p_id);
    if(row.version!==p.p_version)return {error:{code:'P0001'}};
    assert.equal(p.p_actor,'admin');row.content=p.p_content;row.version++;return {data:structuredClone(row),error:null};
  }
  if(name==='studio_update_enquiry'){const row=enquiries.find(e=>e.id===p.p_id);if(!row||row.version!==p.p_version)return {error:{code:'P0001'}};Object.assign(row,{status:p.p_status,version:row.version+1});return {data:structuredClone(row),error:null}}
  if(name==='studio_customers')return {data:{items:[],total:0,page:p.p_page,pageSize:25},error:null};
  return {data:{orders:0,customers:0,openEnquiries:enquiries.length,availableProducts:4,knownOrderValue:0,daily:[]},error:null};
}};
before(async()=>{
  app.locals.db=db;app.locals.catalogDb=db;app.locals.studioDb=db;
  app.locals.verifyCaptcha=async(token,action)=>{assert.equal(action,'enquiry');if(token!=='test-verified')throw Object.assign(new Error('Verification failed'),{status:400})};
  server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});base=`http://127.0.0.1:${server.address().port}/api`;
});
after(()=>new Promise(resolve=>server.close(resolve)));
const request=(path,token,method='GET',body,key)=>fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{ }),...(key?{'Idempotency-Key':key}:{})},...(body?{body:JSON.stringify(body)}:{})});
test('managed catalog validates writes, requires admin, persists public reads and rejects stale revisions',async()=>{
  assert.equal((await request('/admin/catalog/products')).status,401);
  const before=await(await request('/admin/catalog/products','admin')).json();assert.equal(before.data.length,4);
  const content=structuredClone(products[0]);content.variants[0].price=375;content.price.min=1;
  assert.equal((await request('/admin/catalog/products/premium-nfc-card','customer','PUT',{version:0,content})).status,403);
  assert.equal((await request('/admin/catalog/products/premium-nfc-card','admin','PUT',{version:0,content:{...content,slug:null}})).status,400);
  const response=await request('/admin/catalog/products/premium-nfc-card','admin','PUT',{version:0,content});assert.equal(response.status,200);
  assert.equal((await response.json()).data.content.price.min,375);
  const visible=(await(await request('/products')).json()).data.find(p=>p.id==='premium-nfc-card');assert.equal(visible.variants[0].price,375);
  assert.equal((await request('/admin/catalog/products/premium-nfc-card','admin','PUT',{version:0,content})).status,409);
});
test('project enquiries require CAPTCHA, persist once and support admin revision-controlled status changes',async()=>{
  const body={name:'Test only',email:'test@example.test',serviceId:'web-digital',message:'Local integration test',captchaToken:'test-verified'},key=randomUUID();
  assert.equal((await request('/enquiries',null,'POST',{...body,captchaToken:'bad'},key)).status,400);
  assert.equal((await request('/enquiries',null,'POST',{...body,serviceId:'missing'},key)).status,400);
  assert.equal((await request('/enquiries',null,'POST',body,key)).status,201);
  assert.equal((await request('/enquiries',null,'POST',body,key)).status,201);assert.equal(enquiries.length,1);
  const row=enquiries[0];assert.equal((await request('/admin/enquiries','customer')).status,403);
  const list=await(await request('/admin/enquiries','admin')).json();assert.equal(list.data.total,1);
  assert.equal((await request(`/admin/enquiries/${row.id}`,'admin','PATCH',{status:'contacted',version:0})).status,200);
  assert.equal(row.status,'contacted');assert.equal(row.version,1);
  assert.equal((await request(`/admin/enquiries/${row.id}`,'admin','PATCH',{status:'closed',version:0})).status,409);
});
test('admin analytics/customer routes paginate and public catalog fails closed on database errors',async()=>{
  assert.equal((await request('/admin/analytics','admin')).status,200);
  assert.equal((await request('/admin/customers?page=2','admin')).status,200);
  assert.equal((await request('/admin/customers?page=-1','admin')).status,400);
  app.locals.catalogDb={from(){return {select(){return this},eq(){return this},order(){return this},then(resolve){return Promise.resolve({data:null,error:{message:'Private database failure'}}).then(resolve)}}}};
  try{const response=await request('/products');assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/Private database failure/)}finally{app.locals.catalogDb=db}
});

test('Redis public reads are invalidated by real admin writes, while authorization is always checked', {skip:!process.env.TEST_REDIS_URL},async()=>{
  const {createCache}=require('../src/services/cache');const cache=createCache({url:process.env.TEST_REDIS_URL,namespace:'bb-api-test:'+randomUUID()});app.locals.cache=cache;
  try{
    const row=entries.find(r=>r.id==='premium-nfc-card'),content=structuredClone(row.content);
    const first=await(await request('/products')).json();await request('/products');assert.ok(cache.stats().hits>0);
    content.variants[0].price=399;assert.equal((await request('/admin/catalog/products/'+row.id,'admin','PUT',{version:row.version,content})).status,200);
    assert.equal((await(await request('/products')).json()).data.find(p=>p.id===row.id).variants[0].price,399);
    assert.notEqual(first.data.find(p=>p.id===row.id).variants[0].price,399);
    assert.equal((await request('/admin/dashboard','admin')).status,200);
    assert.equal((await request('/admin/dashboard','customer')).status,403);
    assert.equal((await request('/admin/cache','customer')).status,403);
    assert.equal((await request('/admin/dashboard?from=2026-02-30','admin')).status,400);
  }finally{delete app.locals.cache;await cache.close();}
});
