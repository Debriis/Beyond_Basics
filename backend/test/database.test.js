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
  await db.query('insert into public.admin_users(user_id) values($1)', [admin]);
  await db.query(`insert into public.orders(id,user_id,idempotency_key,customer,items,estimate) values($1,$2,$3,'{}','[{}]','{}')`, [orderId, a, '30000000-0000-4000-8000-000000000001']);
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
