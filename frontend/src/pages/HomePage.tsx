import { Link } from 'react-router-dom'

import { Hero } from '../sections/Hero'
import { Manifesto } from '../sections/Manifesto'
import { useAnimations } from '../hooks/useAnimations'
import { usePageTitle } from '../hooks/usePageTitle'
import type { DataPageProps } from './ProductsPage'
import { CatalogStatus } from './ProductsPage'

const featuredIds=['premium-nfc-card','slanted-acrylic-stand','luxury-t-stand']

export function HomePage({data,error,retry}:DataPageProps) {
  usePageTitle('Brand Alchemy Studio')
  const collection=featuredIds.flatMap(id=>{const product=data?.products.find(p=>p.id===id);return product?[product]:[]})
  useAnimations(true)
  return <><Hero tagline={data?.branding.tagline}/>{data&&<section className="home-purpose brand-philosophy" id="introduction"><h2>{data.branding.philosophyHeading}</h2><div><p>{data.branding.philosophyDescription}</p><Link className="text-button" to="/services">Explore Our Services</Link><Link className="text-button" to="/project">Let’s Create Something</Link></div></section>}
    <section className="home-photo-collection" aria-labelledby="photo-collection-heading"><div className="home-photo-heading"><h2 id="photo-collection-heading">THE COLLECTION.</h2><Link className="text-button" to="/products">All products </Link></div>{!data?<CatalogStatus error={error} retry={retry}/>:<div className="home-photo-grid">{collection.map(product => <Link to={`/products/${product.slug}`} key={product.id}><img src={product.images[0]} alt={product.imageDescriptions?.[0]||product.name} loading="lazy" decoding="async"/><span>{product.name}</span></Link>)}</div>}</section>
    <Manifesto/><section className="home-invitation"><h2>Your next<br/>first impression.</h2><div><p>Identity, content, technology.<br/>A creative partner for what comes next.</p><Link className="primary-link" to="/project">Build Your Brand</Link></div></section></>
}
