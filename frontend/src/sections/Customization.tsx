import { useState } from 'react'
import { Copy, Check, ArrowUpRight } from 'lucide-react'
import type { Product, Profile } from '../types'
import { makeInquiry, money, whatsappLink } from '../utils/inquiry'
import { ProductVisual } from '../components/products/ProductVisual'
import { productKind } from '../utils/products'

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
  const message = makeInquiry(product, variant.id, additional, destination, business, notes)
  const whatsapp = whatsappLink(profile.whatsapp, message)
  const visibleStatus = copiedMessage === message ? copyStatus : ''

  async function copy() {
    setCopiedMessage(message)
    try { await navigator.clipboard.writeText(message); setCopyStatus('Copied. Paste your inquiry into your message to Beyond Basic.') }
    catch { setCopyStatus('Copy unavailable. Open the message preview below and copy the text manually.') }
  }

  return <div className="customization">
    <p className="eyebrow">YOUR BRAND, CONSIDERED.</p><h2>Make it yours.</h2><p className="panel-intro">Choose the object. Tell us the details. We’ll confirm the possibilities.</p>
    <div className="custom-layout"><div className="custom-preview"><div className="custom-visual"><ProductVisual kind={productKind(product.id)} business={business || 'YOUR BRAND'}/></div><small className="mockup-note">DESIGN MOCKUP / FINAL ARTWORK CONFIRMED ON INQUIRY</small><div className="quote-breakdown"><h3>Your selection</h3><div><span>Base · {variant.name}</span><b>{variant.price === null ? 'Quote Required' : money(variant.price)}</b></div><div><span>{additional} additional QR codes</span><b>{additional ? `${money(additional * range.min)}–${money(additional * range.max)}` : '₹0'}</b></div><div className="estimate"><span>{variant.price === null ? 'Final pricing' : 'Estimated range'}</span><strong>{variant.price === null ? 'Quote Required' : `${money(variant.price + additional * range.min)}${additional ? `–${money(variant.price + additional * range.max)}` : ''}`}</strong></div><small>{variant.price === null ? 'Base price requires a quote. Extra QR charges are shown separately.' : 'Base price plus the estimated additional QR range.'} An inquiry estimate, not a final invoice. Other customization requirements need confirmation.</small></div></div>
      <form className="custom-form" onSubmit={event => { event.preventDefault(); void copy() }}>
        <div className="field-row"><label>01 / Product<select value={product.id} onChange={event => onSelection(event.target.value)}>{products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>02 / Variant<select value={variant.id} onChange={event => onSelection(product.id, event.target.value)}>{product.variants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
        <div className="field-row"><label>03 / Additional QR codes<input type="number" min="0" max="20" value={additional} onChange={event => setAdditional(Math.min(20, Math.max(0, Math.trunc(Number(event.target.value) || 0))))}/><small>₹50–₹100 per additional code</small></label><label>04 / Destination<select value={destination} onChange={event => setDestination(event.target.value)}>{product.customizationOptions.destinations.map(item => <option key={item}>{item}</option>)}</select></label></div>
        <label>05 / Business name<input maxLength={80} value={business} onChange={event => setBusiness(event.target.value)} placeholder="Your business name"/></label>
        <label>06 / Customization notes (optional)<textarea rows={3} maxLength={1500} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Brand colors, design ideas, destination links…"/></label>
        <details className="inquiry-preview"><summary>Review inquiry message <ArrowUpRight size={14}/></summary><textarea aria-label="Inquiry message to copy" readOnly value={message} rows={10}/></details>
        <button type="submit" className="solid-button">{visibleStatus.startsWith('Copied') ? <Check size={16}/> : <Copy size={16}/>}Copy inquiry<ArrowUpRight size={16}/></button><p className="copy-status" role="status">{visibleStatus}</p>
        <a className="primary-link" href={whatsapp || 'https://www.instagram.com/beyondbasic.af/'} target="_blank" rel="noopener noreferrer">{whatsapp ? 'Send via WhatsApp' : 'DM Beyond Basic'}<ArrowUpRight size={16}/></a><small>Instagram may require you to paste the copied message manually. No order is placed here. Final prices and ordering details are confirmed directly.</small>
      </form>
    </div>
  </div>
}
