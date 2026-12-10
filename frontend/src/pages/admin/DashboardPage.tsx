import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { RefreshCw, Package, ClipboardList, MessageSquare } from 'lucide-react'
import { apiError } from '../../services/api'
import { useApiQuery } from '../../hooks/useApiQuery'
import { money } from '../../utils/inquiry'
import { dateRange } from '../../utils/dashboard'
import { usePageTitle } from '../../hooks/usePageTitle'
import { orderStatuses, statusLabel } from '../../types/orders'
import type { OrderStatus } from '../../types/orders'
import { DataSkeleton, ErrorState, RefreshState } from '../../components/ui/DataState'
import { FinancialOverview } from '../../components/finance/FinancialOverview'
import { CacheHealth } from './CacheHealth'
export interface StudioOverview {
  from:string;to:string;timezone:string;orders:number;customers:number;knownOrderValue:number;quoteRequired:number;
  counts:Partial<Record<OrderStatus,number>>;openEnquiries:number;availableProducts:number;unavailableProducts:{id:string;name:string}[];
  daily:{day:string;orders:number;value:number}[];
  recent:{id:string;name:string;status:OrderStatus;bulk:boolean;created_at:string;value:number;quoteRequired:boolean;units:number}[];
  topProducts:{id:string;name:string;units:number;requests:number}[];
}
export function DashboardPage(){
  usePageTitle('Studio overview')
  const [params,setParams]=useSearchParams(),[measure,setMeasure]=useState<'orders'|'value'>('orders')
  const [showCache,setShowCache]=useState(false)
  const fallback=dateRange(30),from=params.get('from')||fallback.from,to=params.get('to')||fallback.to,status=params.get('status')||'all',type=params.get('type')||'all'
  const query=useApiQuery<StudioOverview>('/admin/dashboard','dashboard',{from,to,status,type}),data=query.data
  function change(values:Record<string,string>){const next=new URLSearchParams(params);Object.entries(values).forEach(([key,value])=>value==='all'?next.delete(key):next.set(key,value));setParams(next)}
  const selectedPeriod=[7,30,90].find(days=>{const range=dateRange(days);return range.from===from&&range.to===to})||'custom'
  const counts=data?.counts||{},max=Math.max(1,...(data?.daily||[]).map(day=>Number(day[measure])))
  const points=(data?.daily||[]).map((day,i,all)=>`${52+(i/Math.max(1,all.length-1))*740},${216-(Number(day[measure])/max)*184}`).join(' ')
  const orderLink=(filter:string)=>`/admin/orders?status=${filter}`
  return <section className="admin-content overview-page">
    <header className="admin-page-title"><div><h1>Studio overview</h1><p>Finances, production and the conversations that come next.</p></div><div className="overview-refresh"><RefreshState fetching={query.isFetching} paused={query.fetchStatus==='paused'} updatedAt={query.dataUpdatedAt}/><button className="workspace-button secondary" onClick={()=>void query.refetch()} disabled={query.isFetching}><RefreshCw size={16} aria-hidden="true"/>Refresh</button></div></header>
    <FinancialOverview/><h2 className="overview-operational-title">Order activity</h2>
    <div className="overview-filters"><label>Period<select value={selectedPeriod} onChange={e=>{if(e.target.value!=='custom')change(dateRange(Number(e.target.value)))}}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="custom">Custom dates</option></select></label><label>From<input type="date" value={from} max={to} onChange={e=>{if(e.target.value)change({from:e.target.value})}}/></label><label>To<input type="date" value={to} min={from} onChange={e=>{if(e.target.value)change({to:e.target.value})}}/></label><label>Status<select value={status} onChange={e=>change({status:e.target.value})}><option value="all">All statuses</option>{orderStatuses.map(s=><option value={s} key={s}>{statusLabel[s]}</option>)}</select></label><label>Request type<select value={type} onChange={e=>change({type:e.target.value})}><option value="all">All requests</option><option value="individual">Individual</option><option value="bulk">Bulk</option></select></label></div>
    {query.isError&&<ErrorState message={apiError(query.error)} retry={()=>void query.refetch()}/>}
    {!data&&!query.isError?<DataSkeleton variant="dashboard" label={query.fetchStatus==='paused'?'Waiting for connection':'Loading studio overview'}/>:data?<div aria-busy={query.isFetching}>
      <div className="overview-kpis">{[
        ['Order requests',data.orders,'/admin/orders'],['Known request value',money(Number(data.knownOrderValue)),'/admin/orders'],['New requests',counts.new||0,orderLink('new')],['In production',counts.in_production||0,orderLink('in_production')],['Ready to deliver',counts.ready||0,orderLink('ready')],['Need a custom quote',data.quoteRequired,'/admin/orders'],
      ].map(([label,value,link])=><Link to={String(link)} key={label}><span>{label}</span><strong>{value}</strong></Link>)}</div>
      <p className="overview-note">Order estimates, including recorded shipping; declined and cancelled requests are excluded from value. These request estimates are not recognized revenue. Recorded profitability appears in the financial overview. Dates use India time.</p>
      <div className="overview-chart-grid"><section className="overview-panel overview-trend"><header><div><h2>Request activity</h2><p>{data.customers} customers in this period</p></div><div className="overview-chart-toggle" role="group" aria-label="Chart measure"><button aria-pressed={measure==='orders'} onClick={()=>setMeasure('orders')}>Requests</button><button aria-pressed={measure==='value'} onClick={()=>setMeasure('value')}>Value</button></div></header>
        {data.orders===0?<div className="overview-chart-empty"><ClipboardList size={28} aria-hidden="true"/><p>No requests match this period and these filters.</p></div>:<><div className="overview-mobile-axis overview-mobile-axis-top"><span>{measure==='value'?'Known estimate':'Requests'}</span><span>0–{measure==='value'?money(max):max}</span></div><svg className="overview-line-chart" preserveAspectRatio="none" viewBox="0 0 810 260" role="img" aria-label={`${measure==='orders'?'Daily order requests':'Daily known request estimates'}, ${from} to ${to}. Exact figures in the table below.`}>{[0,.5,1].map(tick=><g key={tick}><line x1="52" x2="792" y1={216-tick*184} y2={216-tick*184}/><text x="44" y={220-tick*184} textAnchor="end">{measure==='value'?money(Math.round(max*tick)):Math.round(max*tick)}</text></g>)}<polyline points={points}/><text x="52" y="250">{from.slice(5)}</text><text x="792" y="250" textAnchor="end">{to.slice(5)}</text></svg><div className="overview-mobile-axis"><span>{from}</span><span>{to}</span></div></>}
        <details className="overview-chart-data"><summary>View daily figures</summary><div className="overview-table-wrap" tabIndex={0} role="region" aria-label="Scrollable data table"><table><thead><tr><th>Date</th><th>Requests</th><th>Known estimate</th></tr></thead><tbody>{data.daily.map(day=><tr key={day.day}><td>{day.day}</td><td>{day.orders}</td><td>{money(Number(day.value))}</td></tr>)}</tbody></table></div></details>
      </section><section className="overview-panel overview-pipeline"><header><h2>Production pipeline</h2></header><div>{orderStatuses.map(s=><Link to={orderLink(s)} key={s}><span><i className={`pipeline-dot status-${s}`}/>{statusLabel[s]}</span><strong>{counts[s]||0}</strong></Link>)}</div></section></div>
      <div className="overview-bottom-grid"><section className="overview-panel"><header><h2>Recent requests</h2><Link className="workspace-text-button" to="/admin/orders">View all orders</Link></header>{!data.recent.length?<p className="overview-empty">No requests in the selected period.</p>:<div className="overview-table-wrap"><table><thead><tr><th>Customer / reference</th><th>Status</th><th className="number">Items</th><th className="number">Estimate</th></tr></thead><tbody>{data.recent.map(order=><tr key={order.id}><td><Link to={`/admin/orders?search=${order.id}`}><strong>{order.name||'Customer'}</strong><span>{order.id.slice(0,8).toUpperCase()} · {new Date(order.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})}</span></Link></td><td><span className={`order-status status-${order.status}`}>{statusLabel[order.status]}</span></td><td className="number">{order.units}</td><td className="number">{order.quoteRequired?'Quote required':money(Number(order.value))}</td></tr>)}</tbody></table></div>}</section>
      <section className="overview-panel"><header><h2>Most requested products</h2></header>{!data.topProducts.length?<p className="overview-empty">Product demand appears when orders arrive.</p>:<div className="overview-table-wrap"><table><thead><tr><th>Product</th><th className="number">Units</th><th className="number">Requests</th></tr></thead><tbody>{data.topProducts.map(product=><tr key={product.id}><td>{product.name}</td><td className="number">{product.units}</td><td className="number">{product.requests}</td></tr>)}</tbody></table></div>}</section></div>
      <section className="overview-current" aria-label="Current studio priorities"><Link to="/admin/enquiries"><MessageSquare size={19} aria-hidden="true"/><span><strong>{data.openEnquiries} open enquiries</strong>Across all dates</span></Link><Link to="/admin/products"><Package size={19} aria-hidden="true"/><span><strong>{data.availableProducts} products available</strong>{data.unavailableProducts.length?`${data.unavailableProducts.length} unavailable · review the collection`:'All published products are available'}</span></Link><Link className="workspace-button secondary" to="/admin/products">Manage collection</Link></section>
    </div>:null}
    <details className="overview-cache" onToggle={event=>setShowCache(event.currentTarget.open)}><summary>Cache health</summary>{showCache&&<CacheHealth/>}</details>
  </section>
}
