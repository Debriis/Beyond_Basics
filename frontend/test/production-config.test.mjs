import test from 'node:test'
import assert from 'node:assert/strict'
import { assertPublicEnvironment, productionChecks } from '../tools/production-config.ts'
import { apiBase } from '../src/utils/apiBase.ts'
test('release builds reject private Supabase keys before they enter the browser bundle', () => {
  assert.throws(() => assertPublicEnvironment({VITE_SUPABASE_PUBLISHABLE_KEY:'sb_secret_fixture'}), /Private Supabase/)
  const jwt = 'header.' + Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url') + '.signature'
  assert.throws(() => assertPublicEnvironment({VITE_ANY_KEY:jwt}), /Private Supabase/)
  assert.doesNotThrow(() => assertPublicEnvironment({VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture'}))
})
test('release checks require deployed API, public Auth and real CAPTCHA configuration', () => {
  const env={VITE_API_URL:'https://backend.example.test/api',VITE_SUPABASE_URL:'https://example.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',VITE_TURNSTILE_SITE_KEY:'0x-real-public-fixture'}
  assert.ok(productionChecks(env).every(check=>check.ready))
  assert.ok(productionChecks({...env,VITE_API_URL:'/api',VITE_TURNSTILE_SITE_KEY:'1x00000000000000000000AA'}).filter(check=>!check.ready).length===2)
})
test('a Render origin gets the API prefix without duplicating configured paths', () => {
  assert.equal(apiBase('https://backend.example.test'),'https://backend.example.test/api')
  assert.equal(apiBase('https://backend.example.test/api/'),'https://backend.example.test/api')
  assert.equal(apiBase('/api/'),'/api'); assert.equal(apiBase(''),'/api')
})
