import { Skeleton } from '../ui/DataState'

function ChartSkeleton() {
  return <div className="financial-charts" aria-hidden="true">
    <div className="finance-chart"><Skeleton className="finance-sk-title"/><Skeleton className="finance-sk-line"/><Skeleton className="finance-sk-plot"/><Skeleton className="finance-sk-readout"/></div>
    <div className="finance-chart"><Skeleton className="finance-sk-title"/><Skeleton className="finance-sk-line"/><Skeleton className="finance-sk-trend"/></div>
  </div>
}

export function FinanceSkeleton({ variant }: { variant: 'overview' | 'product' | 'order' }) {
  const label = `Loading ${variant === 'overview' ? 'monthly finances' : variant === 'product' ? 'product economics' : 'order profitability'}`
  return <div className="data-skeleton finance-skeleton" role="status" aria-label={label}>
    <span className="sr-only">{label}…</span>
    {variant === 'overview' ? <>
      <Skeleton className="finance-sk-title"/>
      <div className="finance-kpis">{Array.from({length:4},(_,i)=><div key={i}><Skeleton className="finance-sk-line"/><Skeleton className="finance-sk-number"/><Skeleton className="finance-sk-line"/></div>)}</div>
      <Skeleton className="finance-sk-policy"/><ChartSkeleton/>
    </> : variant === 'product' ? <>
      <Skeleton className="finance-sk-tabs"/>
      <div className="finance-unit-layout"><div>{Array.from({length:6},(_,i)=><Skeleton className="finance-sk-row" key={i}/>)}</div><div><Skeleton className="finance-sk-number"/>{Array.from({length:4},(_,i)=><Skeleton className="finance-sk-row" key={i}/>)}</div></div>
      <Skeleton className="finance-sk-policy"/><ChartSkeleton/>
    </> : <>
      <div className="finance-order-totals">{Array.from({length:4},(_,i)=><div key={i}><Skeleton className="finance-sk-line"/><Skeleton className="finance-sk-number"/></div>)}</div>
      <Skeleton className="finance-sk-policy"/>{Array.from({length:8},(_,i)=><Skeleton className="finance-sk-row" key={i}/>)}<Skeleton className="finance-sk-readout"/>
    </>}
  </div>
}
