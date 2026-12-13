import { useApiQuery } from '../../hooks/useApiQuery'
import { apiError } from '../../services/api'
import { DataSkeleton, ErrorState } from '../../components/ui/DataState'
interface CacheStats {configured:boolean;connected:boolean;bypassing:boolean;hits:number;misses:number;errors:number;bypasses:number;coalesced:number;invalidations:number}
export function CacheHealth(){
  const query=useApiQuery<CacheStats>('/admin/cache','cache'),data=query.data
  return <div className="overview-cache-content">{query.isError&&<ErrorState message={apiError(query.error)} retry={()=>void query.refetch()}/>}{!data&&query.isPending?<DataSkeleton label="Checking cache health"/>:data&&<><p>{!data.configured?'Redis is not configured. Reads use Supabase.':data.bypassing?'Cache bypass active. Reads use Supabase.':data.connected?'Redis connected.':'Redis disconnected. Reads use Supabase.'}</p><dl title="Counters cover this backend process since its last restart.">{[['Cache hits',data.hits],['Misses',data.misses],['Database bypasses',data.bypasses],['Shared requests',data.coalesced],['Invalidations',data.invalidations],['Cache errors',data.errors]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><button className="workspace-text-button" disabled={query.isFetching} onClick={()=>void query.refetch()}>Refresh cache health</button></>}</div>
}
