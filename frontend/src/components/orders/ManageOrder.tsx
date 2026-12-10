import { useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { api, apiError } from '../../services/api'
import { nextStatuses, statusLabel } from '../../types/orders'
import type { SavedOrder, OrderStatus, OrderEvent } from '../../types/orders'
import { useApiQuery } from '../../hooks/useApiQuery'
import { DataSkeleton, ErrorState } from '../ui/DataState'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { OrderFinance } from '../finance/OrderFinance'
import { OrderDetails } from './OrderDetails'

export function ManageOrder({ order, onUpdated, onRefresh }: {
  order: SavedOrder; onUpdated: (order: SavedOrder) => void; onRefresh: () => void
}) {
  const [status, setStatus] = useState<OrderStatus>(nextStatuses[order.status][0] || order.status)
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const [error, setError] = useState(''), [conflict, setConflict] = useState(false)
  const query=useApiQuery<OrderEvent[]>(`/admin/orders/${order.id}/history`,'history',{id:order.id,version:order.version}),history=query.data||[]
  const [copied,setCopied]=useState(false),[confirm,setConfirm]=useState(false)
  function update(event:FormEvent){event.preventDefault();if(status==='declined'||status==='cancelled'){setConfirm(true);return}void save()}
  async function save() {
    setConfirm(false)
    if (busy) return
    setBusy(true); setError(''); setConflict(false)
    try {
      const { data } = await api.patch(`/admin/orders/${order.id}`, { status, note, version: order.version })
      onUpdated(data.data)
    } catch (error) {
      setError(apiError(error)); setConflict(axios.isAxiosError(error) && error.response?.status === 409)
    } finally { setBusy(false) }
  }

  async function copyReference() {
    try { await navigator.clipboard.writeText(order.id); setCopied(true) }
    catch { setError('Could not copy. You can select the full reference below.') }
  }
  return <div className="workspace-panel admin-detail">
    <div className="admin-reference"><span>Full reference: {order.id}</span><button className="workspace-text-button" onClick={copyReference}>{copied ? 'Copied' : 'Copy reference'}</button></div>
    {confirm&&<ConfirmDialog title={`Mark this order as ${statusLabel[status].toLowerCase()}?`} message="This closes the request. The customer will see this status and your note in their account." action={`Confirm ${statusLabel[status].toLowerCase()}`} onClose={()=>setConfirm(false)} onConfirm={()=>void save()}/>}
    <OrderDetails order={order}/>
    <OrderFinance orderId={order.id}/>
    <div className="admin-contact-actions">
      <a className="workspace-button secondary" href={`tel:${order.customer.phone.replace(/[^+\d]/g, '')}`}>Call customer</a>
      {order.customer.email && <a className="workspace-button secondary" href={`mailto:${encodeURIComponent(order.customer.email)}`}>Email customer</a>}
    </div>
    {nextStatuses[order.status].length ? <form className="workspace-form admin-update" onSubmit={update}>
      <h3>Move this order forward</h3>
      <label>Next status<select value={status} disabled={busy} onChange={event => setStatus(event.target.value as OrderStatus)}>{nextStatuses[order.status].map(value => <option key={value} value={value}>{statusLabel[value]}</option>)}</select></label>
      <label>Update for the customer (optional)<textarea value={note} disabled={busy} onChange={event => setNote(event.target.value)} maxLength={1000} rows={3} placeholder="Artwork approved, production progress or collection details…"/></label>
      <p className="workspace-muted">This note appears in the customer’s account.</p>
      {error && <div role="alert" className="workspace-error"><p>{error}</p>{conflict && <button type="button" className="workspace-text-button" onClick={onRefresh}>Load the latest order</button>}</div>}
      <button className="workspace-button" disabled={busy || conflict}>{busy ? 'Saving update…' : `Save as ${statusLabel[status].toLowerCase()}`}</button>
    </form> : <p className="workspace-feedback">This order is {statusLabel[order.status].toLowerCase()}.</p>}
    <section className="order-history" aria-label="Order history"><h3>Order history</h3>
      <div><strong>Request received</strong><p>{new Date(order.created_at).toLocaleString('en-IN')}</p></div>
      {query.isError&&<ErrorState message={apiError(query.error)} retry={()=>void query.refetch()}/>}
      {query.isPending&&<DataSkeleton label="Loading order history"/>}
      {history.map(event => <div key={event.id}><strong>{statusLabel[event.from_status]} to {statusLabel[event.to_status]}</strong><p>{new Date(event.created_at).toLocaleString('en-IN')}</p>{event.note && <p>{event.note}</p>}</div>)}
    </section>
  </div>
}
