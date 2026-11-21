import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export function useAnimations(ready: boolean) {
  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const lenis = new Lenis({ duration: .9, anchors: true, prevent: node => Boolean(node.closest('dialog')) })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.title-line', { yPercent: 110, duration: 1.15, stagger: .12 }, .1)
        .from('.hero-product', { y: 70, rotation: -8, rotationY: -15, opacity: 0, duration: 1.5 }, .2)
        .from('.hero-intro,.hero-description,.hero-object-caption', { opacity: 0, duration: .8, stagger: .1 }, .8)
      gsap.from('.manifesto-statement h2>span', { color: '#353530', stagger: .15, scrollTrigger: { trigger: '.manifesto', start: 'top 65%', end: 'center 35%', scrub: 1 } })
      gsap.from('.manifesto-rule', { scaleX: 0, transformOrigin: 'left', scrollTrigger: { trigger: '.manifesto', start: 'center 70%', end: 'center 30%', scrub: 1 } })
      gsap.from('.footer-word span', { yPercent: 70, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: '.footer', start: 'top 90%', end: 'bottom bottom', scrub: .8 } })
    })
    let active = true
    void document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh() })
    return () => { active = false; context.revert(); lenis.destroy(); gsap.ticker.remove(tick) }
  }, [])

  useLayoutEffect(() => {
    if (!ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.showcase').forEach((element, index) => {
        const object = element.querySelector('.showcase-object')
        const timeline = gsap.timeline({ scrollTrigger: { trigger: element, start: 'top 85%', end: 'center 45%', scrub: .7 } })
        timeline.from(object, { y: 90, rotation: index === 1 ? 7 : -7, scale: .88, ease: 'power2.out' })
          .from(element.querySelector('.showcase-copy'), { clipPath: 'inset(0 0 100% 0)', ease: 'power2.out' }, .05)
      })
    })
    ScrollTrigger.refresh()
    return () => context.revert()
  }, [ready])
}
