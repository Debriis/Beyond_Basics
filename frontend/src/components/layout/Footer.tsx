import { Link } from 'react-router-dom'

const year = new Date().getFullYear()
export function Footer() {
  return <footer className="footer site-footer">
    <div className="footer-top"><nav aria-label="Footer navigation"><Link to="/products">Products</Link><Link to="/experience">How it works</Link><Link to="/faq">FAQs</Link><Link to="/studio">The Studio</Link><Link to="/bulk-order">Bulk order</Link></nav><button aria-label="Back to top" onClick={() => window.scrollTo({top:0, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>Top</button></div>
    <Link className="footer-word" to="/" aria-label="Beyond Basic home"><span className="brand-beyond">BEYOND</span><span className="brand-basic">BASIC.</span></Link>
    <div className="footer-bottom"><span>© {year} BEYOND BASIC</span><Link to="/privacy">Privacy</Link></div>
  </footer>
}
