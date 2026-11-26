import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { gsap } from 'gsap'

const links = [['Products', '#products'], ['Services', '#services'], ['The studio', '#about'], ['Contact', '#contact']]

export function Navbar({ onInquiry }: { onInquiry: () => void }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  const animation = useRef<gsap.core.Timeline | null>(null)

  function close(after?: () => void) {
    if (closing.current) return
    closing.current = true
    const finish = () => {
      dialog.current?.close()
      setOpen(false)
      closing.current = false
      toggle.current?.focus({ preventScroll: true })
      after?.()
    }
    animation.current?.kill()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish()
    else animation.current = gsap.timeline({ onComplete: finish }).to(dialog.current, { opacity: 0, y: -16, duration: .22, ease: 'power2.in' })
  }

  useEffect(() => {
    if (!open) return
    const panel = dialog.current!
    panel.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation.current = gsap.timeline()
        .fromTo(panel, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: .35 })
        .fromTo(panel.querySelectorAll('.mobile-nav-link'), { y: 55, opacity: 0, rotate: 3 }, { y: 0, opacity: 1, rotate: 0, duration: .55, stagger: .07, ease: 'power3.out' }, .1)
    } else gsap.set(panel, { clearProps: 'all' })
    const desktop = window.matchMedia('(min-width: 901px)')
    const handleResize = () => { if (desktop.matches) close() }
    desktop.addEventListener('change', handleResize)
    return () => {
      animation.current?.kill()
      panel.close()
      document.body.style.overflow = overflow
      desktop.removeEventListener('change', handleResize)
    }
  }, [open])
  return <header className="navbar">
    <a className="wordmark" href="#home" aria-label="Beyond Basic home">BEYOND BASIC<span>®</span></a>
    <span className="nav-edition">INDEPENDENT DESIGN STUDIO / INDIA</span>
    <nav aria-label="Main navigation" className="nav-links">
      {links.slice(0, 3).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      <button className="nav-cta" onClick={onInquiry}>Let’s talk <ArrowUpRight size={16}/></button>
    </nav>
    <button ref={toggle} className="menu-button" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}><span>Menu</span><span className="hamburger"><i/><i/></span></button>
    <dialog ref={dialog} id="mobile-menu" className="mobile-menu" aria-label="Main navigation" data-lenis-prevent onCancel={event => { event.preventDefault(); close() }}>
      <div className="mobile-menu-top"><span className="wordmark">BEYOND BASIC®</span><button autoFocus className="menu-button is-open" aria-label="Close menu" onClick={() => close()}><span>Close</span><span className="hamburger"><i/><i/></span></button></div>
      <p className="eyebrow">SOMETHING BEYOND ORDINARY.</p>
      <nav aria-label="Mobile navigation">{links.map(([label, href]) => <a className="mobile-nav-link" key={href} href={href} onClick={event => { event.preventDefault(); close(() => { window.location.hash = href }) }}>{label}<ArrowUpRight aria-hidden="true"/></a>)}</nav>
      <button className="solid-button" onClick={() => close(onInquiry)}>Let’s make an impression <ArrowUpRight size={20}/></button>
      <div className="mobile-menu-foot"><span>DESIGNED IN INDIA.</span><a href="https://www.instagram.com/beyondbasic.af/" target="_blank" rel="noopener noreferrer">@beyondbasic.af</a></div>
    </dialog>
  </header>
}
