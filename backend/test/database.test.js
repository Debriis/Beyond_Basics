const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const a = '10000000-0000-4000-8000-000000000001', b = '10000000-0000-4000-8000-000000000002', admin = '10000000-0000-4000-8000-000000000003';
const orderId = '20000000-0000-4000-8000-000000000001';
let db;
before(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema public,auth to anon,authenticated,service_role;
    grant execute on function auth.uid() to anon,authenticated,service_role;
    insert into auth.users values ('${a}'),('${b}'),('${admin}');`);
  await db.exec(readFileSync(resolve(__dirname, '../../supabase/migrations/202611280001_orders.sql'), 'utf8'));
  await db.exec(readFileSync(resolve(__dirname, '../../supabase/migrations/202612070001_studio.sql'), 'utf8'));
  await db.exec(readFileSync(resolve(__dirname, '../../supabase/migrations/202612070002_studio_seed.sql'), 'utf8'));
  await db.exec(readFileSync(resolve(__dirname, '../../supabase/migrations/202612100001_production_overview.sql'), 'utf8'));
  await db.query('insert into public.admin_users(user_id) values($1)', [admin]);
  await db.query(`insert into public.orders(id,user_id,idempotency_key,customer,items,estimate) values($1,$2,$3,'{}','[{}]','{}')`, [orderId, a, '30000000-0000-4000-8000-000000000001']);
});

test('studio catalog is publicly readable but browser writes and private RPCs are denied', async () => {
  await db.exec('set role anon');
  try {
    assert.equal((await db.query("select * from public.studio_catalog where kind='products'")).rows.length,4);
    await assert.rejects(db.query('select * from public.studio_enquiries'),/permission denied/);
  } finally { await db.exec('reset role'); }
  for(const user of [a,admin])await asUser(user,async()=>{
    await assert.rejects(db.query("update public.studio_catalog set version=100"),/permission denied/);
    await assert.rejects(db.query("insert into public.studio_enquiries(idempotency_key,name,email,service_id,message) values(gen_random_uuid(),'Name','a@example.test','web-digital','Test')"),/permission denied/);
    await assert.rejects(db.query("select public.studio_save_catalog('branding','branding','{}',0,$1)",[user]),/permission denied/);
    await assert.rejects(db.query('select public.studio_customers(1)'),/permission denied/);
    await assert.rejects(db.query('select public.studio_analytics()'),/permission denied/);
  });
});

test('studio catalog updates require membership, enforce revisions, audit changes and preserve edited seed content',async()=>{
  const previous=(await db.query("select content from public.studio_catalog where kind='branding'")).rows[0].content;
  const edited={...previous,tagline:'Admin edited tagline'};
  await db.exec('set role service_role');
  try{
    await assert.rejects(db.query("select public.studio_save_catalog('branding','branding',$1,0,$2)",[edited,a]),/Admin required/);
    await db.query("select public.studio_save_catalog('branding','branding',$1,0,$2)",[edited,admin]);
    await assert.rejects(db.query("select public.studio_save_catalog('branding','branding',$1,0,$2)",[previous,admin]),/Entry changed/);
    assert.equal((await db.query('select * from public.studio_catalog_events')).rows.length,1);
    const {rows}=await db.query('select public.studio_analytics() as stats');
    assert.equal(rows[0].stats.availableProducts,4);
    assert.equal(rows[0].stats.daily.length,30);
    const customers=(await db.query('select public.studio_customers(1) as customers')).rows[0].customers;
    assert.equal(customers.total,1); assert.equal(customers.items[0].user_id,a);
    await db.query("insert into public.studio_enquiries(idempotency_key,name,email,service_id,message) values(gen_random_uuid(),'Test Enquiry','test@example.test','web-digital','Test only')");
  }finally{await db.exec('reset role');}
  await asUser(b,async()=>assert.equal((await db.query('select * from public.studio_enquiries')).rows.length,0));
  await asUser(admin,async()=>assert.equal((await db.query('select * from public.studio_enquiries')).rows.length,1));
  await db.exec(readFileSync(resolve(__dirname,'../../supabase/migrations/202612070002_studio_seed.sql'),'utf8'));
  assert.equal((await db.query("select content->>'tagline' as tagline from public.studio_catalog where kind='branding'")).rows[0].tagline,'Admin edited tagline');
});
after(async () => { await db.close(); });
async function asUser(id, fn) { await db.exec('set role authenticated'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]); try { return await fn(); } finally { await db.exec('reset role'); } }
test('SQL migration enforces order isolation through actual Postgres row policies', async () => {
  await asUser(a, async () => assert.equal((await db.query('select * from public.orders')).rows.length, 1));
  await asUser(b, async () => assert.equal((await db.query('select * from public.orders')).rows.length, 0));
  await asUser(admin, async () => assert.equal((await db.query('select * from public.orders')).rows.length, 1));
  await db.exec('set role anon');
  try { await assert.rejects(db.query('select * from public.orders'), /permission denied/); } finally { await db.exec('reset role'); }
});
test('browser users cannot write orders, grant themselves admin or invoke status RPC', async () => {
  await asUser(a, async () => {
    await assert.rejects(db.query("update public.orders set status='completed'"), /permission denied/);
    await assert.rejects(db.query('insert into public.admin_users(user_id) values($1)', [a]), /permission denied/);
    await assert.rejects(db.query("select public.admin_update_order($1,$2,'accepted',0,'')", [orderId, a]), /permission denied/);
  });
});
test('admin updates are atomic, versioned and audited; invalid or stale changes fail', async () => {
  await db.exec('set role service_role');
  try {
    await assert.rejects(db.query("select public.admin_update_order($1,$2,'accepted',0,'')", [orderId, a]), /Admin required/);
    await assert.rejects(db.query("select public.admin_update_order($1,$2,'completed',0,'')", [orderId, admin]), /Invalid transition/);
    await db.query("select public.admin_update_order($1,$2,'accepted',0,'Artwork approved')", [orderId, admin]);
    await assert.rejects(db.query("select public.admin_update_order($1,$2,'in_production',0,'')", [orderId, admin]), /Order changed/);
    const row = (await db.query('select status,version,customer_note from public.orders where id=$1', [orderId])).rows[0];
    assert.deepEqual(row, { status: 'accepted', version: 1, customer_note: 'Artwork approved' });
    assert.equal((await db.query('select * from public.order_events where order_id=$1', [orderId])).rows.length, 1);
  } finally { await db.exec('reset role'); }
});

test('filtered overview uses India dates, actual snapshots and uncapped aggregates without inventing revenue',async()=>{
  const ids=[];
  try {
    for(const [index,status,base,shipping,quote,stamp] of [[1,'new',700,120,false,'2030-12-09T18:30:00Z'],[2,'completed',400,120,false,'2030-12-10T17:00:00Z'],[3,'cancelled',900,120,false,'2030-12-10T17:00:00Z'],[4,'ready',0,120,true,'2030-12-10T18:29:59Z'],[5,'new',999,120,false,'2030-12-10T18:30:00Z']]){
      const id='40000000-0000-4000-8000-'+String(index).padStart(12,'0');ids.push(id);
      await db.query(`insert into public.orders(id,user_id,idempotency_key,customer,items,estimate,status,created_at) values($1,$2,gen_random_uuid(),$3,$4,$5,$6,$7)`,[id,a,{name:'Test person'},[{productId:'test-card',name:'Test card',quantity:2}],{base,shipping,quoteRequired:quote},status,stamp]);
    }
    await db.exec('set role service_role');
    const stats=(await db.query("select public.studio_dashboard('2030-12-10','2030-12-10','all','all') as stats")).rows[0].stats;
    assert.equal(stats.orders,4);assert.equal(stats.knownOrderValue,1460);assert.equal(stats.quoteRequired,1);assert.equal(stats.counts.cancelled,1);
    assert.equal(stats.daily.length,1);assert.equal(stats.daily[0].value,1460);assert.equal(stats.topProducts[0].units,6);assert.equal(stats.recent.length,4);assert.equal(stats.recent[0].name,'Test person');assert.equal(stats.revenue,undefined);
    const filtered=(await db.query("select public.studio_dashboard('2030-12-10','2030-12-10','completed','individual') as stats")).rows[0].stats;
    assert.equal(filtered.orders,1);assert.equal(filtered.knownOrderValue,520);
    const summary=(await db.query('select public.studio_order_summary() as summary')).rows[0].summary;assert.equal(summary.total,(await db.query('select count(*)::integer n from public.orders')).rows[0].n);
    await assert.rejects(db.query("select public.studio_dashboard('2025-01-01','2030-12-10','all','all')"),/Invalid overview filters/);
  }finally{await db.exec('reset role');for(const id of ids)await db.query('delete from public.orders where id=$1',[id]);}
  await asUser(admin,async()=>await assert.rejects(db.query("select public.studio_dashboard('2030-12-10','2030-12-10','all','all')"),/permission denied/));
});
test('enquiry changes recheck admin, use revision locking and append an atomic audit event',async()=>{
  const row=(await db.query("insert into public.studio_enquiries(idempotency_key,name,email,service_id,message) values(gen_random_uuid(),'Test only','test@example.test','web-digital','Test') returning id")).rows[0];
  await db.exec('set role service_role');
  try{
    await assert.rejects(db.query("select public.studio_update_enquiry($1,$2,'closed',0)",[row.id,a]),/Admin required/);
    const saved=(await db.query("select public.studio_update_enquiry($1,$2,'contacted',0) as item",[row.id,admin])).rows[0].item;assert.equal(saved.version,1);
    await assert.rejects(db.query("select public.studio_update_enquiry($1,$2,'closed',0)",[row.id,admin]),/Enquiry changed/);
    assert.equal((await db.query('select * from public.studio_enquiry_events where enquiry_id=$1',[row.id])).rows.length,1);
  }finally{await db.exec('reset role');}
  await asUser(b,async()=>assert.equal((await db.query('select * from public.studio_enquiry_events where enquiry_id=$1',[row.id])).rows.length,0));
  await asUser(admin,async()=>{await assert.rejects(db.query("select public.studio_update_enquiry($1,$2,'closed',1)",[row.id,admin]),/permission denied/);assert.equal((await db.query('select * from public.studio_enquiry_events where enquiry_id=$1',[row.id])).rows.length,1)});
});
