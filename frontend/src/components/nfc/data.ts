import type { Product } from '../../types'
export interface ExhibitionProduct { product: Product; front: string; theme: string; statement: string; kind:'card'|'slanted'|'luxury'; title:string[] }
export function exhibitionProducts(products: Product[]): ExhibitionProduct[] {
  return products.map(product=>({product,front:product.images[0],theme:product.id==='luxury-t-stand'?'#29251e':product.id==='slanted-acrylic-stand'?'#1b252b':'#17372c',statement:product.id==='luxury-t-stand'?'A presence worth noticing.':product.id==='slanted-acrylic-stand'?'An invitation to connect.':'Your identity. A new dimension.',kind:product.category==='NFC Business Cards'?'card':product.id==='luxury-t-stand'?'luxury':'slanted',title:product.category==='NFC Business Cards'?[product.id==='matte-nfc-card'?'MATTE':'GLOSSY','NFC CARD.']:product.id==='luxury-t-stand'?['LUXURY','T-SHAPED.']:['SLANTED','ACRYLIC.']}))
}
export interface SceneState { progress:number; weights:Record<string,number>; until:number; pointerX:number; pointerY:number; visible:boolean; wake?:()=>void }
export const smooth=(value:number)=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t)}
