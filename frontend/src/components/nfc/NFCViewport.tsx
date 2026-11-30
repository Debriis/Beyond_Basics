import { Canvas } from '@react-three/fiber'
import type { MutableRefObject } from 'react'
import type { ExhibitionProduct, SceneState } from './data'
import Scene from './NFCScene'
export default function NFCViewport({products,state,onReady,onWake,onError}:{products:ExhibitionProduct[];state:MutableRefObject<SceneState>;onReady:()=>void;onWake:(wake?:()=>void)=>void;onError:()=>void}){
  return <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[0,0,13],fov:42}} gl={{antialias:true,alpha:true,powerPreference:'low-power'}} onCreated={({gl})=>{gl.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();onError()},{once:true})}}><Scene products={products} state={state} onReady={onReady} onWake={onWake}/></Canvas>
}
