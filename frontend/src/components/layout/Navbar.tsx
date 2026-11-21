import { useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'

export function Navbar({ onInquiry }: { onInquiry: () => void }) {
  const [open, setOpen] = useState(false)
  return <header className="navbar">
    <a className="wordmark" href="#home" aria-label="Beyond Basic home">BEYOND BASIC<span>®</span></a>
    <span className="nav-edition">INDEPENDENT DESIGN. INTELLIGENT CONNECTIONS.</span>
    <button className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={21}/> : <Menu size={21}/>}</button>
    <nav aria-label="Main navigation" className={`nav-links ${open ? 'open' : ''}`}>
      <a href="#products" onClick={() => setOpen(false)}>Collection</a>
      <a href="#about" onClick={() => setOpen(false)}>The studio</a>
      <button onClick={() => { setOpen(false); onInquiry() }}>Enquire <ArrowUpRight size={13}/></button>
    </nav>
  </header>
}
