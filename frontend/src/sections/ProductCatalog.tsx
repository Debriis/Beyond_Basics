import { useState } from 'react'
import { ArrowUpRight, Plus, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Product } from '../types'
import { ProductVisual } from '../components/products/ProductVisual'
import { Dialog } from '../components/ui/Dialog'
import { productKind } from '../utils/products'
import { money } from '../utils/inquiry'

function Showcase({ product, index, onCustomize }: { product: Product; index: number; onCustomize: (id: string, variant?: string) => void }) {
  const [variant, setVariant] = useState(product.variants[0])
  const [zoom, setZoom] = useState(false)
  const reduce = useReducedMotion()
  const titles = [['PREMIUM', 'NFC CARD.'], ['SLANTED', 'ACRYLIC STAND.'], ['LUXURY', 'T–STAND.']]
  return <article className={`showcase showcase-${index + 1}`}>
    <div className="showcase-visual-wrap">
      <button className="showcase-visual" onClick={() => setZoom(true)} aria-label={`Enlarge ${product.name} mockup`}>
        <span className="visual-index">OBJECT 0{index + 1} / {index === 0 ? 'NFC + QR' : 'ACRYLIC + NFC'}</span>
        <div className="showcase-object"><ProductVisual kind={productKind(product.id)}/></div>
        <span className="visual-caption">DESIGN MOCKUP <span>VIEW OBJECT <Plus size={12}/></span></span>
      </button>
    </div>
    <div className="showcase-copy">
      <span className="eyebrow">0{index + 1} / {product.category.toUpperCase()}</span>
      <h3>{titles[index][0]}<br/><span>{titles[index][1]}</span></h3>
      
      <p className="product-description">{product.description}</p>
      <div className="product-essentials">{index === 0 ? <span>Built-in NFC · Custom QR · Your brand</span> : index === 1 ? <span>4 × 6 inches · 3mm acrylic · Slanted profile</span> : <span>Golden edge strips · T-shaped profile · Premium acrylic</span>}</div>
      <div className="variant-options" role="group" aria-label={`${product.name} variants`}>{product.variants.map(option => <button key={option.id} aria-pressed={variant.id === option.id} onClick={() => setVariant(option)}>{option.name}<span>{option.price === null ? 'Quote on request' : money(option.price)}</span></button>)}</div>
      <motion.p className="selected-price" key={variant.id} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .2 }}>{variant.price === null ? 'Contact for pricing' : money(variant.price)}<span>{variant.price === null ? 'FINAL PRICE ON INQUIRY' : 'BASE PRICE / INR'}</span></motion.p>
      <button className="primary-link" onClick={() => onCustomize(product.id, variant.id)}><span>{product.cta}</span><ArrowUpRight size={18}/></button>
      <details className="specifications"><summary>Details & specifications <Plus size={13}/></summary><ul>{product.features.map(feature => <li key={feature}>{feature}</li>)}{Object.entries(product.specifications).map(([key, value]) => <li key={key}>{key}: {value}</li>)}</ul><p>Destinations require appropriate configuration. Additional QR codes cost ₹50–₹100 each. Final artwork and pricing confirmed on inquiry.</p></details>
    </div>
    {zoom && <Dialog className="zoom-dialog" label={`${product.name} mockup`} onClose={() => setZoom(false)}><button autoFocus className="close-button zoom-close" onClick={() => setZoom(false)} aria-label="Close enlarged mockup"><X/></button><ProductVisual kind={productKind(product.id)}/><p>Design mockup. Product photographs and final artwork to be supplied.</p></Dialog>}
  </article>
}

export function ProductCatalog({ products, onCustomize }: { products: Product[]; onCustomize: (id: string, variant?: string) => void }) {
  return <section className="collection" id="products" aria-labelledby="collection-heading">
    <div className="section-meta"><span>02 / THE COLLECTION</span><span>THREE OBJECTS. ENDLESS POSSIBILITIES.</span></div>
    <header className="collection-heading"><h2 id="collection-heading">DESIGNED<br/>TO <span>CONNECT.</span></h2><p>Quiet in form. Powerful in purpose.<br/>Find your next first impression.</p></header>
    {products.map((product, index) => <Showcase key={product.id} product={product} index={index} onCustomize={onCustomize}/>)}
    <div className="collection-foot"><span>YOUR IDENTITY, CONSIDERED IN EVERY DETAIL.</span><p>Additional QR customization: <b>₹50–₹100 / code.</b><br/>The exact price depends on your product and requirements.</p></div>
  </section>
}

