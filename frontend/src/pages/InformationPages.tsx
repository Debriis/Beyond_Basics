import { Link, useSearchParams } from 'react-router-dom'

import type { DataPageProps } from './ProductsPage'
import { CatalogStatus } from './ProductsPage'
import { Customization } from '../sections/Customization'
import { FAQ } from '../sections/FAQ'
import { NFCDemo } from '../sections/NFCDemo'
import { StudioServices } from '../sections/StudioServices'
import { usePageTitle } from '../hooks/usePageTitle'

export function InquiryPage({data,error,retry}:DataPageProps) {
  usePageTitle('Customize & enquire')
  const [params,setParams]=useSearchParams()
  if (!data) return <CatalogStatus error={error} retry={retry}/>
  const product=data.products.find(item=>item.id===params.get('product'))||data.products[0]
  if(!product)return <section className="route-page"><h1>The collection is being updated.</h1><Link to="/studio">Contact the studio</Link></section>
  const variant=product.variants.find(item=>item.id===params.get('variant'))||product.variants[0]
  function select(id:string,variantId?:string) {
    const next=data!.products.find(item=>item.id===id)!
    setParams({product:id,variant:variantId||next.variants[0].id},{replace:true,preventScrollReset:true})
  }
  return <section className="route-page inquiry-page"><Customization products={data.products} profile={data.profile} selection={{product:product.id,variant:variant.id}} onSelection={select}/></section>
}
export function StudioPage({data,error,retry}:DataPageProps) {
  usePageTitle('The studio')
  return <section className="route-page studio-page"><header className="page-heading"><h1>THE<br/>STUDIO.</h1><p>Independent ideas.<br/>Meaningful connections.</p></header>{data?<><div className="studio-story"><h2>{data.profile.name}</h2><div><p>{data.profile.bio}</p><p>{data.branding.description}</p><Link className="text-button" to="/work">Creative explorations </Link></div></div><div id="connect" className="contact-route-layout studio-connect"><div><h2>Let's make<br/>an impression.</h2><p>All the ways to reach the people behind Beyond Basic.</p><Link className="primary-link" to="/bulk-order">Discuss a bulk order </Link></div><div className="contact-links"><a className="email-link" href={'mailto:'+data.profile.email}>{data.profile.email}</a><a href="https://wa.me/917018859073" target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><span>+91 70188 59073</span></a>{data.socials.map(social=><a key={social.url} href={social.url} target="_blank" rel="noopener noreferrer"><span>{social.name}</span><span>{social.handle}</span></a>)}</div></div></>:<CatalogStatus error={error} retry={retry}/>}</section>
}
export function FAQPage({data,error,retry}:DataPageProps) {
  usePageTitle('Frequently asked questions')
  return <section className="route-page faq-page">{data?<FAQ items={data.faqs}/>:<CatalogStatus error={error} retry={retry}/>}</section>
}
export function WorkPage({data,error,retry}:DataPageProps) {
  usePageTitle('Creative explorations')
  return <section className="route-page archive"><h1>CREATIVE<br/>EXPLORATIONS.</h1><p>Independent concepts from the studio. Demonstrations, until approved client projects are added.</p>{data?data.projects.map(project=><details key={project.id}><summary><h2>{project.name}</h2><span>+</span></summary><p>{project.description}</p></details>):<CatalogStatus error={error} retry={retry}/>}</section>
}
export function ServicesPage({data,error,retry}:DataPageProps) {
  usePageTitle('Services')
  return <div className="services-route">{data?<StudioServices services={data.services} branding={data.branding}/>:<CatalogStatus error={error} retry={retry}/>}<section className="route-page service-next"><h2>From idea to impact.</h2><div className="service-next-actions"><Link className="primary-link" to="/project">Discuss Your Project</Link><Link className="text-button" to="/products">Explore Products</Link></div></section></div>
}
export function ExperiencePage() {
  usePageTitle('How NFC works')
  return <><header className="route-page experience-page-heading"><h1>ONE TAP.<br/>A WORLD OPENS.</h1><p>Discover how your NFC product can connect someone to your business.</p></header><NFCDemo/><section className="route-page service-next"><h2>Make the connection yours.</h2><Link className="primary-link" to="/products">Choose a product </Link><Link className="text-button" to="/faq">Questions & answers </Link></section></>
}
export function NotFoundPage() {
  usePageTitle('Page not found')
  return <section className="route-page not-found"><h1>BEYOND<br/>THIS PAGE.</h1><p>We couldn’t find that page.</p><Link className="primary-link" to="/">Back to home </Link></section>
}
