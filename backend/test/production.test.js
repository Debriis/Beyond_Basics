const { test } = require('node:test');
const assert = require('node:assert/strict');
const { productionConfiguration } = require('../src/config/production');
const { frontendOrigins } = require('../src/config/origins');
test('production configuration rejects test CAPTCHA keys, insecure origins and browser keys on the server', () => {
  const env = { NODE_ENV: 'production', SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_example_fixture', FRONTEND_URL: 'https://store.example.test', TURNSTILE_SECRET_KEY: 'private-fixture', TURNSTILE_HOSTNAMES: 'store.example.test', TRUST_PROXY: '1', WHATSAPP_NUMBER: '917018859073' };
  assert.ok(productionConfiguration(env).every(check => check.ready));
  const invalid = productionConfiguration({ ...env, SUPABASE_SERVICE_ROLE_KEY: 'sb_publishable_fixture', FRONTEND_URL: 'http://localhost:5173', TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA', TURNSTILE_HOSTNAMES: 'https://store.example.test' });
  assert.equal(invalid.filter(check => !check.ready).length, 4);
  assert.ok(invalid.every(check => !check.message.includes('private-fixture')), 'diagnostics must not expose credentials');
});
test('production CORS allows the store origin and normalizes configured URLs without opening unrelated sites', () => {
  assert.deepEqual(frontendOrigins({NODE_ENV:'production'}),['https://client-1-mridul.vercel.app']);
  assert.deepEqual(frontendOrigins({NODE_ENV:'production',FRONTEND_URL:'https://store.example.test/, https://store.example.test/login'}),['https://store.example.test']);
  assert.deepEqual(frontendOrigins({NODE_ENV:'production',FRONTEND_URL:'*, http://insecure.example.test,not-a-url'}),[]);
});
