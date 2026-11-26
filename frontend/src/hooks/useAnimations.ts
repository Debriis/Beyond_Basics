import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SplitType from 'split-type'

gsap.registerPlugin(ScrollTrigger)

export function useAnimations(ready: boolean) {
  useLayoutEffect(() => {
    if (!ready) return
    const media = gsap.matchMedia()
    media.add({ normal: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' }, context => {
      if (context.conditions?.reduced) return
      const split = new SplitType('.animated-hero .title-line', { types: 'chars' })
      const titleChars = document.querySelectorAll('.animated-hero .title-line .char')
      const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } })
      entrance.from(titleChars, { yPercent: 115, rotationX: -55, rotationZ: 3, transformOrigin: '50% 100%', opacity: .15, duration: .95, stagger: .035, clearProps: 'transform,opacity' }, .05)
        .from('.animated-hero .hero-product', { y: 70, rotation: -9, rotationY: -18, opacity: 0, duration: 1.3, clearProps: 'transform,opacity' }, .25)
        .from('.animated-hero .hero-intro', { y: 18, opacity: 0, duration: .65, stagger: .1, clearProps: 'transform,opacity' }, .8)

      const float = gsap.to('.hero-card-float', { y: -13, rotation: 1.5, duration: 3.5, repeat: -1, yoyo: true, ease: 'sine.inOut', paused: true })
      let heroVisible = true
      const syncFloat = () => { if (heroVisible && !document.hidden) float.play(); else float.pause() }
      const visibility = ScrollTrigger.create({ trigger: '.animated-hero', start: 'top bottom', end: 'bottom top', onToggle: state => { heroVisible = state.isActive; syncFloat() } })
      syncFloat()
      document.addEventListener('visibilitychange', syncFloat)

      gsap.from('.manifesto-statement h2>span', { color: '#45454a', stagger: .12, scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'center 40%', scrub: .7 } })
      gsap.from('.manifesto-rule', { scaleX: 0, transformOrigin: 'left', scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'center 35%', scrub: .7 } })
      gsap.from('.footer-word>span', { yPercent: 105, rotation: 3, duration: 1, stagger: .12, clearProps: 'transform', ease: 'power3.out', scrollTrigger: { trigger: '.footer-word', start: 'top 95%', once: true } })

      const hero = document.querySelector<HTMLElement>('.animated-hero .hero-object-wrap')
      const card = document.querySelector<HTMLElement>('.hero-card-interaction')
      const pointerMedia = window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)')
      const rotateX = card ? gsap.quickTo(card, 'rotationX', { duration: .65, ease: 'power3.out' }) : null
      const rotateY = card ? gsap.quickTo(card, 'rotationY', { duration: .65, ease: 'power3.out' }) : null
      let bounds: DOMRect | null = null
      const enter = () => { bounds = hero?.getBoundingClientRect() || null }
      const move = (event: PointerEvent) => {
        if (!pointerMedia.matches || event.pointerType !== 'mouse' || !bounds) return
        rotateX?.(-(event.clientY - bounds.top - bounds.height / 2) / bounds.height * 10)
        rotateY?.((event.clientX - bounds.left - bounds.width / 2) / bounds.width * 12)
      }
      const leave = () => { rotateX?.(0); rotateY?.(0) }
      hero?.addEventListener('pointerenter', enter)
      hero?.addEventListener('pointermove', move)
      hero?.addEventListener('pointerleave', leave)

      return () => {
        document.removeEventListener('visibilitychange', syncFloat)
        hero?.removeEventListener('pointerenter', enter)
        hero?.removeEventListener('pointermove', move)
        hero?.removeEventListener('pointerleave', leave)
        rotateX?.tween.kill()
        rotateY?.tween.kill()
        visibility.kill()
        float.kill()
        split.revert()
      }
    })
    let active = true
    void document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh() })
    return () => { active = false; media.revert() }
  }, [ready])
}
