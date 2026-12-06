import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types'
import { money } from '../../utils/inquiry'
import './catalog-card.css'

export function CatalogCard({ product }: { product: Product }) {
  const [imageIndex, setImageIndex] = useState(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const path = `/products/${product.slug}`
  const price = product.price.min === null ? 'Contact for pricing' : `${money(product.price.min)}${product.price.max !== product.price.min ? `–${money(product.price.max!)}` : ''}`
  const specs = Object.values(product.specifications)
  const highlights = specs.length ? specs.slice(0, 2) : product.id === 'luxury-t-stand' ? ['Golden edges', 'NFC + QR'] : ['NFC + QR', 'Custom design']

  return <article className="catalog-entry catalog-card" aria-labelledby={`catalog-${product.id}`}>
    <div className="catalog-card-visual"
      onTouchStart={event => { const point = event.touches[0]; touch.current = { x: point.clientX, y: point.clientY }; swiped.current = false }}
      onTouchEnd={event => {
        const point = event.changedTouches[0], start = touch.current
        touch.current = null
        if (!start || product.images.length < 2) return
        const dx = point.clientX - start.x, dy = point.clientY - start.y
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          swiped.current = true
          setImageIndex(index => (index + (dx < 0 ? 1 : -1) + product.images.length) % product.images.length)
        }
      }}
      onTouchCancel={() => { touch.current = null }}
    >
      <Link className="catalog-card-media" to={path} aria-label={`View ${product.name}`} onClick={event => { if (swiped.current) { event.preventDefault(); swiped.current = false } }}>
        <img key={product.images[imageIndex]} src={product.images[imageIndex]} alt={product.imageDescriptions?.[imageIndex] || product.name} loading="lazy" decoding="async" draggable={false}/>
      </Link>
      {product.images.length > 1 && <div className="catalog-card-dots" role="group" aria-label={`${product.name} photos`}>
        {product.images.map((src, index) => <button key={src} type="button" aria-label={`${product.name} photo ${index + 1}`} aria-pressed={imageIndex === index} onClick={() => setImageIndex(index)}><span/></button>)}
      </div>}
    </div>
    <div className="catalog-entry-copy catalog-card-body">
      <div className="catalog-card-heading">
        <h2 id={`catalog-${product.id}`}><Link to={path}>{product.name}</Link></h2>
        <span className={`catalog-card-price${product.price.min === null ? ' is-quote' : ''}`}>{price}</span>
      </div>
      <p>{product.description}</p>
      <ul className="catalog-card-features" aria-label={`${product.name} highlights`}>{highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
      <Link className="catalog-card-action" to={path}>{product.cta}</Link>
    </div>
  </article>
}
