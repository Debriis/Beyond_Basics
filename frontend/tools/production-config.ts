import { Buffer } from 'node:buffer'
import { apiBase } from '../src/utils/apiBase.ts'
export type BrowserEnvironment = Record<string, string | undefined>
function legacyRole(key: string) {
  try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role }
  catch { return undefined }
}
export function assertPublicEnvironment(env: BrowserEnvironment) {
  for (const [name, value] of Object.entries(env)) {
    if (name.startsWith('VITE_') && value && (value.startsWith('sb_secret_') || legacyRole(value) === 'service_role')) {
      throw new Error(`Private Supabase credentials cannot be included in the browser build (${name}). Use a publishable/anon key.`)
    }
  }
}
export function productionChecks(env: BrowserEnvironment) {
  const secureURL = (value: string | undefined) => { try { const url = new URL(value || ''); return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash } catch { return false } }
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
  return [
    {name:'VITE_API_URL',ready:secureURL(env.VITE_API_URL) && /\/api\/?$/.test(apiBase(env.VITE_API_URL)),message:'Set the HTTPS Render API URL; /api is added for a bare origin.'},
    {name:'VITE_SUPABASE_URL',ready:secureURL(env.VITE_SUPABASE_URL),message:'Set the HTTPS Supabase project URL.'},
    {name:'VITE_SUPABASE_PUBLISHABLE_KEY',ready:key.startsWith('sb_publishable_') || legacyRole(key) === 'anon',message:'Use the public publishable/anon key.'},
    {name:'VITE_TURNSTILE_SITE_KEY',ready:Boolean(env.VITE_TURNSTILE_SITE_KEY) && !/^[123]x0{8}/.test(env.VITE_TURNSTILE_SITE_KEY || ''),message:'Set the real public Cloudflare widget site key.'},
  ]
}
