import { DataSkeleton } from '../ui/DataState'
import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const auth = useAuth(), location = useLocation()
  if (auth.loading) return <div className="workspace-page"><DataSkeleton variant="form" label="Checking your session"/></div>
  if (!auth.session) return <Navigate to={`${admin?'/admin/login':'/login'}?next=${encodeURIComponent(location.pathname + location.search)}`} replace/>
  if (admin && auth.roleLoading) return <div className="workspace-page"><DataSkeleton variant="dashboard" label="Checking admin access"/></div>
  if (admin && auth.roleError) return <section className="workspace-page"><h1>Unable to check access.</h1><p role="alert">{auth.roleErrorMessage || 'Please retry the connection.'}</p><button className="workspace-button" onClick={auth.refreshRole}>Retry</button></section>
  if (admin && !auth.isAdmin) return <section className="workspace-page"><h1>Admin access required.</h1><p>This account does not have permission to manage orders.</p><Link to="/account" className="workspace-button">Your account</Link></section>
  return children
}
