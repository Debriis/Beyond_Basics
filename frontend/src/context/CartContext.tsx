import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { cartKey, restoreCart } from '../utils/order'
import type { CartItem } from '../utils/order'
import { CartContext } from './useCart'
import { useAuth } from './useAuth'
function merge(current: CartItem[], incoming: CartItem[]) {
  return incoming.reduce((all, item) => { const key = cartKey(item); return all.some(entry => cartKey(entry) === key) ? all.map(entry => cartKey(entry) === key ? { ...entry, quantity: Math.min(999, entry.quantity + item.quantity) } : entry) : [...all, item] }, current).slice(0, 50)
}
function UserCart({ children, owner }: { children: ReactNode; owner: string | null }) {
  const navigate = useNavigate(), storageKey = `bb-cart-v2-${owner || 'guest'}`
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const existing = restoreCart(JSON.parse(localStorage.getItem(storageKey) || '[]'))
      const pending = owner ? restoreCart(JSON.parse(sessionStorage.getItem('bb-pending-cart') || '[]')) : []
      return merge(existing, pending)
    } catch { return [] }
  })
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(items)); if (owner) sessionStorage.removeItem('bb-pending-cart') } catch { /* Cart remains usable in memory. */ } }, [items, owner, storageKey])
  function addMany(incoming: CartItem[], next = '/cart') {
    const valid = restoreCart(incoming)
    if (!valid.length) return false
    if (!owner) {
      try { sessionStorage.setItem('bb-pending-cart', JSON.stringify(valid)) } catch { /* Visitor can return to select again. */ }
      navigate(`/login?next=${encodeURIComponent(next)}`); return false
    }
    setItems(current => merge(current, valid)); return true
  }
  function quantity(key: string, value: number) { setItems(current => current.map(item => cartKey(item) === key ? { ...item, quantity: Math.max(1, Math.min(999, Math.trunc(value) || 1)) } : item)) }
  return <CartContext.Provider value={{ items, add: item => addMany([item]), addMany, quantity, remove: key => setItems(current => current.filter(item => cartKey(item) !== key)), clear: () => setItems([]), count: items.reduce((sum, item) => sum + item.quantity, 0) }}>{children}</CartContext.Provider>
}
export function CartProvider({ children }: { children: ReactNode }) { const { session } = useAuth(); const owner = session?.user.id || null; return <UserCart key={owner || 'guest'} owner={owner}>{children}</UserCart> }
