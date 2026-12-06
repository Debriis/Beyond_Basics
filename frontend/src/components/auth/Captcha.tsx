import { useEffect, useRef, useState } from 'react'
import { captchaSiteKey } from '../../services/supabase'
import { useTheme } from '../../context/useTheme'
type Turnstile = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }
let loading: Promise<void> | undefined
function loadWidget() {
  if (window.turnstile) return Promise.resolve()
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    const failed = () => { clearTimeout(timer); script.remove(); loading = undefined; reject(new Error('Security verification could not load.')) }
    const timer = setTimeout(failed, 15000)
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; script.async = true
    script.onload = () => { clearTimeout(timer); if (window.turnstile) resolve(); else failed() }; script.onerror = failed
    document.head.appendChild(script)
  })
  return loading
}
export function Captcha({ onToken, action, resetKey = 0 }: { onToken: (token: string) => void; action: string; resetKey?: number }) {
  const {theme} = useTheme()
  const container = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!captchaSiteKey) return
    let active = true, id: string | undefined
    onToken('')
    loadWidget().then(() => {
      if (!active || !container.current || !window.turnstile) return
      id = window.turnstile.render(container.current, { sitekey: captchaSiteKey, action, theme, size: 'flexible', callback: (token: string) => { setError(''); onToken(token) }, 'expired-callback': () => onToken(''), 'error-callback': () => { onToken(''); setError('Verification failed. Refresh the challenge and try again.') } })
    }).catch(() => { if (active) setError('Security verification could not load. Check your connection and retry.') })
    return () => { active = false; if (id) window.turnstile?.remove(id) }
  }, [action, resetKey, onToken, attempt, theme])
  return <div className="captcha-field"><div ref={container}/>{(!captchaSiteKey || error) && <p role="alert">{error || 'Security verification is not configured yet. Please contact Beyond Basic.'}</p>}{captchaSiteKey && error && <button className="workspace-text-button" type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }}>Retry security check</button>}</div>
}
