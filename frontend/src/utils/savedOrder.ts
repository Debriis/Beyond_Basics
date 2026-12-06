import type { SavedOrder } from '../types/orders'
import { money } from './inquiry.ts'
export function savedOrderMessage(order: SavedOrder) {
  const customer = order.customer
  return `Hi Beyond Basic! I'd like to discuss order ${order.id}.\n\n${order.items.map(item => `${item.quantity} × ${item.name}\n${item.variant} · ${item.unitPrice === null ? 'Quote required' : money(item.unitPrice) + ' each'}\nExtra QR per item: ${item.additionalQr}\nDestination: ${item.destination}`).join('\n\n')}\n\nName: ${customer.name}\nPhone: ${customer.phone}\nBusiness: ${customer.business || 'Not provided'}\nEmail: ${customer.email || 'Not provided'}\n\nDelivery: ${customer.address}, ${customer.city}, ${customer.state} – ${customer.pincode}\nNotes: ${customer.notes || 'None'}\n\nShipping & Packaging: ${order.estimate.shipping===undefined?'To be confirmed for this earlier order':money(order.estimate.shipping)}.\nThis request is saved in my account. Please confirm final pricing, delivery and payment details.`
}
