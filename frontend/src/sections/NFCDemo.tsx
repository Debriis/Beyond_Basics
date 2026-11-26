import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Wifi, RotateCcw } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ProductVisual } from '../components/products/ProductVisual'

gsap.registerPlugin(ScrollTrigger)
const destinations = [
  { name: 'Google Reviews', title: 'A lasting impression.', action: 'Your review destination', copy: 'A customer reaches your configured business review page.' },
  { name: 'Instagram', title: 'Meet your next follower.', action: 'Your Instagram profile', copy: 'A customer discovers your configured Instagram profile.' },
  { name: 'WhatsApp', title: 'Start a conversation.', action: 'Your business chat', copy: 'A customer reaches your configured WhatsApp conversation.' },
  { name: 'Payments', title: 'One less step.', action: 'Your payment destination', copy: 'A configured payment link opens. No real payments are processed in this simulation.' },
  { name: 'Website', title: 'Your world, opened.', action: 'Your business website', copy: 'A customer arrives at your configured business website.' },
]

export function NFCDemo() {
  const scope = useRef<HTMLElement>(null)
  const sequence = useRef<gsap.core.Timeline | null>(null)
  const [destination, setDestination] = useState(0)
  const [connected, setConnected] = useState(false)
  const [playing, setPlaying] = useState(false)
  const replay = useRef<gsap.core.Timeline | null>(null)
  const current = destinations[destination]

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)', reduced: '(prefers-reduced-motion: reduce)' }, context => {
      const reduced = context.conditions?.reduced
      const desktop = context.conditions?.desktop
      // Touch users control the demo explicitly. Manual replay also takes over
      // from desktop scroll choreography, so reset cannot be undone by scrolling.
      replay.current?.kill()
      setPlaying(false)
      setConnected(false)
      if (reduced || !desktop) return
      const root = scope.current!
      sequence.current = gsap.timeline({ scrollTrigger: {
        trigger: root, start: desktop ? 'top top' : 'top 25%', end: desktop ? 'bottom bottom' : 'bottom 60%', scrub: .7,
        onUpdate: self => setConnected(self.progress > .58),
      } })
        .fromTo(root.querySelector('.demo-card'), { xPercent: desktop ? -32 : 0, yPercent: desktop ? 25 : 15, rotation: desktop ? -19 : -12, rotationY: -14 }, { xPercent: desktop ? 38 : 25, yPercent: -8, rotation: -7, rotationY: 0, duration: .5, ease: 'power2.inOut' }, 0)
        .fromTo(root.querySelector('.signal'), { scale: .65, opacity: 0 }, { scale: 1.2, opacity: .6, duration: .15 }, .38)
        .to(root.querySelector('.signal'), { scale: 1.65, opacity: 0, duration: .18 }, .53)
        .fromTo(root.querySelector('.phone-destination'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .2 }, .52)
        .to(root.querySelector('.demo-card'), { xPercent: desktop ? -10 : 8, yPercent: 8, rotation: -15, duration: .2 }, .72)
        .fromTo(root.querySelector('.experience-endline'), { scaleX: 0 }, { scaleX: 1, duration: .2 }, .8)
      return () => { sequence.current = null }
    })
    return () => { media.revert(); replay.current?.kill() }
  }, [])

  function simulate() {
    if (playing) return
    const root = scope.current!
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    sequence.current?.scrollTrigger?.disable(false)
    sequence.current?.pause()
    if (reduced) { setConnected(true); return }
    setPlaying(true)
    replay.current?.kill()
    replay.current = gsap.timeline({ onComplete: () => { setPlaying(false); setConnected(true) } })
      .to(root.querySelector('.demo-card'), { xPercent: 28, yPercent: -8, rotation: -6, duration: .5, ease: 'power2.inOut' })
      .fromTo(root.querySelector('.signal'), { scale: .7, opacity: .7 }, { scale: 1.5, opacity: 0, duration: .35 })
      .to(root.querySelector('.phone-destination'), { autoAlpha: 1, y: 0, duration: .3 }, '<')
      .to(root.querySelector('.demo-card'), { xPercent: 0, yPercent: 0, rotation: -15, duration: .5 }, '<')
  }

  function reset() {
    sequence.current?.scrollTrigger?.disable(false)
    sequence.current?.pause()
    replay.current?.kill()
    setPlaying(false)
    setConnected(false)
    const root = scope.current!
    gsap.set(root.querySelector('.demo-card'), { clearProps: 'all' })
    gsap.set(root.querySelector('.phone-destination'), { clearProps: 'all' })
    gsap.set(root.querySelector('.signal'), { clearProps: 'all' })
  }

  return <section className="experience" id="experience" ref={scope} aria-labelledby="experience-heading">
    <div className="experience-sticky">
      <div className="section-meta"><span>01 / THE CONNECTION</span><span>SCROLL TO EXPERIENCE</span></div>
      <div className="experience-layout">
        <div className="experience-copy"><span className="eyebrow">LESS FRICTION. MORE POSSIBILITY.</span><h2 id="experience-heading">ONE TAP.<br/><span>A WORLD</span><br/>OPENS.</h2><p>From something you hold<br/>to someone you connect with.</p><div className="demo-controls"><button className="text-button" onClick={simulate} disabled={playing}>{playing ? 'Connecting…' : connected ? 'Replay the tap' : 'Simulate a tap'}<ArrowUpRight size={15}/></button><button className="reset-demo" onClick={reset} aria-label="Reset NFC simulation"><RotateCcw size={14}/></button></div><small>VISUAL SIMULATION / NO REAL NFC OR PAYMENTS</small></div>
        <div className="demo-scene">
          <div className="demo-card"><ProductVisual/></div><div className="signal"><i/><i/><i/></div>
          <div className="phone"><div className="phone-hardware"><span>9:41</span><Wifi size={12}/></div><div className="phone-island"/>
            <div className="phone-idle" aria-hidden={connected}><Wifi size={26}/><p>Ready to connect.</p><span>A NEW INTRODUCTION AWAITS</span></div>
            <div className={`phone-destination ${connected ? 'is-connected' : ''}`} aria-hidden={!connected}>
              <div className="connection-notice"><Check size={12}/> CONNECTION SIMULATED</div><div className="sample-logo">E<span>.</span></div><small>EXAMPLE BUSINESS</small><h3>Everyday Studio</h3><p>Considered design. Lasting impressions.</p><div className="destination-content" key={destination}><span>{current.name}</span><h4>{current.title}</h4><p>{current.copy}</p><div>{current.action}<ArrowUpRight size={12}/></div></div><small>DESTINATION PREVIEW ONLY</small>
            </div><div className="phone-home"/>
          </div><span className="demo-caption">TAP. SCAN. CONNECT.</span>
        </div>
      </div>
      <div className="experience-bottom"><div className="destination-tabs" role="group" aria-label="Example destinations">{destinations.map((item, index) => <button key={item.name} aria-pressed={destination === index} onClick={() => setDestination(index)}>{item.name}</button>)}</div><span aria-live="polite">{connected ? 'CONNECTED / EXAMPLE PROFILE' : 'NFC + QR / CONFIGURED FOR YOU'}</span></div>
      <div className="experience-endline"/>
    </div>
  </section>
}



