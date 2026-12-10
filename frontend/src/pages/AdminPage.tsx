import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { RefreshCw, Search } from 'lucide-react'
import { apiError } from '../services/api'
import { orderStatuses, statusLabel } from '../types/orders'
import type { SavedOrder, OrderStatus, OrderSummary, AdminOrderList } from '../types/orders'
import { ManageOrder } from '../components/orders/ManageOrder'
import { useApiQuery } from '../hooks/useApiQuery'
import { DataSkeleton, ErrorState, RefreshState } from '../components/ui/DataState'
import { usePageTitle } from '../hooks/usePageTitle'

export function AdminPage() {
  usePageTitle('Studio dashboard')
  const [params, setParams] = useSearchParams()
  const filter = orderStatuses.includes(params.get('status') as OrderStatus) ? params.get('status') as OrderStatus : 'all'
  const type = ['bulk', 'individual'].includes(params.get('type') || '') ? params.get('type')! : 'all'
  const page = Math.min(10000, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))
  const search = (params.get('search') || '').slice(0, 100)
  const [selected, setSelected] = useState('')
  const query=useApiQuery<AdminOrderList>('/admin/orders','orders',{page,status:filter,type,search}),summaryQuery=useApiQuery<OrderSummary>('/admin/summary','summary')
  const result=query.data||{orders:[],total:0,page:1,pageSize:25},summary=summaryQuery.data,loading=query.isPending,error=query.isError?apiError(query.error):'',summaryError=summaryQuery.isError?apiError(summaryQuery.error):''
  const [feedback,setFeedback]=useState(''),[searchInput,setSearchInput]=useState({committed:search,value:search})
  const detail=useRef<HTMLDivElement>(null)
  const searchDraft=searchInput.committed===search?searchInput.value:search
  useEffect(()=>{if(searchDraft===search)return;const timer=setTimeout(()=>{const next=new URLSearchParams(params);if(searchDraft.trim())next.set('search',searchDraft.trim());else next.delete('search');next.delete('page');setSelected('');setParams(next,{replace:true})},350);return()=>clearTimeout(timer)},[searchDraft,search,params,setParams])

  function change(values: Record<string, string>) {
    const next = new URLSearchParams(params)
    Object.entries(values).forEach(([key, value]) => { if (!value || value === 'all' || key === 'page' && value === '1') next.delete(key); else next.set(key, value) })
    setSelected(''); setFeedback(''); setParams(next)
  }
  function refresh() { void query.refetch(); void summaryQuery.refetch() }
  function updated(order: SavedOrder) { setFeedback(`Order ${order.id.slice(0, 8).toUpperCase()} updated to ${statusLabel[order.status].toLowerCase()}.`); refresh() }
  function submitSearch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const value = String(new FormData(event.currentTarget).get('search') || '').trim(); if (value === search) refresh(); else change({ search: value, page: '1' }) }
  function selectOrder(id: string) {
    setSelected(id)
    if (matchMedia('(max-width: 750px)').matches) requestAnimationFrame(() => { detail.current?.focus({ preventScroll: true }); detail.current?.scrollIntoView({ block: 'start', behavior: 'instant' }) })
  }
  function backToOrders() { const id = selected; setSelected(''); requestAnimationFrame(() => document.getElementById(`order-${id}`)?.focus()) }
  const order = result.orders.find(order => order.id === selected) || result.orders[0]
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize))
  return <section className="workspace-page admin-page" aria-labelledby="dashboard-heading">
    <header className="workspace-header"><div><h1 id="dashboard-heading">Order desk.</h1><p>Review requests. Manage production. Keep customers informed.</p></div><div className="workspace-actions"><Link to="/admin/dashboard" className="workspace-text-button">Overview</Link><Link to="/" className="workspace-text-button">View store</Link><button className="workspace-button secondary" onClick={refresh} disabled={loading}><RefreshCw size={17} aria-hidden="true"/>Refresh</button></div></header>
    <nav className="admin-overview" aria-label="Order overview">
      {[{label:'All requests',value:'all',count:summary?.total},{label:'New requests',value:'new',count:summary?.counts.new},{label:'In production',value:'in_production',count:summary?.counts.in_production},{label:'Ready',value:'ready',count:summary?.counts.ready},{label:'Completed',value:'completed',count:summary?.counts.completed}].map(item => <button key={item.value} aria-current={filter === item.value ? 'page' : undefined} onClick={() => { if (filter !== item.value) change({status:item.value,page:'1'}) }}><span>{item.label}</span><strong>{summaryError ? '—' : item.count ?? '…'}</strong></button>)}
    </nav>
    {summaryError && <p role="status" className="workspace-error">Totals unavailable. <button className="workspace-text-button" onClick={refresh}>Retry totals</button></p>}
    <div className="admin-toolbar">
      <form className="admin-search" onSubmit={submitSearch} key={search}><label htmlFor="order-search">Search orders</label><div><Search size={18} aria-hidden="true"/><input id="order-search" name="search" type="search" value={searchDraft} onChange={event=>setSearchInput({committed:search,value:event.target.value})} maxLength={100} placeholder="Name, email, phone or reference"/><button type="submit">Search</button></div></form>
      <label>Status<select value={filter} onChange={event => change({status:event.target.value,page:'1'})}><option value="all">All statuses</option>{orderStatuses.map(status => <option key={status} value={status}>{statusLabel[status]}</option>)}</select></label>
      <label>Request type<select value={type} onChange={event => change({type:event.target.value,page:'1'})}><option value="all">All requests</option><option value="individual">Individual</option><option value="bulk">Bulk</option></select></label>
    </div>
    <p className="admin-feedback" role="status" aria-live="polite">{feedback}</p><RefreshState fetching={query.isFetching} paused={query.fetchStatus==='paused'} updatedAt={query.dataUpdatedAt}/>{error&&query.data&&<ErrorState message={error} retry={refresh}/>}
    {loading ? <DataSkeleton label="Loading order requests"/> : error && !query.data ? <div className="workspace-empty" role="alert"><h2>Orders could not load.</h2><p>{error}</p><button className="workspace-button" onClick={refresh}>Retry connection</button></div> : !result.orders.length ? <div className="workspace-empty"><h2>{search || filter !== 'all' || type !== 'all' ? 'No matching requests.' : 'Your order desk is ready.'}</h2><p>{search || filter !== 'all' || type !== 'all' ? 'Try another search or clear the filters.' : 'Customer requests will appear here after they submit an order.'}</p>{search || filter !== 'all' || type !== 'all' ? <button className="workspace-button" onClick={() => change({search:'',status:'all',type:'all',page:'1'})}>Clear filters</button> : <Link className="workspace-button secondary" to="/products">View products</Link>}{page > 1 && <button className="workspace-text-button" onClick={() => change({page:'1'})}>Return to first page</button>}</div> : <div className={`admin-layout${selected ? ' has-selection' : ''}`}>
      <div className="admin-order-pane"><div className="admin-list-heading"><h2>Order requests</h2><span>{result.total} {result.total === 1 ? 'request' : 'requests'}</span></div>
        <div className="admin-order-list" role="group" aria-label="Order requests">{result.orders.map(item => <button key={item.id} id={`order-${item.id}`} aria-pressed={order.id === item.id} onClick={() => selectOrder(item.id)}><span><strong>{item.customer.name}</strong><span className={`order-status status-${item.status}`}>{statusLabel[item.status]}</span></span><span>{item.id.slice(0,8).toUpperCase()} · {item.bulk ? 'Bulk request' : 'Individual request'}</span><span className="admin-list-products">{item.items.reduce((sum,line) => sum+line.quantity,0)} items · {item.items.map(line => line.name).join(', ')}</span><span>{new Date(item.created_at).toLocaleDateString('en-IN')}</span></button>)}</div>
        <nav className="admin-pagination" aria-label="Order pages"><button disabled={query.isFetching || page === 1} onClick={() => change({page:String(page-1)})}>Previous</button><span>Page {page} of {pages}</span><button disabled={query.isFetching || page >= pages} onClick={() => change({page:String(page+1)})}>Next</button></nav>
      </div>
      <div className="admin-detail-pane" ref={detail} tabIndex={-1} data-lenis-prevent><button className="workspace-text-button admin-back" onClick={backToOrders}>Back to order requests</button><ManageOrder key={`${order.id}:${order.version}`} order={order} onUpdated={updated} onRefresh={refresh}/></div>
    </div>}
  </section>
}
