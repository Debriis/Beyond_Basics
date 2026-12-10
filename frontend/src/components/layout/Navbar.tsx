import { useEffect, useRef, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { ShoppingBag, UserRound } from 'lucide-react'
import gsap from 'gsap'
import { useCart } from '../../context/useCart'
import { useAuth } from '../../context/useAuth'
import { ThemeToggle } from './ThemeToggle'
import { BrandWordmark } from '../brand/BrandWordmark'

const links = [['NFC cards', '/nfc'], ['Products', '/products'], ['Services', '/services'], ['The studio', '/studio']]

export function Navbar() {
  const {count}=useCart()
  const auth=useAuth()
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const panel = dialog.current!
    const toggleButton = toggle.current
    const overflow = document.body.style.overflow
    panel.showModal()
    const animation=window.matchMedia('(prefers-reduced-motion: reduce)').matches?null:gsap.fromTo(panel.querySelectorAll('.mobile-nav-link'),{y:40,opacity:0},{y:0,opacity:1,duration:.6,stagger:.06,ease:'power3.out',clearProps:'all'})
    document.body.style.overflow = 'hidden'
    const desktop = window.matchMedia('(min-width: 1101px)')
    const resize = () => { if (desktop.matches) setOpen(false) }
    desktop.addEventListener('change', resize)
    return () => {
      animation?.revert()
      panel.close()
      document.body.style.overflow = overflow
      toggleButton?.focus({ preventScroll: true })
      desktop.removeEventListener('change', resize)
    }
  }, [open])

  return <header className="navbar">
    <Link className="wordmark" to="/" aria-label="Beyond Basic home"><BrandWordmark/></Link>
    <nav aria-label="Main navigation" className="nav-links">
      {links.map(([label, to]) => <NavLink key={to} to={to}>{label}</NavLink>)}
      <Link to={auth.isAdmin?'/admin/dashboard':auth.session?'/account':'/login'} aria-label={auth.session?'Your account':'Sign in'}><UserRound size={19}/></Link>
      <Link className="nav-cart" to="/cart" aria-label={`Cart, ${count} items`}><ShoppingBag size={18}/><span>{count}</span></Link>
      <Link className="nav-cta" to="/bulk-order">Bulk order </Link>
    </nav>
    <ThemeToggle/>
    <Link className="mobile-cart" to="/cart" aria-label={`Cart, ${count} items`}><ShoppingBag size={19}/><span>{count}</span></Link>
    <button ref={toggle} className="menu-button" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}><span>Menu</span><span className="hamburger"><i/><i/></span></button>
    <dialog ref={dialog} id="mobile-menu" className="mobile-menu" aria-label="Main navigation" data-lenis-prevent onCancel={() => setOpen(false)}>
      <div className="mobile-menu-top"><span className="wordmark"><BrandWordmark/></span><button autoFocus className="menu-button is-open" aria-label="Close menu" onClick={() => setOpen(false)}><span>Close</span><span className="hamburger"><i/><i/></span></button></div>
      <nav aria-label="Mobile navigation">{[['Home', '/'], ...links, ['Cart', '/cart'], [auth.session?'Your account':'Sign in',auth.session?'/account':'/login'], ...(auth.isAdmin?[['Studio dashboard','/admin/dashboard']]:[])].map(([label, to]) => <NavLink className="mobile-nav-link" key={to} to={to} onClick={() => setOpen(false)}>{label}</NavLink>)}</nav>
      <Link className="solid-button" to="/bulk-order" onClick={() => setOpen(false)}>Bulk order </Link>
    </dialog>
  </header>
}
