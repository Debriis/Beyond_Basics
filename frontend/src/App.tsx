import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { Navbar } from './components/layout/Navbar'
import { Dialog } from './components/ui/Dialog'
import { Hero } from './sections/Hero'
import { ProductCatalog } from './sections/ProductCatalog'
import { NFCDemo } from './sections/NFCDemo'
import { Customization } from './sections/Customization'
import { Manifesto } from './sections/Manifesto'
import { Contact } from './sections/Contact'
import { FAQ } from './sections/FAQ'
import { Services } from './sections/Services'
import { loadCatalog } from './services/api'
import { useAnimations } from './hooks/useAnimations'
import type { CatalogData } from './types'

type View = 'inquiry' | 'faq' | 'archive' | null

export default function App() {
  const [data, setData] = useState<CatalogData | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState<View>(null)
  const [selection, setSelection] = useState({ product: 'premium-nfc-card', variant: 'one-qr' })

  useEffect(() => {
    let active = true
    loadCatalog().then(result => { if (active) { setData(result); setError(false) } })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [attempt])

  useAnimations(Boolean(data))

  function select(id: string, variant?: string) {
    const product = data?.products.find(item => item.id === id)
    setSelection({ product: id, variant: variant || product?.variants[0].id || '' })
  }

  function inquire(id?: string, variant?: string) {
    if (id) select(id, variant)
    setView('inquiry')
  }

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <Navbar onInquiry={() => inquire()} />
    <main id="main">
      <Hero />
      <NFCDemo />
      {data ? <ProductCatalog products={data.products} onCustomize={inquire} /> :
        <section id="products" className="api-status" role="status">
          <p className="eyebrow">THE COLLECTION</p>
          <h2>{error ? 'Awaiting connection.' : 'Opening the collection.'}</h2>
          {error && <><p>The catalog API is unavailable. Please retry or contact us directly.</p><button className="text-button" onClick={() => { setError(false); setAttempt(value => value + 1) }}>Retry connection ↗</button><a href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">Enquire on Instagram ↗</a></>}
        </section>}
      <Services />
      <Manifesto />
      <Contact profile={data?.profile} socials={data?.socials || []} onInquiry={() => inquire()} onFAQ={() => setView('faq')} onArchive={() => setView('archive')} />
    </main>
    {view && <Dialog label={view === 'inquiry' ? 'Create your product inquiry' : view === 'faq' ? 'Frequently asked questions' : 'Creative archive'} className="detail-sheet" onClose={() => setView(null)}>
      <div className="sheet-header"><span className="wordmark">BEYOND BASIC®</span><button autoFocus aria-label="Close panel" className="close-button" onClick={() => setView(null)}><X size={22}/></button></div>
      <div className="sheet-body">
        <nav className="sheet-nav" aria-label="Explore more">{(['inquiry', 'faq', 'archive'] as const).map(item => <button key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item === 'inquiry' ? 'Your inquiry' : item === 'faq' ? 'Questions' : 'Creative archive'}</button>)}</nav>
        {data ? <>
          <div hidden={view !== 'inquiry'}><Customization products={data.products} profile={data.profile} selection={selection} onSelection={select}/></div>
          {view === 'faq' && <FAQ items={data.faqs}/>}
          {view === 'archive' && <div className="archive"><p className="eyebrow">MRIDUL SHARMA / SELECTED EXPLORATIONS</p><h2>Work in progress.</h2><p>Independent concepts. A space for the ideas behind the studio.</p>{data.projects.map((project, index) => <details key={project.id}><summary><span>0{index + 1}</span><h3>{project.name}</h3><span>+</span></summary><p>{project.description}</p><small>{project.category} · Illustrative demo, not commissioned client work.</small></details>)}</div>}
        </> : <div className="api-status"><h2>Let’s connect directly.</h2><p>The catalog is unavailable right now.</p><a className="text-button" href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">Message Beyond Basic ↗</a></div>}
      </div>
    </Dialog>}
  </>
}
