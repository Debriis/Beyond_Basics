import './brand-wordmark.css'

export function BrandWordmark() {
  return <span className="brand-wordmark" role="img" aria-label="Beyond Basic">
    <span className="brand-beyond" aria-hidden="true">BEYOND</span>
    <span className="brand-basic" aria-hidden="true">BASIC</span>
  </span>
}
