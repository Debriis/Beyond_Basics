import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { markCatalogUpdated } from '../utils/catalogDelivery.ts'
export const queryKeys = {
  catalog: ['public', 'catalog'] as const,
  catalogSnapshot: ['public', 'catalog-snapshot'] as const,
  private: (user: string, scope: 'admin' | 'customer', resource: string, params: object = {}) => ['private', user, scope, resource, params] as const,
}
export const queryClient = new QueryClient({ defaultOptions: { queries: {
  staleTime: 15_000, gcTime: 120_000, refetchOnWindowFocus: true,
  retry: (count, error) => count < 1 && (!axios.isAxiosError(error) || !error.response || error.response.status >= 500) && !axios.isCancel(error),
  retryDelay: 1000,
}, mutations: { retry: false } } })
export function clearPrivateQueries() {
  void queryClient.cancelQueries({ queryKey: ['private'] })
  queryClient.removeQueries({ queryKey: ['private'] })
}
export function clearAdminQueries() {
  const predicate = (query: { queryKey: readonly unknown[] }) => query.queryKey[0] === 'private' && query.queryKey[2] === 'admin'
  void queryClient.cancelQueries({ predicate })
  queryClient.removeQueries({ predicate })
}
export function invalidateAfterWrite(path: string) {
  const resources = path.startsWith('/admin/finance') ? ['finance-monthly','finance-product','finance-order']
    : path.startsWith('/admin/catalog') ? ['catalog', 'dashboard', 'analytics', 'finance-product']
    : /^\/(admin\/)?orders(\/|$)/.test(path) ? ['orders', 'summary', 'history', 'dashboard', 'analytics', 'customers', 'finance-monthly','finance-product','finance-order']
    : /^\/(admin\/)?enquiries(\/|$)/.test(path) ? ['enquiries', 'dashboard', 'analytics'] : []
  if (path.startsWith('/admin/catalog')) {
    markCatalogUpdated()
    void queryClient.invalidateQueries({ queryKey: queryKeys.catalog })
  }
  return queryClient.invalidateQueries({ predicate: query => query.queryKey[0] === 'private' && resources.includes(String(query.queryKey[3])) })
}
