import type { Customer } from '../utils/order'
export const orderStatuses = ['new', 'accepted', 'in_production', 'ready', 'completed', 'declined', 'cancelled'] as const
export type OrderStatus = typeof orderStatuses[number]
export const statusLabel: Record<OrderStatus, string> = { new: 'New request', accepted: 'Accepted', in_production: 'In production', ready: 'Ready', completed: 'Completed', declined: 'Declined', cancelled: 'Cancelled' }
export const nextStatuses: Record<OrderStatus, OrderStatus[]> = { new: ['accepted', 'declined', 'cancelled'], accepted: ['in_production', 'cancelled'], in_production: ['ready', 'cancelled'], ready: ['completed', 'cancelled'], completed: [], declined: [], cancelled: [] }
export interface SavedOrder {
  id: string; user_id: string; customer: Customer; status: OrderStatus; version: number; bulk: boolean; customer_note: string; created_at: string; updated_at: string;
  items: { productId: string; variantId: string; name: string; variant: string; image: string; quantity: number; additionalQr: number; destination: string; unitPrice: number | null }[];
  estimate: { shipping?: number; totalMin?:number|null; totalMax?:number|null; base: number; qrMin: number; qrMax: number; quoteRequired: boolean; currency: string };
}
export interface OrderEvent { id: string; from_status: OrderStatus; to_status: OrderStatus; note: string; created_at: string; actor_id: string }
export interface OrderSummary { counts: Record<OrderStatus, number>; total: number }
export interface AdminOrderList { orders: SavedOrder[]; total: number; page: number; pageSize: number }
