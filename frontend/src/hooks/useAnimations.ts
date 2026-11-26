import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export function useAnimations(ready: boolean) {
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add({ reduced: '(prefers-reduced-motion: reduce)', desktop: '(min-width: 901px) and (hover: hover) and (pointer: fine)', mobile: '(max-width: 900px)' }, context => {
      if (context.conditions?.reduced) return
      const desktop = context.conditions?.desktop
      // Native touch scrolling stays in charge on phones and tablets.
      const lenis = desktop ? new Lenis({ duration: .85, anchors: { offset: -100 }, prevent: node => Boolean(node.closest('dialog')) }) : null
      const tick = (time: number) => lenis?.raf(time * 1000)
      lenis?.on('scroll', ScrollTrigger.update)
      if (lenis) gsap.ticker.add(tick)
      const observer = new MutationObserver(() => {
        if (document.querySelector('dialog[open]')) lenis?.stop()
        else lenis?.start()
      })
      if (lenis) observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })

      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.title-line', { yPercent: 115, rotation: 3, duration: 1.1, stagger: .12, clearProps: 'transform' }, .05)
        .from('.hero-product', { y: 55, rotation: -7, opacity: 0, duration: 1.35 }, .2)
        .from('.hero-orbit', { scale: .7, rotation: -35, opacity: 0, duration: 1.5 }, .1)
        .from('.hero-intro,.hero-description,.hero-object-caption', { y: 15, opacity: 0, duration: .7, stagger: .08 }, .65)
      const float = gsap.to('.hero-orbit .chrome-orbit', { y: -12, rotation: 9, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true })
      ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: self => self.isActive ? float.play() : float.pause() })
      gsap.from('.manifesto-statement h2>span', { color: '#46464a', stagger: .15, scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'center 40%', scrub: .7 } })
      gsap.from('.manifesto-rule', { scaleX: 0, transformOrigin: 'left', scrollTrigger: { trigger: '.manifesto', start: 'center 75%', end: 'center 35%', scrub: .7 } })
      gsap.from('.footer-word span', { yPercent: 100, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.footer-word', start: 'top 95%', once: true } })
      gsap.utils.toArray<HTMLElement>('.service-card,.trust-card,.delivery-card,.studio-intro').forEach(element => {
        gsap.from(element, { y: 38, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: element, start: 'top 94%', once: true } })
      })
      gsap.from('.delivery-art', { rotation: -25, y: 50, scrollTrigger: { trigger: '.delivery-card', start: 'top bottom', end: 'bottom top', scrub: 1 } })
      document.querySelectorAll<HTMLElement>('[data-count]').forEach(element => {
        const final = Number(element.dataset.count)
        const count = { value: 0 }
        gsap.to(count, { value: final, duration: 1.5, ease: 'power2.out', snap: { value: 1 }, onUpdate: () => { element.textContent = String(count.value) }, scrollTrigger: { trigger: element, start: 'top 90%', once: true } })
      })
      const cleanups: (() => void)[] = []
      if (desktop) {
        const hero = document.querySelector<HTMLElement>('.hero-object-wrap')!
        const product = hero.querySelector<HTMLElement>('.hero-product')!
        const x = gsap.quickTo(product, 'x', { duration: .8, ease: 'power3.out' })
        const y = gsap.quickTo(product, 'y', { duration: .8, ease: 'power3.out' })
        const move = (event: PointerEvent) => {
          const rect = hero.getBoundingClientRect()
          x((event.clientX - rect.left - rect.width / 2) * .035)
          y((event.clientY - rect.top - rect.height / 2) * .035)
        }
        const leave = () => { x(0); y(0) }
        hero.addEventListener('pointermove', move)
        hero.addEventListener('pointerleave', leave)
        cleanups.push(() => { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); x.tween.kill(); y.tween.kill() })
        document.querySelectorAll<HTMLElement>('.hero-actions .primary-link,.nav-cta').forEach(button => {
          const moveX = gsap.quickTo(button, 'x', { duration: .4 })
          const moveY = gsap.quickTo(button, 'y', { duration: .4 })
          const onMove = (event: PointerEvent) => { const rect = button.getBoundingClientRect(); moveX((event.clientX - rect.left - rect.width / 2) * .12); moveY((event.clientY - rect.top - rect.height / 2) * .18) }
          const onLeave = () => { moveX(0); moveY(0) }
          button.addEventListener('pointermove', onMove)
          button.addEventListener('pointerleave', onLeave)
          cleanups.push(() => { button.removeEventListener('pointermove', onMove); button.removeEventListener('pointerleave', onLeave); moveX.tween.kill(); moveY.tween.kill(); gsap.set(button, { clearProps: 'transform' }) })
        })
      }
      return () => {
        cleanups.forEach(cleanup => cleanup())
        document.querySelectorAll<HTMLElement>('[data-count]').forEach(element => { element.textContent = element.dataset.count || '' })
        observer.disconnect()
        lenis?.destroy()
        gsap.ticker.remove(tick)
      }
    })
    let active = true
    void document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh() })
    // Details and inquiry panels can change the document's section positions.
    const refresh = () => ScrollTrigger.refresh()
    document.addEventListener('toggle', refresh, true)
    return () => { active = false; media.revert(); document.removeEventListener('toggle', refresh, true) }
  }, [])

  useLayoutEffect(() => {
    if (!ready) return
    const media = gsap.matchMedia()
    media.add({ reduced: '(prefers-reduced-motion: reduce)', desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, context => {
      if (context.conditions?.reduced) return
      gsap.utils.toArray<HTMLElement>('.showcase').forEach((element, index) => {
        gsap.timeline({ scrollTrigger: { trigger: element, start: 'top 92%', once: true } })
          .from(element.querySelector('.showcase-object'), { y: 60, rotation: index === 1 ? 6 : -6, scale: .94, duration: 1.1, ease: 'power3.out' })
          .from(element.querySelector('.showcase-copy'), { y: 22, opacity: 0, duration: .75, clearProps: 'transform,opacity' }, .15)
      })
    })
    ScrollTrigger.refresh()
    return () => media.revert()
  }, [ready])
}
