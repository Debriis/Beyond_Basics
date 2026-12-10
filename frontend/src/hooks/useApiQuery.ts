import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/useAuth'
import { api } from '../services/api'
import { queryKeys } from '../services/queryClient'
export function useApiQuery<T>(path: string, resource: string, params: object = {}, scope: 'admin' | 'customer' = 'admin') {
  const auth = useAuth(), user = auth.session?.user.id || ''
  return useQuery<T>({
    queryKey: queryKeys.private(user, scope, resource, params),
    queryFn: async ({ signal }) => (await api.get<{ data: T }>(path, { params, signal })).data.data,
    enabled: Boolean(user) && (scope === 'customer' || auth.isAdmin),
    placeholderData: (previous, query) => query?.queryKey[1] === user && query.queryKey[2] === scope ? previous : undefined,
    refetchInterval: ['dashboard','finance-monthly'].includes(resource) ? 60_000 : false,
  })
}
