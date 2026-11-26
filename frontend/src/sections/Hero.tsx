import { Link } from 'react-router-dom'

import { HeroCard } from '../components/products/HeroCard'

export function Hero() {
  return <section className="hero animated-hero" id="home" aria-labelledby="hero-heading">
    <div className="hero-composition">
      <div className="hero-type"><h1 id="hero-heading" aria-label="Beyond Basic."><span aria-hidden="true" className="title-mask"><span className="title-line">BEYOND</span></span><span aria-hidden="true" className="title-mask"><span className="title-line">BASIC<span className="hero-period">.</span></span></span></h1></div>
      <div className="hero-object-wrap"><div className="hero-product"><HeroCard/></div><div className="hero-object-shadow"/></div>
    </div>
    <div className="hero-bottom"><div className="hero-intro"><p>Beyond Ordinary.<br/> Built for Your Brand.</p><div className="hero-actions"><Link className="primary-link" to="/products">Explore products</Link><Link className="text-button" to="/services">Our services</Link></div></div></div>
  </section>
}
