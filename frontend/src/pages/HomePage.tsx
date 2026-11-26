import { Link } from 'react-router-dom'

import { Hero } from '../sections/Hero'
import { Manifesto } from '../sections/Manifesto'
import { useAnimations } from '../hooks/useAnimations'
import { usePageTitle } from '../hooks/usePageTitle'

const collection = [
  { name: 'Premium NFC Card', to: 'premium-nfc-card', image: 'card-brand-gloss.png', alt: 'Supplied Beyond Basic card with green Brand Alchemist design' },
  { name: 'Slanted Acrylic Stand', to: 'slanted-acrylic-stand', image: 'slanted-example.png', alt: 'Supplied slanted acrylic stand with Beyond Basic example artwork' },
  { name: 'Luxury T-Shaped Stand', to: 'luxury-t-stand', image: 'luxury-dimensions.png', alt: 'Supplied golden T-shaped acrylic stand dimension image' },
]

export function HomePage() {
  usePageTitle('Premium NFC Cards & Acrylic Stands')
  useAnimations(true)
  return <><Hero/><section className="home-purpose" id="introduction"><h2>GOOD DESIGN.<br/><span>REAL CONNECTIONS.</span></h2><div><p>We create premium NFC cards and acrylic stands that bring your brand closer to your customers. A tap or a scan opens the destination you choose.</p><Link className="text-button" to="/services">What we do </Link><Link className="text-button" to="/experience">See how it works </Link></div></section>
    <section className="home-photo-collection" aria-labelledby="photo-collection-heading"><div className="home-photo-heading"><h2 id="photo-collection-heading">THE COLLECTION.</h2><Link className="text-button" to="/products">All products </Link></div><div className="home-photo-grid">{collection.map(product => <Link to={`/products/${product.to}`} key={product.to}><img src={`/products/charcoal/${product.image}`} alt={product.alt} loading="lazy" decoding="async"/><span>{product.name}</span></Link>)}</div></section>
    <Manifesto/><section className="home-invitation"><h2>Your next<br/>first impression.</h2><div><p>Explore the cards and stands.<br/>Choose what feels right for your business.</p><Link className="primary-link" to="/products">Explore products </Link></div></section></>
}
