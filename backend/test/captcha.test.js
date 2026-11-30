const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { verifyCaptcha } = require('../src/services/captcha');
const originalFetch = global.fetch;
const original = { NODE_ENV: process.env.NODE_ENV, TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY, TURNSTILE_HOSTNAMES: process.env.TURNSTILE_HOSTNAMES };
after(() => { global.fetch = originalFetch; for (const [key, value] of Object.entries(original)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
test('checkout verification fails closed without production secrets or with public test keys', async () => {
  process.env.NODE_ENV = 'production'; process.env.TURNSTILE_HOSTNAMES = 'shop.example.test'; delete process.env.TURNSTILE_SECRET_KEY;
  await assert.rejects(verifyCaptcha('token', 'checkout'), { status: 503 });
  process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';
  await assert.rejects(verifyCaptcha('token', 'checkout'), { status: 503 });
});
test('checkout verifies success, action and hostname with Cloudflare, and rejects failures', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'private-test-fixture';
  let result = { success: true, action: 'checkout', hostname: 'shop.example.test' };
  global.fetch = async (url, options) => { assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify'); const body = JSON.parse(options.body); assert.equal(body.response, 'token'); assert.equal(body.secret, 'private-test-fixture'); return { ok: true, json: async () => result }; };
  await verifyCaptcha('token', 'checkout');
  for (const patch of [{ success: false }, { action: 'signin' }, { hostname: 'attacker.example.test' }]) {
    result = { success: true, action: 'checkout', hostname: 'shop.example.test', ...patch };
    await assert.rejects(verifyCaptcha('token', 'checkout'), { status: 400 });
  }
  global.fetch = async () => { throw new Error('Offline'); };
  await assert.rejects(verifyCaptcha('token', 'checkout'), { status: 503 });
});
