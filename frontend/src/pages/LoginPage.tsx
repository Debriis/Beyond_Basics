import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { supabase, captchaSiteKey, signInWithGoogle } from '../services/supabase'
import { Captcha } from '../components/auth/Captcha'
import { usePageTitle } from '../hooks/usePageTitle'
import { accountDestination, callbackFailure, loginCallback } from '../utils/auth'
import './login.css'

type Mode = 'signin' | 'signup' | 'forgot' | 'reset'
const titles = { signin: 'Welcome back.', signup: 'Make it yours.', forgot: 'Forgot password?', reset: 'A fresh start.' }

export function LoginPage({adminPortal=false}:{adminPortal?:boolean}) {
  usePageTitle('Your account')
  const [params] = useSearchParams(), navigate = useNavigate(), auth = useAuth()
  const [mode, setMode] = useState<Mode>(params.get('reset') === '1' ? 'reset' : 'signin')
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [token, setToken] = useState('')
  const [busy, setBusy] = useState<'email' | 'google' | null>(null)
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [resetKey, setResetKey] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [callback] = useState(() => new URLSearchParams(`${location.search.slice(1)}&${location.hash.slice(1)}`))
  const [checkingCallback, setCheckingCallback] = useState(() => ['code', 'error', 'error_code', 'error_description'].some(key => callback.has(key)))
  const next = accountDestination(params.get('next'))

  useEffect(() => {
    if (!checkingCallback || !supabase) return
    let active = true
    const client = supabase
    async function finishCallback() {
      // The browser SDK exchanges the PKCE code during initialization. Never exchange it twice.
      const result = await client.auth.initialize()
      const { data } = await client.auth.getSession()
      if (!active) return
      const failure = callbackFailure(callback)
      if (failure || result.error || !data.session) setError(failure || 'Your sign-in link expired or was opened in another browser. Please sign in again.')
      const clean = new URL(loginCallback(location.origin, next))
      if (mode === 'reset') clean.searchParams.set('reset', '1')
      navigate(`${clean.pathname}${clean.search}`, { replace: true })
      setCheckingCallback(false)
    }
    finishCallback().catch(() => { if (active) { setError('Could not complete sign-in. Please try again.'); setCheckingCallback(false) } })
    return () => { active = false }
  }, [checkingCallback, mode, next, navigate, callback])

  useEffect(() => {
    if (auth.session && mode !== 'reset' && !checkingCallback && !auth.roleLoading && !auth.roleError) {
      if(adminPortal&&!auth.isAdmin)return
      navigate(auth.isAdmin?'/admin/dashboard':next, { replace: true })
    }
  }, [auth.session, auth.roleLoading, auth.roleError, auth.isAdmin, adminPortal, mode, next, navigate, checkingCallback])

  async function google() {
    if (busy || checkingCallback) return
    setBusy('google'); setError(''); setMessage('')
    try { await signInWithGoogle(next) }
    catch (error) { setError(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.'); setBusy(null) }
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); if (!supabase || busy || checkingCallback) return
    if (mode !== 'reset' && !token) { setError('Complete the security verification.'); return }
    setBusy('email'); setError(''); setMessage('')
    try {
      if (mode === 'reset') {
        if (!auth.session) throw new Error('Open a fresh password reset link from your email.')
        const { error } = await supabase.auth.updateUser({ password }); if (error) throw error
        navigate('/account', { replace: true })
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { captchaToken: token, emailRedirectTo: loginCallback(location.origin, next) } }); if (error) throw error
        if (!data.session) setMessage('Check your email to confirm your account. Your selection is saved in this browser.')
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { captchaToken: token, redirectTo: `${location.origin}/login?reset=1` }); if (error) throw error
        setMessage('If an account exists, a password reset link will arrive by email.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: token } }); if (error) throw error
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Sign-in failed. Please try again.') }
    finally { setBusy(null); setToken(''); setResetKey(v => v + 1) }
  }

  function changeMode(value: Mode) {
    setMode(value); setError(''); setMessage(''); setToken(''); setPassword(''); setShowPassword(false); setResetKey(v => v + 1)
  }
  const social = mode === 'signin' || mode === 'signup'
  const blocked = Boolean(busy) || checkingCallback || auth.loading

  return <section className="login-page">
    <div className="login-shell">
      <aside className="login-art" aria-label="Beyond Basic NFC card">
        <div className="login-art-copy"><p>BEYOND<br/>ORDINARY.</p><span>Built for your brand.</span></div>
        <img src="/products/charcoal/card-brand-gloss.png" alt="Green Beyond Basic NFC business card" width="1254" height="1254"/>
        <Link to="/products">Explore the collection</Link>
      </aside>
      <div className="login-content">
        <header><h1>{adminPortal?'Studio access.':titles[mode]}</h1><p>{mode === 'forgot' ? 'We’ll email you a link to reset your password.' : mode === 'reset' ? 'Choose a new password for your account.' : 'Your designs. Your orders. All in one place.'}</p></header>
        {auth.session&&auth.roleError&&<p className="login-error" role="alert">{auth.roleErrorMessage||'Could not check account access.'}<button type="button" className="login-back" onClick={auth.refreshRole}>Retry access check</button></p>}{adminPortal&&auth.session&&!auth.roleLoading&&!auth.roleError&&!auth.isAdmin&&<p className="login-error" role="alert">This account does not have studio administrator access. <Link to="/account">Your account</Link></p>}{error && <p className="login-error" role="alert">{error}</p>}{message && <p className="login-feedback" role="status">{message}</p>}
        {!auth.configured ? <div role="status"><p>Account sign-in is unavailable. Please contact the studio for help with your order.</p><Link className="login-submit" to="/studio">Contact the studio</Link></div> : <>
          {social && <>
            <button className="login-google" type="button" onClick={google} disabled={blocked}>
              <img src="/google-g.png" alt="" width="20" height="20"/>
              <span>{busy === 'google' ? 'Connecting to Google…' : 'Continue with Google'}</span>
            </button>
            <div className="login-divider"><span>or use your email</span></div>
            <div className="login-tabs" role="group" aria-label="Email account access">
              <button type="button" aria-pressed={mode === 'signin'} disabled={blocked} onClick={() => changeMode('signin')}>Sign in</button>
              <button type="button" aria-pressed={mode === 'signup'} disabled={blocked} onClick={() => changeMode('signup')}>Create account</button>
            </div>
          </>}
          {checkingCallback && <p role="status">Completing your sign-in…</p>}
          <form onSubmit={submit} className="login-form" aria-label={mode === 'signup' ? 'Create account with email' : mode === 'forgot' || mode === 'reset' ? 'Password recovery' : 'Sign in with email'} aria-busy={blocked}>
            {mode !== 'reset' && <label htmlFor="login-email">Email address<input id="login-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} maxLength={150} disabled={blocked}/></label>}
            {mode !== 'forgot' && <div className="login-password-field">
              <div className="login-password-label"><label htmlFor="login-password">{mode === 'reset' ? 'New password' : 'Password'}</label>{mode === 'signin' && <button type="button" onClick={() => changeMode('forgot')} disabled={blocked}>Forgot password?</button>}</div>
              <div className="login-password"><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={mode === 'signin' ? 1 : 12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} disabled={blocked} aria-describedby={mode !== 'signin' ? 'password-guidance' : undefined}/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
              {mode !== 'signin' && <p id="password-guidance">Use at least 12 characters.</p>}
            </div>}
            {mode !== 'reset' && <Captcha onToken={setToken} action={mode} resetKey={resetKey}/>}
            <button className="login-submit" disabled={blocked || (mode !== 'reset' && (!token || !captchaSiteKey))}>{busy === 'email' ? 'Please wait…' : { signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Update password' }[mode]}</button>
            {(mode === 'forgot' || mode === 'reset') && <button type="button" className="login-back" onClick={() => changeMode('signin')} disabled={blocked}>Back to sign in</button>}
          </form>
          <Link className="login-privacy" to="/privacy">How we use your information</Link>
        </>}
      </div>
    </div>
  </section>
}
