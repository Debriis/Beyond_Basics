import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { supabase, captchaSiteKey } from '../services/supabase'
import { Captcha } from '../components/auth/Captcha'
import { usePageTitle } from '../hooks/usePageTitle'
type Mode = 'signin' | 'signup' | 'forgot' | 'reset'
export function LoginPage() {
  usePageTitle('Your account')
  const [params] = useSearchParams(), navigate = useNavigate(), auth = useAuth()
  const [mode, setMode] = useState<Mode>(params.get('reset') === '1' ? 'reset' : 'signin')
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [token, setToken] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState(''), [resetKey, setResetKey] = useState(0)
  const rawNext = params.get('next') || '/account'
  const next = /^\/(cart|checkout|account|admin|products|nfc|bulk-order)([/?#]|$)/.test(rawNext) ? rawNext : '/account'
  useEffect(() => { if (auth.session && mode !== 'reset') navigate(next, { replace: true }) }, [auth.session, mode, next, navigate])
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!supabase || busy) return
    if (mode !== 'reset' && !token) { setError('Complete the security verification.'); return }
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'reset') {
        if (!auth.session) throw new Error('Open a fresh password reset link from your email.')
        const { error } = await supabase.auth.updateUser({ password }); if (error) throw error
        setMessage('Password updated.'); navigate('/account', { replace: true })
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { captchaToken: token, emailRedirectTo: `${location.origin}/login?next=${encodeURIComponent(next)}` } }); if (error) throw error
        if (!data.session) setMessage('Check your email to confirm your account, then return here to sign in. Your selection is saved in this browser.')
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { captchaToken: token, redirectTo: `${location.origin}/login?reset=1` }); if (error) throw error
        setMessage('If an account exists, a password reset link will arrive by email.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: token } }); if (error) throw error
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Sign-in failed. Please try again.') }
    finally { setBusy(false); setToken(''); setResetKey(v => v + 1) }
  }
  function changeMode(value: Mode) { setMode(value); setError(''); setMessage(''); setToken(''); setPassword(''); setResetKey(v => v + 1) }
  const title = { signin: 'Welcome back.', signup: 'Make it yours.', forgot: 'Reset your password.', reset: 'Choose a new password.' }[mode]
  return <section className="workspace-page auth-page"><div className="auth-intro"><h1>{title}</h1><p>Browse freely. Sign in when you’re ready to order and follow your product from request to ready.</p><Link to="/products">Back to the collection</Link></div><div className="auth-form-wrap">
    {!auth.configured ? <div role="status"><h2>Accounts are coming soon.</h2><p>Online ordering is waiting for the Supabase connection. You can still browse the collection or contact the studio.</p><Link className="workspace-button" to="/studio">Contact the studio</Link></div> : <>
      {mode !== 'reset' && <div className="auth-tabs" role="group" aria-label="Account access"><button aria-pressed={mode === 'signin'} onClick={() => changeMode('signin')}>Sign in</button><button aria-pressed={mode === 'signup'} onClick={() => changeMode('signup')}>Create account</button></div>}
      <form onSubmit={submit} className="workspace-form"><h2>{mode === 'signup' ? 'Create your account' : mode === 'forgot' || mode === 'reset' ? 'Password recovery' : 'Sign in to continue'}</h2>
        {mode !== 'reset' && <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} maxLength={150}/></label>}
        {mode !== 'forgot' && <label>{mode === 'reset' ? 'New password' : 'Password'}<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={mode === 'signin' ? 1 : 12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)}/>{mode !== 'signin' && <span>Use at least 12 characters.</span>}</label>}
        {mode !== 'reset' && <Captcha onToken={setToken} action={mode} resetKey={resetKey}/>}
        {error && <p className="workspace-error" role="alert">{error}</p>}{message && <p className="workspace-feedback" role="status">{message}</p>}
        <button className="workspace-button" disabled={busy || (mode !== 'reset' && (!token || !captchaSiteKey))}>{busy ? 'Please wait…' : { signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Update password' }[mode]}</button>
        {mode === 'signin' && <button type="button" className="workspace-text-button" onClick={() => changeMode('forgot')}>Forgot password?</button>}
        <Link className="workspace-text-button" to="/privacy">How we use your information</Link>
      </form></>}
  </div></section>
}
