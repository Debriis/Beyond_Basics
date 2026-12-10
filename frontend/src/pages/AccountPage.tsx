import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { apiError } from '../services/api'
import type { SavedOrder } from '../types/orders'
import { OrderDetails } from '../components/orders/OrderDetails'
import { useApiQuery } from '../hooks/useApiQuery'
import { DataSkeleton, ErrorState, RefreshState } from '../components/ui/DataState'
import { usePageTitle } from '../hooks/usePageTitle'
export function AccountPage() {
  usePageTitle('Your orders')
  const auth = useAuth(), navigate = useNavigate()
  const query=useApiQuery<SavedOrder[]>('/orders','orders',{},'customer'),orders=query.data||[],loading=query.isPending
  const [error,setError]=useState(''),[signingOut,setSigningOut]=useState(false)
  async function signOut() { if(signingOut)return; setSigningOut(true); try { await auth.signOut(); navigate('/') } catch (error) { setError(apiError(error)); setSigningOut(false) } }
  return <section className="workspace-page account-page"><header className="workspace-header"><div><h1>Your orders.</h1><p>{auth.session?.user.email}</p></div><div className="workspace-actions">{auth.isAdmin && <Link to="/admin" className="workspace-button">Studio dashboard</Link>}<button disabled={query.isFetching} onClick={() => void query.refetch()} className="workspace-text-button">Refresh orders</button><button disabled={signingOut} onClick={signOut} className="workspace-text-button">{signingOut ? 'Signing out…' : 'Sign out'}</button></div></header>
    {(error||query.isError)&&<ErrorState message={error||apiError(query.error)} retry={()=>void query.refetch()}/>}<RefreshState fetching={query.isFetching} paused={query.fetchStatus==='paused'} updatedAt={query.dataUpdatedAt}/>
    {loading ? <DataSkeleton variant="detail" label="Loading your orders"/> : query.isError&&!query.data?null : !orders.length ? <div className="workspace-empty"><h2>Your next connection starts here.</h2><p>No order requests yet.</p><Link to="/products" className="workspace-button">Explore products</Link></div> : <div className="account-orders">{orders.map(order => <article className="workspace-panel" key={order.id}><OrderDetails order={order} customer/></article>)}</div>}
    {orders.length === 100 && <p>Showing your most recent 100 requests. Contact the studio for older orders.</p>}
  </section>
}
