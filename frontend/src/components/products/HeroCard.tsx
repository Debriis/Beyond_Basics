import { Wifi } from 'lucide-react'

/** Homepage brand illustration. Actual product images live in the collection. */
export function HeroCard() {
  return <div className="hero-card-float"><div className="hero-card-interaction"><div className="hero-card" role="img" aria-label="Beyond Basic black NFC card brand illustration">
    <div className="hero-card-edge"/>
    <div className="hero-card-face">
      <div className="hero-card-top"><span className="hero-card-monogram">B<span>B</span><sup>®</sup></span><Wifi size={25} strokeWidth={1.3}/></div>
      <div className="hero-card-brand">BEYOND BASIC</div>
      <div className="hero-card-bottom"><span className="hero-card-qr" aria-hidden="true"><i/><i/><i/></span></div>
    </div>
  </div></div></div>
}
