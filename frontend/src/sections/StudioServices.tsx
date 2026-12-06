import { Palette, MessagesSquare, Camera, PenTool, Monitor, Layers, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Branding, Service } from '../types'
const icons={Palette,MessagesSquare,Camera,PenTool,Monitor,Layers}
export function StudioServices({services,branding}:{services:Service[];branding:Branding}) {
  const available=services.filter(service=>service.available)
  return <section className="services studio-services" id="services" aria-labelledby="services-heading"><header className="collection-heading"><h1 id="services-heading">{branding.servicesHeading}</h1><p>{branding.description}</p></header>
    <div className="service-grid">{available.map(service=>{const Icon=icons[service.icon as keyof typeof icons]||Layers;return <article className="service-card" key={service.id}><Icon className="service-icon" size={32} strokeWidth={1.3}/><h2>{service.name}</h2><p>{service.description}</p><details><summary>What we can create<Plus size={17}/></summary><ul>{service.offerings.map(item=><li key={item}>{item}</li>)}</ul></details><Link className="text-button" to={`/project?service=${service.id}`}>{service.cta}</Link><span className="service-quote">Request a Quote</span></article>})}</div>
    {!available.length&&<p>We’re updating our services. <Link to="/studio">Contact the studio</Link> to discuss your project.</p>}
  </section>
}
