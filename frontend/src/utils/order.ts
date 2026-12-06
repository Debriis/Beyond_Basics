import type { Product } from '../types'
import { money } from './inquiry.ts'
export const SHIPPING_CHARGE = 120
export const BUSINESS_WHATSAPP = '917018859073'
export interface CartItem { productId: string; variantId: string; quantity: number; additionalQr: number; destination: string }
export interface Customer { name: string; phone: string; email: string; business: string; address: string; city: string; state: string; pincode: string; notes: string }
export const cartKey = (item: CartItem) => `${item.productId}:${item.variantId}:${item.additionalQr}:${item.destination}`
export function restoreCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is CartItem => item && typeof item.productId === 'string' && /^[a-z0-9-]{1,80}$/.test(item.productId) && typeof item.variantId === 'string' && /^[a-z0-9-]{1,80}$/.test(item.variantId) && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 999 && Number.isInteger(item.additionalQr) && item.additionalQr >= 0 && item.additionalQr <= 20 && typeof item.destination === 'string' && item.destination.length <= 80).slice(0,50)
}
export function resolveCart(items: CartItem[], products: Product[]) {
  return items.map(item => {
    const product = products.find(product => product.id === item.productId)
    const variant = product?.variants.find(variant => variant.id === item.variantId)
    return product && variant && product.inquiryAvailability ? { item, product, variant } : null
  }).filter(entry => entry !== null)
}
export function cartEstimate(items: CartItem[], products: Product[]) {
  const resolved = resolveCart(items, products)
  const totals = resolved.reduce((total, {item,product,variant}) => ({
    base: total.base + (variant.price ?? 0) * item.quantity,
    qrMin: total.qrMin + product.customizationOptions.additionalQrPrice.min * item.additionalQr * item.quantity,
    qrMax: total.qrMax + product.customizationOptions.additionalQrPrice.max * item.additionalQr * item.quantity,
    quoteRequired: total.quoteRequired || variant.price === null,
  }), {base:0,qrMin:0,qrMax:0,quoteRequired:false})
  const shipping = resolved.length ? SHIPPING_CHARGE : 0
  return {...totals,shipping,totalMin:totals.quoteRequired?null:totals.base+totals.qrMin+shipping,totalMax:totals.quoteRequired?null:totals.base+totals.qrMax+shipping}
}
export function makeOrderMessage(items: CartItem[], products: Product[], customer: Customer, bulk = false) {
  const lines = resolveCart(items, products)
  if (!lines.length || lines.length !== items.length) throw new Error('Some items are unavailable. Please review your cart.')
  const estimate = cartEstimate(items, products)
  const productsText = lines.map(({item,product,variant},index) => `${index+1}. ${product.name}\nVariant: ${variant.name}\nQuantity: ${item.quantity}\nBase price each: ${variant.price === null ? 'Quote Required' : money(variant.price)}\nAdditional QR codes per item: ${item.additionalQr}\nDestination: ${item.destination}`).join('\n\n')
  return `Hi Beyond Basic! I'd like to ${bulk ? 'request a bulk order quote' : 'order these products'}.\n\n${productsText}\n\nPRICE ESTIMATE\nKnown base subtotal: ${money(estimate.base)}\nAdditional QR range: ${money(estimate.qrMin)}–${money(estimate.qrMax)}\n${estimate.quoteRequired ? 'Includes products with base prices requiring a quote.' : `Estimated order total: ${money(estimate.totalMin!)}–${money(estimate.totalMax!)}`}\nShipping & Packaging: ₹120 (included once per order). Other customization: to be confirmed.\n\nCUSTOMER DETAILS\nName: ${customer.name}\nPhone: ${customer.phone}\nEmail: ${customer.email || 'Not provided'}\nBusiness: ${customer.business || 'Not provided'}\n\nDELIVERY ADDRESS\n${customer.address}\n${customer.city}, ${customer.state} – ${customer.pincode}\nIndia\n\nNotes: ${customer.notes || 'None'}\n\nPlease confirm the final price, availability, shipping, and payment details. This is an order request; no payment has been made.`
}
export function orderUrl(message: string) { return `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(message)}` }

