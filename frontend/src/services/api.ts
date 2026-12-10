import axios from 'axios'
import type { CatalogData } from '../types'
import { supabase } from './supabase'
import { apiBase } from '../utils/apiBase'
import { clearPrivateQueries, invalidateAfterWrite } from './queryClient'
export const api = axios.create({ baseURL: apiBase(import.meta.env.VITE_API_URL), timeout: 10000 })
api.interceptors.request.use(async config => {
  if (/^\/(account|orders|admin)(\/|$)/.test(config.url || '') && supabase) {
    const { data } = await supabase.auth.getSession()
    if (data.session) config.headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }
  return config
})
api.interceptors.response.use(response => {
  if (['post','put','patch','delete'].includes(response.config.method || '')) void invalidateAfterWrite(response.config.url || '')
  return response
}, error => {
  if ([401,403].includes(error.response?.status) && /^\/(orders|admin)(\/|$)/.test(error.config?.url || '')) {
    clearPrivateQueries()
    window.dispatchEvent(new Event('beyond-basic:permissions-changed'))
  }
  return Promise.reject(error)
})
export function apiError(error: unknown) { return axios.isAxiosError(error) ? error.response?.data?.error?.message || 'Connection failed. Please retry.' : error instanceof Error ? error.message : 'Please try again.' }
export async function loadCatalog(signal?: AbortSignal): Promise<CatalogData> {
  const keys = ['products', 'profile', 'projects', 'socials', 'faqs', 'categories', 'services', 'branding'] as const
  const { data: response } = await api.get('/catalog', { signal, timeout: 55_000 })
  const data = response?.data
  keys.forEach(key=>{const value=data?.[key];if(['profile','branding'].includes(key) ? !value||typeof value!=='object'||typeof value[key==='profile'?'name':'tagline']!=='string' : !Array.isArray(value))throw new Error('The catalog response is invalid. Please contact the studio.')})
  return data as CatalogData
}
