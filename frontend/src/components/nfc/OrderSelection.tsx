import { useImperativeHandle, useState } from 'react'
import type { Ref } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import type { Product } from '../../types'
import type { CartItem } from '../../utils/order'
import { cartEstimate, resolveCart } from '../../utils/order'
import { money } from '../../utils/inquiry'
import { useCart } from '../../context/useCart'
import { ProductPicker } from './ProductPicker'
import './order-selection.css'
const selection=(product:Product):CartItem=>({productId:product.id,variantId:product.variants[0].id,quantity:1,additionalQr:0,destination:'To be discussed'})
export type OrderSelectionHandle={prepare:(productId:string)=>void}
export function OrderSelection({products,selectedId,ref}:{products:Product[];selectedId:string;ref?:Ref<OrderSelectionHandle>}){
 const initial=products.find(p=>p.id===selectedId&&p.inquiryAvailability)||products.find(p=>p.inquiryAvailability)
 const [items,setItems]=useState<CartItem[]>(()=>initial?[selection(initial)]:[])
 const [announcement,setAnnouncement]=useState('')
 const navigate=useNavigate(),cart=useCart()
 useImperativeHandle(ref,()=>({prepare(productId){const product=products.find(p=>p.id===productId);if(product?.inquiryAvailability)setItems(current=>current.some(item=>item.productId===productId)?current:[...current,selection(product)])}}),[products])
 const rows=resolveCart(items,products),total=cartEstimate(items,products)
 function change(id:string,patch:Partial<CartItem>){setItems(current=>current.map(item=>item.productId===id?{...item,...patch}:item))}
 function addProduct(productId:string){const product=products.find(p=>p.id===productId);if(!product?.inquiryAvailability)return;setItems(current=>current.some(item=>item.productId===productId)?current.map(item=>item.productId===productId?{...item,quantity:Math.min(999,item.quantity+1)}:item):[...current,selection(product)]);setAnnouncement(`${product.name} added to your selection.`)}
 function checkout(){if(rows.length!==items.length)return;if(cart.addMany(rows.map(({item})=>item),'/checkout'))navigate('/checkout')}
 return <section className="order-selection" id="nfc-order" aria-labelledby="order-selection-heading">
  <header className="order-selection-header"><h2 id="order-selection-heading">Your selection.</h2></header>
  <div className="selection-layout"><div className="selection-panel"><ProductPicker products={products} quantities={Object.fromEntries(items.map(item=>[item.productId,item.quantity]))} onAdd={addProduct}/><p className="sr-only" role="status" aria-live="polite">{announcement}</p>
  <div className="selection-columns" aria-hidden="true"><span>Product</span><span>Quantity</span><span>Total</span><span>Remove</span></div>
  {rows.length?rows.map(({item,product,variant})=><article className="selection-row" key={product.id}><div className="selection-product"><Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true"><img src={product.images[0]} alt="" loading="lazy"/></Link><div><h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3><label className="sr-only" htmlFor={'variant-'+product.id}>{product.name} configuration</label><select id={'variant-'+product.id} value={variant.id} onChange={event=>change(product.id,{variantId:event.target.value})}>{product.variants.map(option=><option key={option.id} value={option.id}>{option.name} · {option.price===null?'Quote required':money(option.price)}</option>)}</select><label className="selection-qr">Extra QR per item<input type="number" min={0} max={20} value={item.additionalQr} onChange={event=>change(product.id,{additionalQr:Math.max(0,Math.min(20,Math.trunc(Number(event.target.value))||0))})}/></label></div></div><div className="selection-quantity"><button aria-label={`Decrease ${product.name} quantity`} disabled={item.quantity<=1} onClick={()=>change(product.id,{quantity:item.quantity-1})}><Minus size={15}/></button><input aria-label={`${product.name} quantity`} type="number" min={1} max={999} value={item.quantity} onChange={event=>change(product.id,{quantity:Math.max(1,Math.min(999,Math.trunc(Number(event.target.value))||1))})}/><button aria-label={`Increase ${product.name} quantity`} disabled={item.quantity>=999} onClick={()=>change(product.id,{quantity:item.quantity+1})}><Plus size={15}/></button></div><strong className="selection-line-total">{variant.price===null?'Quote required':money(variant.price*item.quantity)}</strong><button className="selection-remove" aria-label={`Remove ${product.name}`} onClick={()=>setItems(current=>current.filter(entry=>entry.productId!==product.id))}><Trash2 size={18}/></button></article>):<div className="selection-empty"><p>Your selection is empty.</p><p>Choose a product above to get started.</p></div>}
  </div><aside className="selection-summary"><h3>Order summary</h3><dl><div><dt>Base subtotal</dt><dd>{money(total.base)}</dd></div><div><dt>Extra QR codes</dt><dd>{money(total.qrMin)}–{money(total.qrMax)}</dd></div><div><dt>Shipping & Packaging</dt><dd>{money(total.shipping)}</dd></div><div className="selection-total"><dt>{total.quoteRequired?'Final total':'Estimated total'}</dt><dd>{total.quoteRequired?'Quote required':`${money(total.totalMin!)}${total.qrMin!==total.qrMax?'–'+money(total.totalMax!):''}`}</dd></div></dl><p>{total.quoteRequired?'Some products need a quote. ':''}Extra QR codes cost ₹50–₹100 each. Shipping includes secure packaging and delivery. Customization pricing is confirmed on WhatsApp.</p><button className="selection-checkout" disabled={!rows.length||rows.length!==items.length} onClick={checkout}>Continue to order</button><Link className="selection-view-cart" to="/cart">View existing cart ({cart.count})</Link></aside></div>
 </section>
}
