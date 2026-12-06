import type { Product } from '../types'
export const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
export function makeInquiry(product: Product, variantId: string, additional: number, destination: string, business: string, notes: string) {
  const variant = product.variants.find(v => v.id === variantId) || product.variants[0]
  return `Hi Beyond Basic! I'm interested in the ${product.name} (${variant.name} — ${variant.price === null ? 'Quote Required' : money(variant.price)}).\n\nBusiness Name: ${business || 'Not specified'}\nProduct: ${product.name}\nVariant: ${variant.name}\nAdditional QR Codes: ${additional}\nDestination: ${destination}\nCustomization Notes: ${notes || 'None'}\nShipping & Packaging: ₹120 per order, including secure packaging and delivery.\n\nPlease share the final price and ordering details.`
}
export function whatsappLink(number: string | null, message: string) {
  return number && /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null
}
