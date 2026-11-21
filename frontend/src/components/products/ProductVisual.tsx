import { Wifi } from 'lucide-react'

export function ProductVisual({ kind = 'card', business = 'BEYOND BASIC', className = '' }: { kind?: string; business?: string; className?: string }) {
  const stand = kind !== 'card'
  return <div className={`product-visual ${kind} ${className}`} role="img" aria-label={`Design mockup of ${stand ? kind === 'luxury' ? 'gold-edged T-shaped NFC stand' : 'slanted acrylic NFC stand' : 'a matte black NFC business card'}, not a product photograph`}>
    <div className="product-object">
      <div className="product-edge"/>
      <div className="product-face">
        <div className="object-top"><span className="object-monogram">B<span>B</span><i>®</i></span><Wifi className="object-nfc" size={24}/></div>
        <div className="object-identity"><span className="object-name">{business}</span><span className="object-subtitle">BEYOND ORDINARY.</span></div>
        {stand && <div className="stand-qr"><div className="qr-art" aria-hidden="true"><i/><i/><i/></div><span>TAP OR SCAN TO CONNECT</span></div>}
        <div className="object-bottom"><span>PREMIUM NFC SOLUTIONS</span>{!stand && <div className="qr-art" aria-hidden="true"><i/><i/><i/></div>}<span className="object-index">01 / BB</span></div>
      </div>
      <div className="stand-neck"/><div className="stand-base"/>
    </div>
  </div>
}
