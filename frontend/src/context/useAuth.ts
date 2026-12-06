import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
export interface AuthValue { session: Session | null; loading: boolean; configured: boolean; isAdmin: boolean; roleLoading: boolean; roleError: boolean; roleErrorMessage?: string; refreshRole: () => void; signOut: () => Promise<void> }
export const AuthContext = createContext<AuthValue | null>(null)
export function useAuth() { const auth = useContext(AuthContext); if (!auth) throw new Error('Auth provider is required'); return auth }
