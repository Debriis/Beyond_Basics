import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/useCart'
import { Link, useParams } from 'react-router-dom'
import { Check, X, Plus } from 'lucide-react'
import type { CatalogData } from '../types'
import { Dialog } from '../components/ui/Dialog'
import { money } from '../utils/inquiry'
import { usePageTitle } from '../hooks/usePageTitle'
import { DataSkeleton, ErrorState } from '../components/ui/DataState'
import { CatalogCard } from '../components/products/CatalogCard'

export interface DataPageProps { data: CatalogData | null; error: boolean; retry: () => void }
export function CatalogStatus({error,retry,variant='cards'}: Pick<DataPageProps, 'error'|'retry'>&{variant?:'cards'|'table'|'detail'|'form'}) {
  return error?<ErrorState message="The collection could not load. Check your connection and try again." retry={retry}><a className="workspace-text-button" href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">Contact the studio</a></ErrorState>:<DataSkeleton variant={variant} label="Loading the collection"/>
}
export function ProductsPage({data,error,retry}:DataPageProps) {
  usePageTitle('Products')
  const [filter,setFilter]=useState('All products')
  return <section className="route-page products-page"><header className="page-heading"><h1>THE<br/>COLLECTION.</h1><p><Link to="/nfc">Enter the NFC exhibition</Link><br/>NFC cards. Acrylic stands.<br/>Your brand, in good company.</p></header>
    {data?<><div className="product-filters" role="group" aria-label="Filter products">{['All products',...data.categories].map(category=><button key={category} aria-pressed={filter===category} onClick={()=>setFilter(category)}>{category}</button>)}</div><div className="catalog-grid">{data.products.filter(product=>filter==='All products'||filter===product.category).map(product=><CatalogCard key={product.id} product={product}/>)}</div><p className="catalog-qr-note">Additional QR customization: ₹50–₹100 per code. Final price depends on the product and requirements.</p></>:<CatalogStatus error={error} retry={retry}/>}
  </section>
}

export function ProductDetailPage({data,error,retry}:DataPageProps) {
  const {slug}=useParams()
  const product=data?.products.find(item=>item.slug===slug)
  usePageTitle(product?.name||'Product')
  const [imageIndex,setImageIndex]=useState(0)
  const [variantId,setVariantId]=useState(new URLSearchParams(location.search).get('variant')||'')
  const [zoom,setZoom]=useState(false)
  const [quantity,setQuantity]=useState(1)
  const [additionalQr,setAdditionalQr]=useState(0)
  const [destination,setDestination]=useState('Google Reviews')
  const [added,setAdded]=useState(false)
  const cart=useCart()
  const navigate=useNavigate()
  const gallery=useRef<HTMLButtonElement>(null)
  const hasData=Boolean(data)
  useLayoutEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!gallery.current)return
    const animation=gsap.fromTo(gallery.current.querySelector('img'),{opacity:.35,scale:1.035},{opacity:1,scale:1,duration:.55,ease:'power3.out',clearProps:'transform,opacity'})
    return()=>{animation.revert()}
  },[imageIndex,hasData])
  if (!data) return <CatalogStatus error={error} retry={retry} variant="detail"/>
  if (!product) return <section className="route-page"><h1>Product not found.</h1><Link className="text-button" to="/products">Back to products </Link></section>
  const variant=product.variants.find(item=>item.id===variantId)||product.variants[0]
  const selectedImage=product.images[imageIndex]||product.images[0]
  const alt=product.imageDescriptions?.[imageIndex]||product.name
  const selectedDestination=product.customizationOptions.destinations.includes(destination)?destination:product.customizationOptions.destinations[0]
  const inquiry=`/inquiry?product=${encodeURIComponent(product.id)}&variant=${encodeURIComponent(variant.id)}`
  return <section className="route-page product-detail">
    <Link to="/products" className="back-link"> All products</Link>
    <div className="product-detail-layout"><div className="product-gallery"><button ref={gallery} className="gallery-main" onClick={()=>setZoom(true)} aria-label={`Enlarge ${product.name} image`}><img src={selectedImage} alt={alt} decoding="async"/><span><Plus size={20}/></span></button>{product.images.length>1&&<div className="gallery-thumbnails" role="group" aria-label="Product images">{product.images.map((src,index)=><button key={src} aria-label={product.imageDescriptions?.[index]||`Image ${index+1}`} aria-pressed={imageIndex===index} onClick={()=>setImageIndex(index)}><img src={src} alt="" loading="lazy"/></button>)}</div>}</div>
      <div className="product-purchase"><h1>{product.name}</h1><p className="detail-description">{product.description}</p><fieldset className="detail-variants"><legend>Choose your variant</legend>{product.variants.map(item=><label key={item.id}><input type="radio" name="variant" value={item.id} checked={variant.id===item.id} onChange={()=>{setVariantId(item.id);setAdded(false)}}/><span>{item.name}</span><strong>{item.price===null?'Quote required':money(item.price)}</strong></label>)}</fieldset>
      <p className="shipping-notice">Shipping & Packaging — ₹120 per order. Your shipping charge includes secure packaging and delivery.</p><p className="detail-price">{variant.price===null?'Contact for pricing':money(variant.price)}<span>{variant.price===null?'We’ll confirm your quote directly.':'Base price · INR'}</span></p>
      <div className="purchase-options"><label>Quantity<input type="number" min="1" max="999" value={quantity} onChange={event=>{setQuantity(Math.max(1,Math.min(999,Math.trunc(Number(event.target.value))||1)));setAdded(false)}}/></label><label>Extra QR codes per item<input type="number" min="0" max="20" value={additionalQr} onChange={event=>{setAdditionalQr(Math.max(0,Math.min(20,Math.trunc(Number(event.target.value))||0)));setAdded(false)}}/></label><label>Destination<select value={selectedDestination} onChange={event=>{setDestination(event.target.value);setAdded(false)}}>{product.customizationOptions.destinations.map(item=><option key={item}>{item}</option>)}</select></label></div>
      <button className="solid-button buy-button" disabled={!product.inquiryAvailability} onClick={()=>{if(cart.add({productId:product.id,variantId:variant.id,quantity,additionalQr,destination:selectedDestination}))setAdded(true)}}>{product.inquiryAvailability?'Add to cart':'Currently unavailable'} <Plus size={20}/></button>
      <button className="primary-link direct-buy" disabled={!product.inquiryAvailability} onClick={()=>{if(added||cart.addMany([{productId:product.id,variantId:variant.id,quantity,additionalQr,destination:selectedDestination}],'/checkout'))navigate('/checkout')}}>Buy now </button>
      {added&&<p className="cart-feedback" role="status">Added to your cart. <Link to="/cart">View cart ({cart.count}) </Link></p>}
      <Link className="primary-link" to={inquiry}>Customize & enquire </Link><p className="detail-qr">Extra QR codes: ₹50–₹100 each. Final pricing is confirmed with your requirements.</p>
      <ul className="detail-features">{product.features.map(feature=><li key={feature}><Check size={15}/>{feature}</li>)}</ul>
      {!!Object.keys(product.specifications).length&&<dl className="detail-specs">{Object.entries(product.specifications).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
      <p className="detail-config">NFC and QR destinations require appropriate configuration. Supplied artwork shows examples; your final design is confirmed separately.</p>
      </div></div>
    {zoom&&<Dialog label={`${product.name} image`} className="zoom-dialog photo-zoom" onClose={()=>setZoom(false)}><button autoFocus className="close-button zoom-close" aria-label="Close product image" onClick={()=>setZoom(false)}><X size={22}/></button><img src={selectedImage} alt={alt}/></Dialog>}
    <div className="detail-help"><h2>Questions before you choose?</h2><Link className="text-button" to="/faq">Read the FAQs </Link><Link className="text-button" to="/studio#connect">Talk to Beyond Basic </Link></div>
  </section>
}
