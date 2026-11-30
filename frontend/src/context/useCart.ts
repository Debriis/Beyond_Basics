import { createContext, useContext } from 'react'
import type { CartItem } from '../utils/order'
interface CartContextValue { items: CartItem[]; add: (item: CartItem) => boolean; addMany: (items: CartItem[], next?: string) => boolean; remove: (key: string) => void; quantity: (key: string, value: number) => void; clear: () => void; count: number }
export const CartContext=createContext<CartContextValue|null>(null)
export function useCart() {const cart=useContext(CartContext);if(!cart)throw new Error('Cart provider is required');return cart}
