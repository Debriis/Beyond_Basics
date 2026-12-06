import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SplitType from 'split-type'
gsap.registerPlugin(ScrollTrigger)
export function usePageMotion(pathname:string,ready:boolean) {
  useLayoutEffect(()=>{
    if(pathname==='/'||pathname==='/nfc'||!ready||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const headings=Array.from(document.querySelectorAll<HTMLElement>('main .route-page h1, main #services-heading'))
    const labels=headings.map(heading=>({heading,label:heading.getAttribute('aria-label')}))
    headings.forEach(heading=>heading.setAttribute('aria-label',heading.innerText.replace(/\s+/g,' ').trim()))
    const split=new SplitType(headings,{types:'words,chars'})
    split.chars?.forEach(char=>char.setAttribute('aria-hidden','true'))
    const ctx=gsap.context(()=>{
      if(split.chars?.length)gsap.from(split.chars,{yPercent:80,rotationX:-50,opacity:.15,stagger:{amount:Math.min(.5,split.chars.length*.018)},duration:.8,ease:'power3.out',clearProps:'transform,opacity'})
      const gallery=document.querySelector('.product-gallery')
      if(gallery)gsap.from(gallery,{clipPath:'inset(0 0 100% 0)',duration:1,ease:'power3.out',clearProps:'clipPath'})
      gsap.utils.toArray<HTMLElement>('.catalog-entry').forEach((element,index)=>{
        gsap.from(element.querySelector('img'),{scale:1.12,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:element,start:'top 92%',once:true},clearProps:'transform'})
        gsap.from(element.querySelector('.catalog-entry-copy'),{y:24,opacity:0,duration:.65,delay:index%2*.1,scrollTrigger:{trigger:element,start:'top 85%',once:true},clearProps:'transform,opacity'})
      })
      const panels=document.querySelectorAll('.order-form,.order-layout>aside,.studio-story,.studio-connect')
      if(panels.length) gsap.from(panels,{y:28,opacity:0,duration:.7,stagger:.12,ease:'power3.out',clearProps:'transform,opacity'})
    })
    return()=>{ctx.revert();split.revert();labels.forEach(({heading,label})=>{if(label===null)heading.removeAttribute('aria-label');else heading.setAttribute('aria-label',label)})}
  },[pathname,ready])
}
