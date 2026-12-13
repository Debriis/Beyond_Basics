import { publicCatalog } from '../shared/publicCatalog.ts'
import { apiBase } from '../src/utils/apiBase.ts'

export function createCatalogHandler({ origin, fetcher = fetch, timeout = 65_000 }: {
  origin: string | undefined; fetcher?: typeof fetch; timeout?: number
}) {
  return async (request: Request): Promise<Response> => {
    const headers = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' }
    if (new URL(request.url).pathname !== '/api/catalog') return Response.json({error:{message:'Not found.'}},{status:404,headers})
    if (!['GET','HEAD'].includes(request.method)) return Response.json({error:{message:'Method not allowed.'}},{status:405,headers:{...headers,Allow:'GET, HEAD'}})
    try {
      const base = new URL(apiBase(origin))
      if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error('Invalid origin')
      const response = await fetcher(`${base.href.replace(/\/$/,'')}/catalog`, {
        headers:{Accept:'application/json'}, signal:AbortSignal.timeout(timeout), redirect:'error', cache:'no-store',
      })
      if (!response.ok) throw new Error('Upstream unavailable')
      const body = await response.json() as {data?:unknown} | null
      const data = publicCatalog(body?.data)
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({data}),{headers:{
        'Content-Type':'application/json; charset=utf-8', 'X-Content-Type-Options':'nosniff',
        'Cache-Control':'public, max-age=0, must-revalidate',
        'Vercel-CDN-Cache-Control':'public, s-maxage=60, stale-while-revalidate=300, stale-if-error=86400',
      }})
    } catch {
      return Response.json({error:{message:'The latest catalogue is temporarily unavailable.'}},{status:503,headers})
    }
  }
}
