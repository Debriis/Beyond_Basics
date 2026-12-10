const { test, after, before } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
let server, base;
before(async () => { server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); }); base = `http://127.0.0.1:${server.address().port}/api`; });
after(() => new Promise(resolve => server.close(resolve)));
test('all requested collection endpoints return consistent envelopes', async () => {
  for (const route of ['health', 'catalog', 'profile', 'products', 'categories', 'projects', 'socials', 'faqs', 'services', 'branding']) {
    const response = await fetch(`${base}/${route}`); assert.equal(response.status, 200); assert.ok((await response.json()).data);
  }
});
test('one bootstrap response preserves the complete catalog contract', async()=>{
  const {data}=await(await fetch(`${base}/catalog`)).json();
  assert.equal(data.products.length,4);assert.ok(data.services.length);assert.ok(data.profile.name);assert.ok(data.branding.tagline);
  assert.deepEqual(data.categories,[...new Set(data.products.map(p=>p.category))]);
});
test('catalog retains exact prices, unknown prices, and QR ranges', async () => {
  const { data } = await (await fetch(`${base}/products`)).json();
  assert.equal(data.length, 4);
  assert.deepEqual(data[1].variants.map(v=>v.price),[400,450]);
  assert.deepEqual(data[0].variants.map(v => v.price), [350, 400]);
  assert.equal(data[2].variants[0].price, null); assert.equal(data[2].price.min, null);
  assert.deepEqual(data[3].variants.map(v => v.price), [900, 1100]);
  for (const product of data) { assert.equal(product.price.currency, 'INR'); assert.deepEqual(product.customizationOptions.additionalQrPrice, { min: 50, max: 100 }); }
});
test('detail endpoints, missing IDs and invalid IDs behave correctly', async () => {
  for (const path of ['products/premium-nfc-card', 'projects/identity-study']) assert.equal((await fetch(`${base}/${path}`)).status, 200);
  assert.equal((await fetch(`${base}/products/missing`)).status, 404);
  assert.equal((await fetch(`${base}/projects/missing`)).status, 404);
  assert.equal((await fetch(`${base}/products/INVALID!`)).status, 400);
  const response = await fetch(`${base}/missing`); assert.equal(response.status, 404); assert.ok((await response.json()).error.message);
});
test('CORS allows configured local frontend and omits authorization for unrelated origins', async () => {
  const allowed = await fetch(`${base}/health`, { headers: { Origin: 'http://localhost:5173' } }); assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const denied = await fetch(`${base}/health`, { headers: { Origin: 'https://unrelated.example' } }); assert.equal(denied.headers.get('access-control-allow-origin'), null);
});
