import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { ProductVisual } from '../components/products/ProductVisual'

export function Hero() {
  return <section className="hero" id="home" aria-labelledby="hero-heading">
    <div className="hero-topline"><span>DESIGN-LED NFC SOLUTIONS</span><span>THE ART OF A FIRST IMPRESSION</span></div>
    <div className="hero-composition">
      <div className="hero-type"><h1 id="hero-heading"><span className="title-mask"><span className="title-line">BEYOND</span></span><span className="title-mask"><span className="title-line">BASIC<span className="hero-period">.</span></span></span></h1></div>
      <div className="hero-object-wrap"><div className="hero-product"><ProductVisual/></div><div className="hero-object-shadow"/><span className="hero-object-caption">01 — THE NFC CARD<br/><span>DESIGN MOCKUP / NOT A PRODUCT PHOTOGRAPH</span></span></div>
    </div>
    <div className="hero-bottom">
      <div className="hero-intro"><p>Beyond Ordinary.<br/> Built for Your Brand.</p><a className="primary-link" href="#products"><span>Explore the Collection</span><ArrowUpRight size={19}/></a></div>
      <p className="hero-description">Premium NFC cards & acrylic stands.<br/>A considered object. An effortless connection.</p>
      <a href="#experience" className="scroll-cue" aria-label="Scroll to the connection experience"><span>SCROLL TO CONNECT</span><ArrowDown size={17}/></a>
    </div>
  </section>
}

