const images: Record<string, { src: string; alt: string }> = {
  card: { src: '/products/charcoal/card-brand-gloss.png', alt: 'Beyond Basic NFC card with supplied green Brand Alchemist artwork' },
  slanted: { src: '/products/charcoal/slanted-example.png', alt: 'Supplied acrylic NFC stand with Beyond Basic Instagram example artwork' },
  luxury: { src: '/products/charcoal/luxury-dimensions.png', alt: 'Supplied golden T-shaped stand, shown with 4 by 6 inch dimensions' },
}
export function ProductVisual({ kind = 'card', className = '' }: { kind?: string; business?: string; className?: string }) {
  const image = images[kind] || images.card
  return <div className={`product-visual supplied-visual ${className}`}><img src={image.src} alt={image.alt} loading="lazy" decoding="async"/></div>
}
