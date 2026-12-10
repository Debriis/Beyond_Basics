const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {randomUUID}=require('node:crypto');
const admin='10000000-0000-4000-8000-000000000003',customer='10000000-0000-4000-8000-000000000001';
const legacy='90000000-0000-4000-8000-000000000001';
let db;
before(async()=>{
  db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;insert into auth.users values('${admin}'),('${customer}');`);
  for(const migration of ['202611280001_orders.sql','202612070001_studio.sql','202612070002_studio_seed.sql','202612100001_production_overview.sql'])await db.exec(readFileSync(resolve(__dirname,'../../supabase/migrations',migration),'utf8'));
  await db.query("insert into public.orders(id,user_id,idempotency_key,customer,items,estimate,status,updated_at) values($1,$2,gen_random_uuid(),'{}',$3,$4,'completed','1999-01-01T00:00:00Z')",[legacy,customer,[{productId:'premium-nfc-card',variantId:'one-qr',name:'Historic card',quantity:1,unitPrice:350,additionalQr:1}],{base:350}]);
  await db.exec(readFileSync(resolve(__dirname,'../../supabase/migrations/202612100002_financial_analytics.sql'),'utf8'));
  await db.exec(readFileSync(resolve(__dirname,'../../supabase/migrations/202612100003_independent_financial_totals.sql'),'utf8'));
  await db.query('insert into public.admin_users(user_id) values($1)',[admin]);
});
after(async()=>db.close());
const cost={manufacturing:10000,packaging:1000,shipping:5000,additional:0,targetMargin:3000};
async function asRole(role,user,fn){await db.exec(`set role ${role}`);if(user)await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);try{return await fn()}finally{await db.exec('reset role')}}
async function newOrder(){const id=randomUUID();await db.query("insert into public.orders(id,user_id,idempotency_key,customer,items,estimate) values($1,$2,gen_random_uuid(),'{}',$3,$4)",[id,customer,[{productId:'premium-nfc-card',variantId:'one-qr',name:'Glossy NFC',quantity:2,unitPrice:350,additionalQr:0}],{base:700,shipping:120}]);return id;}
test('private financial tables and RPCs deny public/customer access and all direct browser writes',async()=>{
  for(const role of ['anon','authenticated'])await asRole(role,customer,async()=>{
    for(const table of ['studio_product_costs','studio_order_financials','studio_finance_events']){
      if(role==='anon')await assert.rejects(db.query(`select * from public.${table}`),/permission denied/);
      else assert.equal((await db.query(`select * from public.${table}`)).rows.length,0);
      await assert.rejects(db.query(`delete from public.${table}`),/permission denied/);
    }
    await assert.rejects(db.query("select public.studio_monthly_finance('2026-01-01','2026-12-31',null)"),/permission denied/);
    await assert.rejects(db.query('select public.studio_finance_metrics($1)',[{}]),/permission denied/);
  });
});
test('legacy backfill never guesses costs, QR revenue or missing historical shipping',async()=>{
  const row=(await db.query('select * from public.studio_order_financials where order_id=$1',[legacy])).rows[0];
  assert.equal(row.source,'legacy');assert.equal(row.document.lines[0].manufacturing,null);assert.equal(row.document.lines[0].unitRevenue,null);assert.equal(row.document.shippingRevenue,null);
});

test('authorized admins can read private snapshots but cannot bypass audited writes through browser roles',async()=>{
  await asRole('authenticated',admin,async()=>{
    assert.equal((await db.query('select * from public.studio_order_financials where order_id=$1',[legacy])).rows.length,1);
    await assert.rejects(db.query("update public.studio_order_financials set version=99 where order_id=$1",[legacy]),/permission denied/);
    await assert.rejects(db.query('select public.studio_save_order_finance($1,$2,0,$3,$4)',[legacy,{},admin,'Browser bypass']),/permission denied/);
  });
});
test('new orders freeze current costs/prices; cost updates cannot rewrite historical profit; snapshots never leak into customer orders',async()=>{
  await asRole('service_role',null,async()=>{
    await assert.rejects(db.query("select public.studio_save_product_cost('premium-nfc-card','one-qr',$1,-1,$2,'Test')",[cost,customer]),/Admin required/);
    await db.query("select public.studio_save_product_cost('premium-nfc-card','one-qr',$1,-1,$2,'Supplier invoice')",[cost,admin]);
  });
  const id=await newOrder();const original=(await db.query('select document from public.studio_order_financials where order_id=$1',[id])).rows[0].document;
  assert.equal(original.lines[0].manufacturing,10000);assert.equal(original.lines[0].unitRevenue,35000);assert.equal(original.shippingCost,null);
  await asRole('service_role',null,async()=>{
    await db.query("select public.studio_save_product_cost('premium-nfc-card','one-qr',$1,0,$2,'New supplier price')",[{...cost,manufacturing:20000},admin]);
    await assert.rejects(db.query("select public.studio_save_product_cost('premium-nfc-card','one-qr',$1,0,$2,'Stale')",[cost,admin]),/Cost changed/);
  });
  assert.deepEqual((await db.query('select document from public.studio_order_financials where order_id=$1',[id])).rows[0].document,original);
  await asRole('authenticated',customer,async()=>{assert.equal((await db.query('select * from public.studio_order_financials')).rows.length,0);assert.equal((await db.query('select items from public.orders where id=$1',[id])).rows[0].items[0].manufacturing,undefined)});
});
test('exact allocation conserves discounts, shipping and fees; missing costs propagate; gross and contribution are different',async()=>{
  const document={lines:[{index:0,productId:'a',name:'A',quantity:1,unitRevenue:10000,manufacturing:4000,packaging:100,additional:0},{index:1,productId:'b',name:'B',quantity:2,unitRevenue:10000,manufacturing:3000,packaging:50,additional:0}],discount:101,shippingRevenue:12000,shippingCost:8000,processingFee:333,orderAdditional:100};
  const rows=(await db.query('select * from public.studio_finance_lines($1)',[document])).rows;
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.discount_share),0),101);assert.equal(rows.reduce((sum,r)=>sum+Number(r.shipping_revenue_share),0),12000);
  const m=(await db.query('select public.studio_finance_metrics($1) m',[document])).rows[0].m;
  assert.equal(m.revenue,41899);assert.equal(m.cogs,10000);assert.equal(m.cost,18633);assert.equal(m.grossProfit,31899);assert.equal(m.contributionProfit,23266);assert.equal(m.netProfit,null);
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.profit),0),m.contributionProfit);
  document.lines[0].manufacturing=null;const missing=(await db.query('select public.studio_finance_metrics($1) m',[document])).rows[0].m;assert.equal(missing.revenue,41899);assert.equal(missing.grossProfit,null);assert.equal(missing.contributionProfit,null);
  document.lines[1].unitRevenue=null;assert.equal((await db.query('select public.studio_finance_metrics($1) m',[document])).rows[0].m.revenue,null);
});
test('financial corrections are versioned/audited; completed-month aggregates use frozen records and never fabricate missing totals',async()=>{
  const id=await newOrder();const row=(await db.query('select * from public.studio_order_financials where order_id=$1',[id])).rows[0];
  const doc={...row.document,shippingCost:8000,processingFee:0,orderAdditional:0};
  await asRole('service_role',null,async()=>{
    await assert.rejects(db.query('select public.studio_save_order_finance($1,$2,0,$3,$4)',[id,{...doc,lines:[{...doc.lines[0],quantity:999}]},admin,'Invalid identity']),/identity/);
    await db.query('select public.studio_save_order_finance($1,$2,0,$3,$4)',[id,doc,admin,'Actual courier invoice']);
    await assert.rejects(db.query('select public.studio_save_order_finance($1,$2,0,$3,$4)',[id,doc,admin,'Stale edit']),/changed/);
  });
  await db.query("update public.orders set status='completed' where id=$1",[id]);await db.query("update public.studio_order_financials set recognized_at='2030-12-01T00:00:00+05:30' where order_id=$1",[id]);
  const result=(await db.query("select public.studio_monthly_finance('2030-12-01','2030-12-31',null) r")).rows[0].r;
  assert.equal(result.months[0].orders,1);assert.equal(result.months[0].revenue,82000);assert.equal(result.months[0].cost,50000);assert.equal(result.months[0].contributionProfit,32000);
  const product=(await db.query("select public.studio_monthly_finance('2030-12-01','2030-12-31','premium-nfc-card') r")).rows[0].r;assert.equal(product.months[0].contributionProfit,32000);
  assert.equal((await db.query("select * from public.studio_finance_events where kind='order' and resource_id=$1",[id])).rows.length,1);
});

test('zero-price and loss orders conserve shared paise without division by zero or inventing a margin',async()=>{
  const doc={lines:[{index:0,productId:'a',quantity:1,unitRevenue:0,manufacturing:100,packaging:0,additional:0},{index:1,productId:'b',quantity:2,unitRevenue:0,manufacturing:100,packaging:0,additional:0}],discount:0,shippingRevenue:1,shippingCost:7,processingFee:0,orderAdditional:0};
  const rows=(await db.query('select * from public.studio_finance_lines($1)',[doc])).rows;
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.shipping_revenue_share),0),1);
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.fulfillment_share),0),7);
  let m=(await db.query('select public.studio_finance_metrics($1) m',[doc])).rows[0].m;
  assert.equal(m.contributionProfit,-306);assert.equal(m.revenue,1);
  doc.shippingRevenue=0;m=(await db.query('select public.studio_finance_metrics($1) m',[doc])).rows[0].m;
  assert.equal(m.contributionMargin,null);assert.equal(m.grossMargin,null);assert.equal(m.contributionProfit,-307);
});

test('known order expenses remain reportable when quoted revenue or its allocation is unknown',async()=>{
  const doc={lines:[{index:0,productId:'quoted',quantity:1,unitRevenue:null,manufacturing:100,packaging:10,additional:0}],discount:0,shippingRevenue:120,shippingCost:70,processingFee:0,orderAdditional:0};
  const m=(await db.query('select public.studio_finance_metrics($1) m',[doc])).rows[0].m;
  assert.equal(m.cost,180);assert.equal(m.cogs,100);assert.equal(m.revenue,null);assert.equal(m.grossProfit,null);assert.equal(m.contributionProfit,null);
  const lines=(await db.query('select * from public.studio_finance_lines($1)',[doc])).rows;
  assert.equal(lines[0].fulfillment_share,null);assert.equal(lines[0].profit,null);
});
