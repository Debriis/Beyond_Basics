import { Plus, Fingerprint, ScanLine, Layers } from 'lucide-react'


const services = [
  { name: 'Your brand. Every detail.', label: 'PRODUCT CUSTOMIZATION', icon: Fingerprint, description: 'A first impression that feels unmistakably yours.', detail: 'Bring your business name, brand colors, and design ideas. Explore custom artwork for your NFC card or acrylic stand, with final possibilities and pricing confirmed together.' },
  { name: 'Less friction. More connection.', label: 'NFC & QR CONFIGURATION', icon: ScanLine, description: 'Make the next step as simple as a tap or scan.', detail: 'Connect your product to an appropriate destination. Add QR codes for more ways to connect, with additional codes priced at ₹50–₹100 each depending on your requirements.' },
  { name: 'Your world, one tap away.', label: 'BUSINESS DESTINATIONS', icon: Layers, description: 'Turn an introduction into a meaningful next step.', detail: 'Explore Google Reviews, Instagram, WhatsApp, your website, a business profile, or a payment destination. We’ll discuss the configuration that fits your business and device requirements.' },
]

export function Services() {
  return <>
    <section className="services" id="services" aria-labelledby="services-heading">
      <header className="collection-heading"><h1 id="services-heading">GOOD DESIGN.<br/><span>GREAT CONNECTIONS.</span></h1><p>From the way it looks<br/>to the way it works. We consider both.</p></header>
      <div className="service-grid">{services.map(({ name, label, icon: Icon, description, detail }) => <article className="service-card" key={label}>
        <Icon className="service-icon" size={36} strokeWidth={1}/><h2>{name}</h2><p>{description}</p>
        <details><summary>Explore <Plus size={20}/></summary><div className="service-detail"><p>{detail}</p><a className="primary-link" href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">Enquire now </a></div></details>
      </article>)}</div>
    </section>

  </>
}

