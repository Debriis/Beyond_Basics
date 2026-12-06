import test from 'node:test'
import assert from 'node:assert/strict'
import { accountDestination, loginCallback, callbackFailure, requireGoogleProvider } from '../src/utils/auth.ts'

test('OAuth preserves the cart destination without permitting external redirects', () => {
  assert.equal(new URL(loginCallback('https://shop.example', '/checkout?order=123')).searchParams.get('next'), '/checkout?order=123')
  for (const unsafe of ['https://evil.test', '//evil.test', '/cart\\evil.test', '/cart\n', '/login?next=//evil.test', null]) assert.equal(accountDestination(unsafe), '/account')
  assert.equal(accountDestination('/cart'), '/cart')
  assert.equal(accountDestination('/products/premium-nfc-card'), '/products/premium-nfc-card')
})

test('callback errors never echo provider data or attacker-controlled descriptions', () => {
  assert.match(callbackFailure(new URLSearchParams('error=access_denied')), /cancelled/)
  const error = callbackFailure(new URLSearchParams('error_description=private-token-value'))
  assert.match(error, /sign in again/); assert.ok(!error.includes('private-token-value'))
  assert.equal(callbackFailure(new URLSearchParams('code=one-time-code')), '')
})

test('Google provider preflight fails closed for disabled, invalid or unreachable Auth settings', async () => {
  for (const body of [{ external: { google: false } }, {}, { external: { google: 'true' } }]) {
    await assert.rejects(requireGoogleProvider('https://auth.example', 'public', async () => Response.json(body)), /not available/)
  }
  await assert.rejects(requireGoogleProvider('https://auth.example', 'public', async () => new Response('error', { status: 500 })), /try again/)
  await assert.rejects(requireGoogleProvider('https://auth.example', 'public', async () => { throw new TypeError('offline') }), /connection/)
  await requireGoogleProvider('https://auth.example/', 'public', async (url, options) => {
    assert.equal(url, 'https://auth.example/auth/v1/settings')
    assert.equal(options.headers.apikey, 'public')
    assert.ok(options.signal)
    return Response.json({ external: { google: true } })
  })
})
