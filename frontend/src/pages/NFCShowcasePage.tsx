import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CatalogStatus } from './ProductsPage'
import type { DataPageProps } from './ProductsPage'
import { OrderSelection } from '../components/nfc/OrderSelection'
import type { OrderSelectionHandle } from '../components/nfc/OrderSelection'
import { money } from '../utils/inquiry'
import { usePageTitle } from '../hooks/usePageTitle'
import { exhibitionProducts } from '../components/nfc/data'
import type { SceneState } from '../components/nfc/data'
import '../nfc-showcase.css'
const Viewport=lazy(()=>import('../components/nfc/NFCViewport'))
gsap.registerPlugin(ScrollTrigger)
class SceneBoundary extends Component<{children:ReactNode;onError:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}componentDidCatch(){this.props.onError()}render(){return this.state.failed?null:this.props.children}}
export default function NFCShowcasePage({data,error,retry}:DataPageProps){
 usePageTitle('The collection')
 const root=useRef<HTMLDivElement>(null),scene=useRef<SceneState>({progress:0,weights:{p0:1,p1:0,p2:0},until:0,pointerX:0,pointerY:0,visible:true})
 const orderSelection=useRef<OrderSelectionHandle>(null)
 const products=useMemo(()=>exhibitionProducts(data?.products||[]),[data])
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[failed,setFailed]=useState(false),[ready,setReady]=useState(false),[active,setActive]=useState(0)
 const staticMode=reduced||failed
 const product=products[active]?.product||products[0]?.product
 const drag=useRef<{id:number;x:number;y:number;rx:number;ry:number}|null>(null)
 const selectedTween=useRef<gsap.core.Timeline|null>(null)
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[])
 const sceneWake=useCallback((wake?:()=>void)=>{scene.current.wake=wake?()=>{scene.current.until=performance.now()+1200;wake()}:undefined},[])
 const sceneReady=useCallback(()=>{setReady(true);scene.current.wake?.();ScrollTrigger.refresh()},[])
 useLayoutEffect(()=>{
   if(!root.current||!products.length)return
   const el=root.current
   if(staticMode){scene.current.progress=1;return}
   const ctx=gsap.context(()=>{gsap.timeline({scrollTrigger:{trigger:el,start:()=>`top top+=${innerWidth<=700?70:88}`,end:'bottom bottom',scrub:.45},onUpdate:()=>scene.current.wake?.()}).to(scene.current,{progress:1,duration:1,ease:'none'},0)},el)
   const visible=()=>{scene.current.visible=!document.hidden;scene.current.wake?.()};document.addEventListener('visibilitychange',visible)
   return()=>{ctx.revert();document.removeEventListener('visibilitychange',visible)}
 },[products,staticMode])
 useEffect(()=>()=>{selectedTween.current?.kill();gsap.killTweensOf(scene.current);gsap.killTweensOf(scene.current.weights)},[])
 if(!data)return <CatalogStatus error={error} retry={retry}/>
 if(!product)return <section className="route-page"><h1>The collection is being prepared.</h1><Link to="/products">Back to catalog</Link></section>
 function choose(index:number){if(index===active)return;selectedTween.current?.kill();setActive(index);scene.current.pointerX=0;scene.current.pointerY=0;products.forEach((_,i)=>{scene.current.weights['p'+i]??=0});const values=Object.fromEntries(products.map((_,i)=>['p'+i,i===index?1:0]));if(staticMode){Object.assign(scene.current.weights,values);return}selectedTween.current=gsap.timeline({onUpdate:()=>scene.current.wake?.()}).to(scene.current.weights,{...values,duration:.85,ease:'power3.inOut'},0).to(root.current,{'--exhibition-tint':products[index].theme,duration:.85,ease:'power2.inOut'},0).fromTo('.nfc-shared-copy',{opacity:.15,y:14},{opacity:1,y:0,duration:.55,clearProps:'opacity,transform'},.15)}
 function reset(){gsap.to(scene.current,{pointerX:0,pointerY:0,duration:reduced?0:.5,onUpdate:()=>scene.current.wake?.()})}
 function order(){orderSelection.current?.prepare(product.id);document.getElementById('nfc-order')?.scrollIntoView({behavior:reduced?'instant':'smooth'})}
 return <>
 <div ref={root} className={`nfc-shared ${staticMode?'is-static':''}`}>
  <section className="nfc-shared-stage" aria-label="Interactive product collection">
   <div className={`nfc-shared-art ${ready||staticMode?'is-ready':''}`} aria-hidden="true">{!staticMode?<><SceneBoundary onError={()=>setFailed(true)}><Suspense fallback={null}><Viewport products={products} state={scene} onReady={sceneReady} onWake={sceneWake} onError={()=>setFailed(true)}/></Suspense></SceneBoundary>{!ready&&<div className="nfc-model-loading" role="status"><span className="sr-only">Loading 3D product</span></div>}</>:<img src={product.images[0]} alt=""/>}</div>
   <div className="nfc-shared-headings"><h1 className="nfc-shared-title nfc-shared-copy" aria-live="polite">{products[active].title[0]}<br/>{products[active].title[1]}</h1></div>
   <div className="nfc-shared-buy nfc-shared-copy"><Link to={`/products/${product.slug}`}>{product.name}</Link><strong>{product.price.min===null?'Contact for pricing':`From ${money(product.price.min)}`}</strong><button disabled={!product.inquiryAvailability} onClick={order}>{product.inquiryAvailability?'Customize & order':'Currently unavailable'}</button></div>
   {!staticMode&&<div className="nfc-inspect-zone" role="group" aria-label="Product inspection" onPointerDown={event=>{gsap.killTweensOf(scene.current,'pointerX,pointerY');drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,rx:scene.current.pointerX,ry:scene.current.pointerY};event.currentTarget.setPointerCapture(event.pointerId)}} onPointerMove={event=>{if(drag.current?.id===event.pointerId){scene.current.pointerX=Math.max(-.9,Math.min(.9,drag.current.rx+(event.clientX-drag.current.x)*.006));scene.current.pointerY=Math.max(-.35,Math.min(.35,drag.current.ry+(event.clientY-drag.current.y)*.003));scene.current.wake?.()}else if(event.pointerType==='mouse'){gsap.to(scene.current,{pointerX:(event.nativeEvent.offsetX/event.currentTarget.clientWidth-.5)*.18,pointerY:(event.nativeEvent.offsetY/event.currentTarget.clientHeight-.5)*.1,duration:.4,overwrite:'auto',onUpdate:()=>scene.current.wake?.()})}}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onPointerLeave={()=>{if(!drag.current)reset()}} tabIndex={0} onKeyDown={event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();gsap.to(scene.current,{pointerX:Math.max(-.9,Math.min(.9,scene.current.pointerX+(event.key==='ArrowRight'?.2:-.2))),duration:.3,onUpdate:()=>scene.current.wake?.()})}else if(event.key==='Escape')reset()}}/>}
   <div className="nfc-product-switcher" role="group" aria-label="Choose product">{products.map(({product:p},i)=><button key={p.id} aria-label={p.name} aria-pressed={active===i} onClick={()=>choose(i)}><img src={p.images[0]} alt=""/></button>)}</div>
  </section>
 </div>
 <div className="exhibition-more"><Link className="primary-link" to="/products">Explore More Products</Link></div>
 <OrderSelection ref={orderSelection} products={data.products} selectedId={product.id}/>
 </>
}
