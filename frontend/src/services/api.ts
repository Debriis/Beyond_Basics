import axios from 'axios'
import type { CatalogData } from '../types'
import { supabase } from './supabase'
import { apiBase } from '../utils/apiBase'
import { clearPrivateQueries, invalidateAfterWrite } from './queryClient'
import { publicCatalog } from '../../shared/publicCatalog.ts'
import { catalogRequestBase } from '../utils/catalogDelivery'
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
  const { data: response } = await api.get('/catalog', {
    signal, timeout:70_000, baseURL:catalogRequestBase(import.meta.env.PROD,apiBase(import.meta.env.VITE_API_URL)),
  })
  return publicCatalog(response?.data)
}
export async function loadCatalogSnapshot(signal?: AbortSignal): Promise<CatalogData> {
  const {data:response} = await api.get('/catalog-snapshot.json',{baseURL:'/',signal,timeout:5000})
  if (typeof response?.generatedAt !== 'string' || !Number.isFinite(Date.parse(response.generatedAt))) throw new Error('Invalid catalogue snapshot.')
  return publicCatalog(response.data)
}
