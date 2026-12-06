import { createClient } from '@supabase/supabase-js'
import { loginCallback, requireGoogleProvider } from '../utils/auth'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
function configuredClient() {
  if (!url || !key || key.startsWith('sb_secret_')) return null
  try { return createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } }) }
  catch { return null }
}
export const supabase = configuredClient()
export const captchaSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''

export async function signInWithGoogle(next: string) {
  if (!supabase) throw new Error('Account sign-in is unavailable. Please contact the studio.')
  await requireGoogleProvider(url, key)
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: loginCallback(window.location.origin, next), queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
}
