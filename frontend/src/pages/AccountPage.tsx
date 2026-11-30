import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { api, apiError } from '../services/api'
import type { SavedOrder } from '../types/orders'
import { OrderDetails } from '../components/orders/OrderDetails'
import { usePageTitle } from '../hooks/usePageTitle'
export function AccountPage() {
  usePageTitle('Your orders')
  const auth = useAuth(), navigate = useNavigate()
  const [orders, setOrders] = useState<SavedOrder[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [signingOut, setSigningOut] = useState(false)
  useEffect(() => { let active = true; api.get('/orders').then(({ data }) => { if (active) { setOrders(data.data); setError('') } }).catch(error => { if (active) setError(apiError(error)) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [attempt])
  async function signOut() { if(signingOut)return; setSigningOut(true); try { await auth.signOut(); navigate('/') } catch (error) { setError(apiError(error)); setSigningOut(false) } }
  return <section className="workspace-page account-page"><header className="workspace-header"><div><h1>Your orders.</h1><p>{auth.session?.user.email}</p></div><div className="workspace-actions">{auth.isAdmin && <Link to="/admin" className="workspace-button">Studio dashboard</Link>}<button disabled={loading} onClick={() => { setLoading(true); setAttempt(value => value+1) }} className="workspace-text-button">Refresh orders</button><button disabled={signingOut} onClick={signOut} className="workspace-text-button">{signingOut ? 'Signing out…' : 'Sign out'}</button></div></header>
    {error ? <div role="alert" className="workspace-empty"><p>{error}</p><button className="workspace-button" onClick={() => { setLoading(true); setAttempt(v => v + 1) }}>Retry</button></div> : loading ? <p role="status">Loading your orders…</p> : !orders.length ? <div className="workspace-empty"><h2>Your next connection starts here.</h2><p>No order requests yet.</p><Link to="/products" className="workspace-button">Explore products</Link></div> : <div className="account-orders">{orders.map(order => <article className="workspace-panel" key={order.id}><OrderDetails order={order} customer/></article>)}</div>}
    {orders.length === 100 && <p>Showing your most recent 100 requests. Contact the studio for older orders.</p>}
  </section>
}
