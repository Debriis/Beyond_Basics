import { Link, useSearchParams } from 'react-router-dom'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { useCart } from '../context/useCart'
import { cartEstimate, cartKey, orderUrl, resolveCart } from '../utils/order'
import type { Customer } from '../utils/order'
import { money } from '../utils/inquiry'
import type { DataPageProps } from './ProductsPage'
import { CatalogStatus } from './ProductsPage'
import { usePageTitle } from '../hooks/usePageTitle'
import { Captcha } from '../components/auth/Captcha'
import { api, apiError } from '../services/api'
import { useAuth } from '../context/useAuth'
import type { SavedOrder } from '../types/orders'
import { savedOrderMessage } from '../utils/savedOrder'

function EmptyCart() { return <div className="empty-cart"><h2>Your next connection<br/>starts here.</h2><p>Your cart is empty. Choose a card or stand to begin.</p><Link className="primary-link" to="/products">Explore products </Link></div> }
function Estimate({data}: {data: NonNullable<DataPageProps['data']>}) {
  const {items}=useCart()
  const total=cartEstimate(items,data.products)
  return <div className="order-estimate"><h2>Your estimate</h2><div><span>Known base subtotal</span><strong>{money(total.base)}</strong></div><div><span>Additional QR customization</span><strong>{money(total.qrMin)}–{money(total.qrMax)}</strong></div><div><span>Shipping & Packaging</span><strong>{money(total.shipping)}</strong></div><div className="order-total"><span>{total.quoteRequired?'Final total':'Estimated order total'}</span><strong>{total.quoteRequired?'Quote required':`${money(total.totalMin!)}${total.qrMax!==total.qrMin?`–${money(total.totalMax!)}`:''}`}</strong></div><p>{total.quoteRequired?'Some items need a base-price quote. Known prices are listed separately. ':''}Your shipping charge includes secure packaging and delivery. Other customization is confirmed on WhatsApp. This estimate is not a final invoice.</p></div>
}
export function CartPage({data,error,retry}:DataPageProps) {
  usePageTitle('Your cart')
  const cart=useCart()
  const [params]=useSearchParams()
  if(!data) return <CatalogStatus error={error} retry={retry} variant="form"/>
  const rows=resolveCart(cart.items,data.products)
  const missing=rows.length!==cart.items.length
  return <section className="route-page cart-page"><header className="page-heading"><h1>YOUR<br/>SELECTION.</h1><p>Considered objects.<br/>Ready for your brand.</p></header>{!cart.items.length?<EmptyCart/>:<div className="order-layout"><div>{missing&&<div role="alert" className="ordering-notice"><p>An item is no longer available. Clear your cart and choose again.</p><button className="text-button" onClick={cart.clear}>Clear unavailable cart</button></div>}{rows.map(({item,product,variant})=><article className="cart-line" key={cartKey(item)}><Link to={`/products/${product.slug}`}><img src={product.images[0]} alt={product.name}/></Link><div><Link className="cart-product-name" to={`/products/${product.slug}`}>{product.name}</Link><p>{variant.name} · {variant.price===null?'Quote required':`${money(variant.price)} each`}</p><p>{item.additionalQr} extra QR / item · {item.destination}</p><label>Quantity<input type="number" min="1" max="999" value={item.quantity} onChange={event=>cart.quantity(cartKey(item),Number(event.target.value))}/></label><button className="remove-item" onClick={()=>cart.remove(cartKey(item))} aria-label={`Remove ${product.name}, ${variant.name}`}><Trash2 size={15}/>Remove</button></div></article>)}<Link className="text-button" to="/products">Keep exploring</Link></div><aside><Estimate data={data}/>{!missing&&<Link className="solid-button" to={`/checkout${params.get('type')==='bulk'?'?type=bulk':''}`}>Buy now </Link>}<p className="order-note">Next: your details and security verification, then submit your request.</p></aside></div>}</section>
}
const blank: Customer={name:'',phone:'',email:'',business:'',address:'',city:'',state:'',pincode:'',notes:''}
export function CheckoutPage({data,error,retry}:DataPageProps) {
  usePageTitle('Order details')
  const cart=useCart()
  const [params]=useSearchParams()
  const bulk=params.get('type')==='bulk'
  const auth=useAuth()
  const [customer,setCustomer]=useState<Customer>(()=>({...blank,email:auth.session?.user.email||''}))
  const [saved,setSaved]=useState<SavedOrder|null>(null)
  const [busy,setBusy]=useState(false),[captchaToken,setCaptchaToken]=useState(''),[captchaReset,setCaptchaReset]=useState(0)
  const submissionKey=useRef(crypto.randomUUID())
  const [prepared,setPrepared]=useState('')
  const [formError,setFormError]=useState('')
  if(!data) return <CatalogStatus error={error} retry={retry} variant="form"/>
  const rows=resolveCart(cart.items,data.products)
  function update(field:keyof Customer,value:string) {setPrepared('');submissionKey.current=crypto.randomUUID();setCustomer(current=>({...current,[field]:value}))}
  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const digits=customer.phone.replace(/\D/g,'')
    if(digits.length<10||digits.length>15){setFormError('Please enter a phone number with 10 to 15 digits.');return}
    if(!customer.name.trim()||!customer.address.trim()||!customer.city.trim()||!customer.state.trim()) {setFormError('Please complete your name and delivery address.');return}
    if(busy)return
    if(rows.length!==cart.items.length){setFormError('An item is unavailable. Please review your cart.');return}
    if(!captchaToken){setFormError('Complete the security verification.');return}
    setBusy(true);setFormError('')
    try {
      const {data:response}=await api.post('/orders',{items:cart.items,customer,bulk,captchaToken},{headers:{'Idempotency-Key':submissionKey.current}})
      const order=response.data as SavedOrder
      setSaved(order);setPrepared(savedOrderMessage(order));cart.clear()
    }catch(error){setFormError(apiError(error))}finally{setBusy(false);setCaptchaToken('');setCaptchaReset(value=>value+1)}

  }
  if(saved)return <section className="workspace-page"><div className="submitted-order"><h1>Request received.</h1><p>Order {saved.id.slice(0,8).toUpperCase()} is saved. The studio will review it before confirming pricing and production. No payment has been taken.</p><Link className="workspace-button" to="/account">Track your order</Link><a className="workspace-button secondary" href={orderUrl(prepared)} target="_blank" rel="noopener noreferrer">Discuss on WhatsApp</a><details><summary>View WhatsApp message</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{prepared}</pre></details></div></section>
  return <section className="route-page checkout-page"><Link className="back-link" to="/cart">Your cart</Link><header className="page-heading"><h1>LET’S MAKE<br/>IT YOURS.</h1><p>Send your request to the studio.<br/>Track every step in your account.</p></header>{!cart.items.length?<EmptyCart/>:<div className="order-layout"><form className="order-form" onSubmit={review}><h2>Your details</h2><div className="field-row"><label>Full name<input name="name" autoComplete="name" required maxLength={80} value={customer.name} onChange={event=>update('name',event.target.value)}/></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" required pattern="[+]?[0-9 ()-]{10,18}" title="Enter a valid phone number with 10 to 15 digits" maxLength={18} value={customer.phone} onChange={event=>update('phone',event.target.value)}/></label></div><div className="field-row"><label>Email (optional)<input name="email" type="email" autoComplete="email" maxLength={150} value={customer.email} onChange={event=>update('email',event.target.value)}/></label><label>Business name (optional)<input name="business" autoComplete="organization" maxLength={100} value={customer.business} onChange={event=>update('business',event.target.value)}/></label></div><h2>Delivery address</h2><label>Address<input name="address" autoComplete="street-address" required maxLength={250} value={customer.address} onChange={event=>update('address',event.target.value)}/></label><div className="field-row"><label>City<input name="city" autoComplete="address-level2" required maxLength={80} value={customer.city} onChange={event=>update('city',event.target.value)}/></label><label>State<input name="state" autoComplete="address-level1" required maxLength={80} value={customer.state} onChange={event=>update('state',event.target.value)}/></label></div><label>PIN code<input name="pincode" inputMode="numeric" autoComplete="postal-code" required pattern="[1-9][0-9]{5}" title="Enter a valid six-digit Indian PIN code" maxLength={6} value={customer.pincode} onChange={event=>update('pincode',event.target.value)}/></label><label>Design details or notes (optional)<textarea name="notes" rows={3} maxLength={1500} value={customer.notes} onChange={event=>update('notes',event.target.value)} placeholder="Brand colors, artwork, delivery questions…"/></label><p className="order-note">Your details are saved for the studio to handle your order. Submitting sends an order request; final pricing and payment are confirmed separately.</p><Captcha onToken={setCaptchaToken} action="checkout" resetKey={captchaReset}/>{formError&&<p role="alert">{formError}</p>}<button className="solid-button" type="submit" disabled={busy||!captchaToken}>{busy?'Submitting…':'Submit order request'}</button></form><aside><h2>Order summary</h2>{rows.map(({item,product,variant})=><div className="checkout-line" key={cartKey(item)}><span>{item.quantity} × {product.name}</span><small>{variant.name} · {item.additionalQr} extra QR / item</small></div>)}<Estimate data={data}/></aside></div>}</section>
}
export function BulkOrderPage({data,error,retry}:DataPageProps) {
  usePageTitle('Bulk order')
  const [productId,setProductId]=useState('premium-nfc-card')
  const [variantId,setVariantId]=useState('')
  const [quantity,setQuantity]=useState(10)
  const [added,setAdded]=useState(false)
  const cart=useCart()
  if(!data) return <CatalogStatus error={error} retry={retry} variant="form"/>
  const available=data.products.filter(item=>item.inquiryAvailability)
  const product=available.find(item=>item.id===productId)||available[0]
  if(!product)return <section className="route-page"><h1>Products are being updated.</h1><Link to="/studio">Contact the studio</Link></section>
  const variant=product.variants.find(item=>item.id===variantId)||product.variants[0]
  return <section className="route-page bulk-page"><header className="page-heading"><h1>MORE<br/>CONNECTIONS.</h1><p>Cards for your team. Stands for your spaces.<br/>Let’s build your bulk order.</p></header><div className="order-layout"><div className="bulk-image"><img src={product.images[0]} alt={product.name}/></div><form className="order-form" onSubmit={event=>{event.preventDefault();if(cart.addMany([{productId:product.id,variantId:variant.id,quantity,additionalQr:0,destination:'To be discussed'}],'/cart?type=bulk'))setAdded(true)}}><h2>Your bulk selection</h2><label>Product<select value={product.id} onChange={event=>{setProductId(event.target.value);setVariantId('');setAdded(false)}}>{available.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Variant<select value={variant.id} onChange={event=>{setVariantId(event.target.value);setAdded(false)}}>{product.variants.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Quantity<input type="number" min="1" max="999" required value={quantity} onChange={event=>{setQuantity(Math.max(1,Math.min(999,Math.trunc(Number(event.target.value))||1)));setAdded(false)}}/></label><p className="shipping-notice">Shipping & Packaging — ₹120 per order.</p><p>Base price each: {variant.price===null?'Quote required':money(variant.price)}. Bulk pricing and design requirements will be discussed directly; no discount is assumed.</p><button type="submit" className="solid-button">Add to bulk order </button>{added&&<p role="status">Added {quantity} × {product.name} to your cart.</p>}<Link className="primary-link" to="/cart?type=bulk">Review bulk order ({cart.count}) </Link></form></div></section>
}
