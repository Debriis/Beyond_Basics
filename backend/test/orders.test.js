const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { priceOrder, cleanCustomer } = require('../src/services/order');
const { randomUUID } = require('node:crypto');
const customer = { name: 'Test Customer', phone: '9999999999', email: 'customer@example.test', business: '', address: 'Test address', city: 'Test city', state: 'Test state', pincode: '110001', notes: '' };
const card = { productId: 'premium-nfc-card', variantId: 'two-qr', quantity: 2, additionalQr: 1, destination: 'Instagram', unitPrice: 0 };
let server, base, saved = [], verifications = 0, memberships = [{ user_id: 'admin' }];
const users = { customer: { id: 'owner-a', email_confirmed_at: '2026-01-01' }, other: { id: 'owner-b', email_confirmed_at: '2026-01-01' }, admin: { id: 'admin', email_confirmed_at: '2026-01-01' }, unverified: { id: 'unverified' } };
function query(table) {
  const filters = []; let insert, single = false, head = false, start = 0, end = Infinity, expression = '';
  const builder = {
    select(_fields, options) { head = Boolean(options?.head); return builder; }, eq(key, value) { filters.push([key, value]); return builder; }, order() { return builder; }, limit() { return builder; }, range(from, to) { start = from; end = to; return builder; }, or(value) { expression = value; return builder; },
    maybeSingle() { single = true; return builder; }, single() { single = true; return builder; }, insert(value) { insert = value; return builder; },
    then(resolve, reject) {
      let rows;
      if (insert) { const row = { id: randomUUID(), ...insert, status: 'new' }; saved.push(row); rows = [row]; }
      else rows = table === 'admin_users' ? memberships : saved;
      rows = rows.filter(row => filters.every(([key, value]) => row[key] === value));
      if (expression) { const search = expression.match(/\.ilike\.%([^%]+)%/)?.[1] || ''; rows = rows.filter(row => Object.values(row.customer || {}).some(value => String(value).toLowerCase().includes(search.toLowerCase()))); }
      const count = rows.length; rows = rows.slice(start, end + 1);
      return Promise.resolve({ data: head ? null : single ? rows[0] || null : rows, error: null, count }).then(resolve, reject);
    },
  }; return builder;
}
before(async () => {
  app.locals.db = { auth: { getUser: async token => ({ data: { user: users[token] || null }, error: null }) }, from: query, async rpc(name){assert.equal(name,'studio_order_summary');const counts=Object.fromEntries(['new','accepted','in_production','ready','completed','declined','cancelled'].map(status=>[status,saved.filter(o=>o.status===status).length]));return {data:{counts,total:saved.length},error:null}} };
  app.locals.verifyCaptcha = async token => { verifications++; if (token !== 'verified-test-token') throw Object.assign(new Error('Verification failed'), { status: 400 }); };
  server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => new Promise(resolve => server.close(resolve)));
const request = (path, token, options = {}) => fetch(base + path, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
test('server prices ignore client prices and preserve unknown bases and QR ranges', () => {
  const result = priceOrder([card]); assert.equal(result.items[0].unitPrice, 400); assert.deepEqual(result.estimate, { base: 800, qrMin: 100, qrMax: 200, shipping:120, totalMin:1020, totalMax:1120, quoteRequired: false, currency: 'INR' });
  const quote = priceOrder([{ ...card, productId: 'slanted-acrylic-stand', variantId: 'standard' }]); assert.equal(quote.items[0].unitPrice, null); assert.equal(quote.estimate.quoteRequired, true);
  for (const bad of [{ ...card, quantity: 0 }, { ...card, quantity: 1.5 }, { ...card, additionalQr: 21 }, { ...card, destination: '<script>' }, { ...card, variantId: 'missing' }]) assert.throws(() => priceOrder([bad]));
  assert.throws(() => cleanCustomer({ ...customer, pincode: '000000' }));
});
test('anonymous, expired and unverified sessions cannot order', async () => {
  for (const token of [null, 'expired', 'unverified']) assert.equal((await request('/orders', token)).status, 401);
  assert.equal((await request('/account', null)).headers.get('cache-control'), 'no-store');
});
test('customer cannot access admin endpoints or elevate through a request body', async () => {
  assert.equal((await request('/admin/orders', 'customer')).status, 403);
  assert.equal((await request('/admin/orders/' + randomUUID(), 'customer', { method: 'PATCH', body: JSON.stringify({ role: 'admin', status: 'accepted', version: 0, note: '' }) })).status, 403);
  assert.equal((await request('/admin/summary', 'customer')).status, 403);
  for(const path of ['/admin/analytics','/admin/customers','/admin/enquiries','/admin/catalog/products','/admin/catalog/content'])assert.equal((await request(path,'customer')).status,403);
  assert.equal((await request('/admin/catalog/products/premium-nfc-card','customer',{method:'PUT',body:JSON.stringify({role:'admin',version:0,content:{}})})).status,403);
});
test('CAPTCHA is enforced; duplicate retries return the same saved request', async () => {
  const key = randomUUID(); const options = token => ({ method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify({ items: [card], customer, bulk: false, captchaToken: token }) });
  assert.equal((await request('/orders', 'customer', options('bad'))).status, 400);
  const response = await request('/orders', 'customer', options('verified-test-token')); assert.equal(response.status, 201);
  const { data } = await response.json(); assert.equal(data.user_id, 'owner-a'); assert.equal(data.estimate.base, 800);
  const previous = verifications;
  const duplicate = await request('/orders', 'customer', options('already-consumed-token')); assert.equal(duplicate.status, 200); assert.equal((await duplicate.json()).data.id, data.id); assert.equal(verifications, previous);
});
test('customers see their own orders and admins can list all requests', async () => {
  assert.equal((await (await request('/orders', 'customer')).json()).data.length, 1);
  assert.equal((await (await request('/orders', 'other')).json()).data.length, 0);
  assert.equal((await request('/admin/orders', 'admin')).status, 200);
});
test('admin summary and filters use all matching orders with stable pagination', async () => {
  const previous = saved;
  saved = Array.from({ length: 31 }, (_, index) => ({ id: randomUUID(), status: index < 28 ? 'new' : 'ready', bulk: index < 28, customer: { ...customer, name: index < 28 ? 'Bulk Studio' : 'Retail Customer' } }));
  try {
    const { data: summary } = await (await request('/admin/summary', 'admin')).json();
    assert.equal(summary.total, 31); assert.equal(summary.counts.new, 28); assert.equal(summary.counts.ready, 3);
    const { data: list } = await (await request('/admin/orders?status=new&type=bulk&search=Studio&page=2', 'admin')).json();
    assert.equal(list.total, 28); assert.equal(list.orders.length, 3); assert.equal(list.pageSize, 25);
    assert.ok(list.orders.every(order => order.bulk && order.status === 'new'));
    assert.equal((await request('/admin/orders?search=x),status.eq.ready', 'admin')).status, 400);
  } finally { saved = previous; }
});
test('revoking admin membership takes effect on the next request', async () => {
  memberships = [];
  try { assert.equal((await request('/admin/summary', 'admin')).status, 403); }
  finally { memberships = [{ user_id: 'admin' }]; }
});
