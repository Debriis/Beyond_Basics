import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import axios from 'axios'
import { supabase } from '../services/supabase'
import { api, apiError } from '../services/api'
import { AuthContext } from './useAuth'
import { clearPrivateQueries, clearAdminQueries } from '../services/queryClient'
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [role, setRole] = useState({ user: '', token: '', attempt: -1, admin: false, error: false, message: '' })
  const [attempt, setAttempt] = useState(0)
  const identity = useRef('')
  useEffect(() => {
    if (!supabase) return
    let active = true, receivedEvent = false
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, current) => { if (active) { if(identity.current !== (current?.user.id || ''))clearPrivateQueries();identity.current=current?.user.id || ''; receivedEvent = true; setSession(current); setLoading(false); if (!current) setRole({ user: '', token: '', attempt: -1, admin: false, error: false, message: '' }) } })
    supabase.auth.getSession().then(({ data, error }) => { if (active && !receivedEvent) { setSession(error ? null : data.session); setLoading(false) } }).catch(() => { if (active && !receivedEvent) setLoading(false) })
    return () => { active = false; subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    if (session) api.get('/account', { signal: controller.signal }).then(({ data }) => {
      if (typeof data.data?.isAdmin !== 'boolean') throw new Error('Invalid account response')
      if (!data.data.isAdmin) clearAdminQueries()
      if (!controller.signal.aborted) setRole({ user: session.user.id, token: session.access_token, attempt, admin: data.data.isAdmin, error: false, message: '' })
    }).catch(error => { if (!controller.signal.aborted) {
      if (axios.isAxiosError(error) && error.response?.status===401) void supabase?.auth.signOut({scope:'local'})
      setRole({ user: session.user.id, token: session.access_token, attempt, admin: false, error: true, message: apiError(error) })
    } })
    return () => controller.abort()
  }, [session, attempt])
  const refreshRole = useCallback(() => setAttempt(value => value + 1), [])
  useEffect(()=>{window.addEventListener('beyond-basic:permissions-changed',refreshRole);return()=>window.removeEventListener('beyond-basic:permissions-changed',refreshRole)},[refreshRole])
  async function signOut() { const result = await supabase?.auth.signOut(); if (result?.error) throw result.error; clearPrivateQueries(); setRole({ user: '', token: '', attempt: -1, admin: false, error: false, message: '' }); setSession(null) }
  const roleReady = Boolean(session && role.user === session.user.id && role.token === session.access_token && role.attempt === attempt)
  return <AuthContext.Provider value={{ session, loading, configured: Boolean(supabase), isAdmin: roleReady && role.admin, roleLoading: Boolean(session) && !roleReady, roleError: roleReady && role.error, roleErrorMessage: roleReady ? role.message : '', refreshRole, signOut }}>{children}</AuthContext.Provider>
}
