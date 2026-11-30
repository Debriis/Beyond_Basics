import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'
import { api, apiError } from '../../services/api'
import { nextStatuses, statusLabel } from '../../types/orders'
import type { SavedOrder, OrderStatus, OrderEvent } from '../../types/orders'
import { OrderDetails } from './OrderDetails'

export function ManageOrder({ order, onUpdated, onRefresh }: {
  order: SavedOrder; onUpdated: (order: SavedOrder) => void; onRefresh: () => void
}) {
  const [status, setStatus] = useState<OrderStatus>(nextStatuses[order.status][0] || order.status)
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const [error, setError] = useState(''), [conflict, setConflict] = useState(false)
  const [history, setHistory] = useState<OrderEvent[]>([]), [historyError, setHistoryError] = useState('')
  const [historyAttempt, setHistoryAttempt] = useState(0), [copied, setCopied] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    api.get(`/admin/orders/${order.id}/history`, { signal: controller.signal })
      .then(({ data }) => { setHistory(data.data); setHistoryError('') })
      .catch(error => { if (!controller.signal.aborted) setHistoryError(apiError(error)) })
    return () => controller.abort()
  }, [order.id, order.version, historyAttempt])

  async function update(event: FormEvent) {
    event.preventDefault()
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
    <OrderDetails order={order}/>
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
      {historyError && <div role="alert"><p>{historyError}</p><button className="workspace-text-button" onClick={() => setHistoryAttempt(value => value + 1)}>Retry history</button></div>}
      {history.map(event => <div key={event.id}><strong>{statusLabel[event.from_status]} to {statusLabel[event.to_status]}</strong><p>{new Date(event.created_at).toLocaleString('en-IN')}</p>{event.note && <p>{event.note}</p>}</div>)}
    </section>
  </div>
}
