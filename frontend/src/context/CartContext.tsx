import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { cartKey, restoreCart } from '../utils/order'
import type { CartItem } from '../utils/order'
import { CartContext } from './useCart'
export function CartProvider({children}: {children: ReactNode}) {
  const [items,setItems] = useState<CartItem[]>(() => { try { return restoreCart(JSON.parse(localStorage.getItem('bb-cart-v1') || '[]')) } catch { return [] } })
  useEffect(() => { try { localStorage.setItem('bb-cart-v1',JSON.stringify(items)) } catch { /* Cart remains usable in memory. */ } }, [items])
  function add(item: CartItem) {
    if (!restoreCart([item]).length) return
    setItems(current => {
      const key = cartKey(item)
      const existing = current.find(entry => cartKey(entry) === key)
      return existing ? current.map(entry => cartKey(entry) === key ? {...entry,quantity:Math.min(999,entry.quantity+item.quantity)} : entry) : [...current,item]
    })
  }
  function quantity(key: string, value: number) { setItems(current => current.map(item => cartKey(item) === key ? {...item,quantity:Math.max(1,Math.min(999,Math.trunc(value)||1))} : item)) }
  return <CartContext.Provider value={{items,add,quantity,remove:key=>setItems(current=>current.filter(item=>cartKey(item)!==key)),clear:()=>setItems([]),count:items.reduce((sum,item)=>sum+item.quantity,0)}}>{children}</CartContext.Provider>
}
