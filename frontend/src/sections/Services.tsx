import { ArrowUpRight, Plus, Fingerprint, ScanLine, Layers } from 'lucide-react'
import { ChromeOrbit } from '../components/ui/ChromeOrbit'

const services = [
  { name: 'Your brand. Every detail.', label: 'PRODUCT CUSTOMIZATION', icon: Fingerprint, description: 'A first impression that feels unmistakably yours.', detail: 'Bring your business name, brand colors, and design ideas. Explore custom artwork for your NFC card or acrylic stand, with final possibilities and pricing confirmed together.' },
  { name: 'Less friction. More connection.', label: 'NFC & QR CONFIGURATION', icon: ScanLine, description: 'Make the next step as simple as a tap or scan.', detail: 'Connect your product to an appropriate destination. Add QR codes for more ways to connect, with additional codes priced at ₹50–₹100 each depending on your requirements.' },
  { name: 'Your world, one tap away.', label: 'BUSINESS DESTINATIONS', icon: Layers, description: 'Turn an introduction into a meaningful next step.', detail: 'Explore Google Reviews, Instagram, WhatsApp, your website, a business profile, or a payment destination. We’ll discuss the configuration that fits your business and device requirements.' },
]

export function Services() {
  return <>
    <section className="services" id="services" aria-labelledby="services-heading">
      <div className="section-meta"><span>THE STUDIO / SERVICES</span><span>THOUGHT THROUGH. MADE FOR YOU.</span></div>
      <header className="collection-heading"><h2 id="services-heading">GOOD DESIGN.<br/><span>GREAT CONNECTIONS.</span></h2><p>From the way it looks<br/>to the way it works. We consider both.</p></header>
      <div className="service-grid">{services.map(({ name, label, icon: Icon, description, detail }) => <article className="service-card" key={label}>
        <Icon className="service-icon" size={36} strokeWidth={1}/><p className="eyebrow">{label}</p><h3>{name}</h3><p>{description}</p>
        <details><summary>Explore <Plus size={20}/></summary><div className="service-detail"><p>{detail}</p><a className="primary-link" href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">Enquire now <ArrowUpRight size={18}/></a></div></details>
      </article>)}</div>
    </section>
    <section className="reach" aria-label="Trusted by businesses across India">
      <div className="trust-card"><p className="eyebrow">BUILT ON REAL CONNECTIONS</p><p className="trust-number" aria-label="More than 50 businesses"><span data-count="50" aria-hidden="true">50</span><span aria-hidden="true">+</span></p><h2>Businesses.<br/>Beyond ordinary.</h2><p>Every brand has a story.<br/>Let’s make yours easier to share.</p><a className="text-button" href="#products">Find your first impression <ArrowUpRight size={18}/></a></div>
      <div className="delivery-card" id="delivery"><div className="delivery-art"><ChromeOrbit/></div><p className="eyebrow">DESIGNED HERE. CONNECTING EVERYWHERE.</p><h2>LOCAL SPIRIT.<br/><span>NATIONAL REACH.</span></h2><div className="delivery-bottom"><p>Pan-India delivery.<br/><span>Your brand, wherever you are.</span></p><a href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer" aria-label="Ask about delivery to your location"><ArrowUpRight size={25}/></a></div><small>Message us to confirm delivery details for your location.</small></div>
    </section>
  </>
}
