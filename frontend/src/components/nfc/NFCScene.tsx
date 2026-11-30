import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { MutableRefObject } from 'react'
import type { ExhibitionProduct, SceneState } from './data'
function ProductModel({entry,index,state}:{entry:ExhibitionProduct;index:number;state:MutableRefObject<SceneState>}){
  const group=useRef<THREE.Group>(null),{size,invalidate}=useThree()
  const source=useLoader(THREE.TextureLoader,entry.front)
  const texture=useMemo(()=>{const t=source.clone();t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(entry.kind==='card'){t.repeat.set(.709,.408);t.offset.set(.146,.296)}else if(entry.kind==='slanted'){t.repeat.set(.55,.68);t.offset.set(.225,.17)}t.needsUpdate=true;return t},[source,entry.kind])
  const face=useMemo(()=>{const shape=new THREE.Shape(),w=8.56,h=5.398,r=.24,x=-w/2,y=-h/2;shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);const g=new THREE.ShapeGeometry(shape,12);for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setXY(i,(g.attributes.position.getX(i)+w/2)/w,(g.attributes.position.getY(i)+h/2)/h);return g},[])
  useEffect(()=>()=>{texture.dispose();face.dispose()},[texture,face])
  useFrame(()=>{
    if(!group.current)return
    const p=state.current.progress,mobile=size.width<=700,tablet=size.width>700&&size.width<=1000,w=state.current.weights['p'+index]||0
    const base=entry.kind==='card'?(mobile?.44:tablet?.48:.76):(mobile?.60:tablet?.75:1.02)
    group.current.position.set((mobile?0:tablet?1.8:2.5)+(1-w)*4.5,mobile?-1:THREE.MathUtils.lerp(-.8,.1,p)-(1-w)*1.7,-(1-w)*2)
    group.current.scale.setScalar(base*(.82+.18*w))
    group.current.rotation.set(.08+state.current.pointerY,THREE.MathUtils.lerp(.35,-.16,p)+(1-w)*1.4+state.current.pointerX,THREE.MathUtils.lerp(-.2,.07,p)+(1-w)*-.3)
    group.current.visible=w>.002
    if(state.current.visible&&performance.now()<state.current.until)invalidate()
  })
  const gold=entry.kind==='luxury'
  return <group ref={group} scale={.001}>{entry.kind==='card'?<><RoundedBox args={[8.56,5.398,.076]} radius={.22} smoothness={3}><meshStandardMaterial color="#183d2d" metalness={.2} roughness={.45}/></RoundedBox><mesh geometry={face} position-z={.04}><meshBasicMaterial map={texture} toneMapped={false}/></mesh></>:<>
    <group rotation-x={entry.kind==='slanted'?-.13:0} position-y={.1}>
      <RoundedBox args={[4,6,.045]} radius={.06} smoothness={2}><meshStandardMaterial color="#9daaaa" transparent opacity={.16} roughness={.2} depthWrite={false}/></RoundedBox>
      {entry.kind==='slanted'?<mesh position-z={.03}><planeGeometry args={[3.75,5.65]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>:null}
      {[-1,1].map(side=><mesh key={side} position={[side*1.98,0,.025]}><boxGeometry args={[.065,6.02,.08]}/><meshStandardMaterial color={gold?'#edc566':'#dce4de'} metalness={gold?.25:.3} roughness={.3}/></mesh>)}
      {[-1,1].map(side=><mesh key={side} position={[0,side*3,.025]}><boxGeometry args={[4.02,.065,.08]}/><meshStandardMaterial color={gold?'#d8b56a':'#dce4de'} metalness={gold?.65:.3} roughness={.3}/></mesh>)}
    </group>
    <RoundedBox args={[4.15,.065,1.5]} position={[0,-2.95,.3]} radius={.03}><meshStandardMaterial color={gold?'#d8b56a':'#b9c8c0'} metalness={gold?.25:.2} roughness={.3} transparent={!gold} opacity={gold?1:.5}/></RoundedBox>
    {gold&&[-1,1].map(side=><mesh key={side} position={[side*1.9,-2.45,.45]} rotation-x={-.65}><boxGeometry args={[.065,1.35,.065]}/><meshStandardMaterial color="#d8b56a" metalness={.25} roughness={.3}/></mesh>)}
  </>}</group>
}
export default function NFCScene({products,state,onReady,onWake}:{products:ExhibitionProduct[];state:MutableRefObject<SceneState>;onReady:()=>void;onWake:(wake?:()=>void)=>void}){
 const {invalidate}=useThree()
 useEffect(()=>{onWake(invalidate);onReady();return()=>onWake(undefined)},[invalidate,onWake,onReady])
 return <><ambientLight intensity={1.4}/><directionalLight position={[2,5,7]} intensity={2.2}/><directionalLight position={[-4,1,3]} intensity={1.2} color="#dce6db"/>{products.map((entry,index)=><ProductModel key={entry.product.id} entry={entry} index={index} state={state}/>)}</>
}
