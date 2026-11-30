import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
function configuredClient() {
  if (!url || !key || key.startsWith('sb_secret_')) return null
  try { return createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } }) }
  catch { return null }
}
export const supabase = configuredClient()
export const captchaSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
