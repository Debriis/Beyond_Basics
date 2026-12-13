import { money } from '../../utils/inquiry'
import type { SavedOrder } from '../../types/orders'
import { statusLabel } from '../../types/orders'
import { OrderProgress } from './OrderProgress'
export function OrderDetails({ order, customer = false }: { order: SavedOrder; customer?: boolean }) {
  return <div className="saved-order-details"><div className="saved-order-top"><h2>Order {order.id.slice(0, 8).toUpperCase()}</h2><span className={`order-status status-${order.status}`}>{statusLabel[order.status]}</span></div>
    <p className="workspace-muted">{new Date(order.created_at).toLocaleString('en-IN')}{order.bulk ? ' · Bulk request' : ''}</p>
    {customer && <OrderProgress status={order.status}/>}
    <ul className="saved-order-items">{order.items.map((item, index) => <li key={index}><img src={item.image} alt="" loading="lazy"/><div><strong>{item.quantity} × {item.name}</strong><p>{item.variant} · {item.additionalQr} extra QR per item</p><p>{item.destination}</p></div><span>{item.unitPrice === null ? 'Quote required' : money(item.unitPrice * item.quantity)}</span></li>)}</ul>
    <dl className="saved-order-prices"><div><dt>Known base subtotal</dt><dd>{money(order.estimate.base)}</dd></div><div><dt>Additional QR estimate</dt><dd>{money(order.estimate.qrMin)}–{money(order.estimate.qrMax)}</dd></div><div><dt>Shipping & Packaging</dt><dd>{order.estimate.shipping===undefined?'Not set on this earlier order':money(order.estimate.shipping)}</dd></div><div><dt>Order estimate</dt><dd>{order.estimate.quoteRequired ? 'Quote required' : `${money(order.estimate.base + order.estimate.qrMin + (order.estimate.shipping||0))}–${money(order.estimate.base + order.estimate.qrMax + (order.estimate.shipping||0))}`}</dd></div></dl>
    {customer&&<p className="workspace-muted">Shipping includes secure packaging and delivery. Final customization and payment are confirmed separately.</p>}
    {order.customer_note && <div className="order-customer-note"><h3>Update from the studio</h3><p>{order.customer_note}</p></div>}
    {customer && <details className="account-delivery"><summary>Delivery & design details</summary><p>{order.customer.name}<br/>{order.customer.address}<br/>{order.customer.city}, {order.customer.state} — {order.customer.pincode}</p>{order.customer.notes && <p>{order.customer.notes}</p>}</details>}
    {!customer && <div className="admin-customer"><h3>Customer & delivery</h3><p>{order.customer.name}{order.customer.business && ` · ${order.customer.business}`}</p><p>{order.customer.phone}<br/>{order.customer.email}</p><p>{order.customer.address}<br/>{order.customer.city}, {order.customer.state} — {order.customer.pincode}</p>{order.customer.notes && <><h3>Design notes</h3><p>{order.customer.notes}</p></>}</div>}
  </div>
}
