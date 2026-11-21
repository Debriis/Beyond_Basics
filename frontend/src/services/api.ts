import axios from 'axios'
import type { CatalogData } from '../types'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api'), timeout: 10000 })
export async function loadCatalog(): Promise<CatalogData> {
  const keys = ['products', 'profile', 'projects', 'socials', 'faqs', 'categories'] as const
  const results = await Promise.all(keys.map(key => api.get(`/${key}`)))
  return Object.fromEntries(keys.map((key, i) => [key, results[i].data.data])) as unknown as CatalogData
}
