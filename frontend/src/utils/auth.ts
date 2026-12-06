/** Only return to customer routes on this site after authentication. */
export function accountDestination(value: string | null) {
  if (!value || [...value].some(character => character === '\\' || character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '/account'
  return /^\/(cart|checkout|account|admin|products|nfc|bulk-order)([/?#]|$)/.test(value) ? value : '/account'
}

export function loginCallback(origin: string, next: string) {
  const url = new URL('/login', origin)
  url.searchParams.set('next', accountDestination(next))
  return url.href
}

export function callbackFailure(params: URLSearchParams) {
  if (params.get('error') === 'access_denied') return 'Google sign-in was cancelled. Try again or use your email.'
  if (['error', 'error_code', 'error_description'].some(key => params.has(key))) return 'This sign-in link could not be verified. Please sign in again.'
  return ''
}

/** Public Auth settings; never read or expose Google client secrets in the browser. */
export async function requireGoogleProvider(url: string, publicKey: string, request: typeof fetch = fetch) {
  let response: Response
  try {
    response = await request(`${url.replace(/\/$/, '')}/auth/v1/settings`, {
      headers: { apikey: publicKey }, signal: AbortSignal.timeout(8000),
    })
  } catch { throw new Error('Could not connect to Google sign-in. Check your connection and try again.') }
  if (!response.ok) throw new Error('Could not check Google sign-in. Please try again or use your email.')
  const settings = await response.json().catch(() => null)
  if (settings?.external?.google !== true) throw new Error('Google sign-in is not available yet. Please use your email for now.')
}
