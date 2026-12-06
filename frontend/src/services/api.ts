import axios from 'axios'
import type { CatalogData } from '../types'
import { supabase } from './supabase'
import { apiBase } from '../utils/apiBase'
export const api = axios.create({ baseURL: apiBase(import.meta.env.VITE_API_URL), timeout: 10000 })
api.interceptors.request.use(async config => {
  if (/^\/(account|orders|admin)(\/|$)/.test(config.url || '') && supabase) {
    const { data } = await supabase.auth.getSession()
    if (data.session) config.headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }
  return config
})
export function apiError(error: unknown) { return axios.isAxiosError(error) ? error.response?.data?.error?.message || 'Connection failed. Please retry.' : error instanceof Error ? error.message : 'Please try again.' }
export async function loadCatalog(): Promise<CatalogData> {
  const keys = ['products', 'profile', 'projects', 'socials', 'faqs', 'categories', 'services', 'branding'] as const
  const results = await Promise.all(keys.map(key => api.get(`/${key}`)))
  results.forEach((result,index)=>{const value=result.data?.data;if(['profile','branding'].includes(keys[index]) ? !value||typeof value!=='object'||typeof value[keys[index]==='profile'?'name':'tagline']!=='string' : !Array.isArray(value))throw new Error('Invalid catalog response. Check VITE_API_URL points to the backend /api endpoint.')})
  return Object.fromEntries(keys.map((key, i) => [key, results[i].data.data])) as unknown as CatalogData
}
