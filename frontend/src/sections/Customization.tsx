import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type { Product, Profile } from '../types'
import { makeInquiry, money, whatsappLink } from '../utils/inquiry'

export function Customization({ products, profile, selection, onSelection }: { products: Product[]; profile: Profile; selection: { product: string; variant: string }; onSelection: (id: string, variant?: string) => void }) {
  const product = products.find(item => item.id === selection.product) || products[0]
  const variant = product.variants.find(item => item.id === selection.variant) || product.variants[0]
  const [additional, setAdditional] = useState(0)
  const [destination, setDestination] = useState('Google Reviews')
  const [business, setBusiness] = useState('')
  const [notes, setNotes] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [copiedMessage, setCopiedMessage] = useState('')
  const range = product.customizationOptions.additionalQrPrice
  const selectedDestination=product.customizationOptions.destinations.includes(destination)?destination:product.customizationOptions.destinations[0]
  const message = makeInquiry(product, variant.id, additional, selectedDestination, business, notes)
  const whatsapp = whatsappLink(profile.whatsapp, message)
  const visibleStatus = copiedMessage === message ? copyStatus : ''

  async function copy() {
    setCopiedMessage(message)
    try { await navigator.clipboard.writeText(message); setCopyStatus('Copied. Paste your inquiry into your message to Beyond Basic.') }
    catch { setCopyStatus('Copy unavailable. Open the message preview below and copy the text manually.') }
  }

  return <div className="customization">
    <h1>Make it yours.</h1><p className="panel-intro">Choose the object. Tell us the details. We’ll confirm the possibilities.</p>
    <div className="custom-layout"><div className="custom-preview"><div className="custom-visual"><div className="product-visual supplied-visual"><img src={product.images[0]} alt={product.imageDescriptions?.[0]||product.name}/></div></div><div className="quote-breakdown"><h3>Your selection</h3><div><span>Base · {variant.name}</span><b>{variant.price === null ? 'Quote Required' : money(variant.price)}</b></div><div><span>{additional} additional QR codes</span><b>{additional ? `${money(additional * range.min)}–${money(additional * range.max)}` : '₹0'}</b></div><div><span>Shipping & Packaging</span><b>₹120</b></div><div className="estimate"><span>{variant.price === null ? 'Final pricing' : 'Estimated range'}</span><strong>{variant.price === null ? 'Quote Required' : `${money(variant.price + additional * range.min + 120)}${additional ? `–${money(variant.price + additional * range.max + 120)}` : ''}`}</strong></div><p className="form-guidance">{variant.price === null ? 'Base price requires a quote. Extra QR charges are shown separately.' : 'Base price, extra QR estimate and ₹120 shipping including packaging.'} An inquiry estimate, not a final invoice. Other customization requirements need confirmation.</p></div></div>
      <form className="custom-form" onSubmit={event => { event.preventDefault(); void copy() }}>
        <div className="field-row"><label>Product<select value={product.id} onChange={event => onSelection(event.target.value)}>{products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Variant<select value={variant.id} onChange={event => onSelection(product.id, event.target.value)}>{product.variants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
        <div className="field-row"><label>Additional QR codes<input type="number" min="0" max="20" value={additional} onChange={event => setAdditional(Math.min(20, Math.max(0, Math.trunc(Number(event.target.value) || 0))))}/><p className="form-guidance">₹50–₹100 per additional code</p></label><label>Destination<select value={selectedDestination} onChange={event => setDestination(event.target.value)}>{product.customizationOptions.destinations.map(item => <option key={item}>{item}</option>)}</select></label></div>
        <label>Business name<input maxLength={80} value={business} onChange={event => setBusiness(event.target.value)} placeholder="Your business name"/></label>
        <label>Customization notes (optional)<textarea rows={3} maxLength={1500} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Brand colors, design ideas, destination links…"/></label>
        <details className="inquiry-preview"><summary>Review inquiry message </summary><textarea aria-label="Inquiry message to copy" readOnly value={message} rows={10}/></details>
        <button type="submit" className="solid-button">{visibleStatus.startsWith('Copied') ? <Check size={16}/> : <Copy size={16}/>}Copy inquiry</button><p className="copy-status" role="status">{visibleStatus}</p>
        <a className="primary-link" href={whatsapp || 'https://www.instagram.com/beyondbasic.af/'} target="_blank" rel="noopener noreferrer">{whatsapp ? 'Send via WhatsApp' : 'DM Beyond Basic'}</a><p className="form-guidance">Instagram may require you to paste the copied message manually. No order is placed here. Final prices and ordering details are confirmed directly.</p>
      </form>
    </div>
  </div>
}
