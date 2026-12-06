const { test } = require('node:test');
const assert = require('node:assert/strict');
const { authenticate } = require('../src/middleware/auth');
const check = async result => {
  const req = { headers: { authorization: 'Bearer test-session' }, app: { locals: { db: { auth: { getUser: async () => result } } } } };
  let failure;
  await authenticate(req, {}, error => { failure = error; });
  return { failure, req };
};
test('server key rejection is a configuration failure, never an unverified-email claim or a secret disclosure', async () => {
  const { failure } = await check({ error: { status: 401, message: 'Invalid API key: PRIVATE_FIXTURE' } });
  assert.equal(failure.status, 503);
  assert.match(failure.message, /server Supabase connection/);
  assert.ok(!failure.message.includes('PRIVATE_FIXTURE'));
});
test('upstream outages and invalid sessions are distinct, and unconfirmed emails remain blocked', async () => {
  assert.equal((await check({ error: { status: 503, message: 'unavailable' } })).failure.status, 503);
  assert.equal((await check({ error: { status: 401, message: 'bad jwt' } })).failure.status, 401);
  assert.match((await check({ data: { user: { id: 'unverified' } } })).failure.message, /confirm your email/);
  const verified = await check({ data: { user: { id: 'verified', email_confirmed_at: '2026-01-01' } } });
  assert.equal(verified.failure, undefined); assert.equal(verified.req.user.id, 'verified');
});
