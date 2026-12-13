import type { ReactNode } from 'react'
import { AlertCircle, WifiOff } from 'lucide-react'
import './data-state.css'
export function Skeleton({ className = '' }: { className?: string }) { return <span className={`skeleton ${className}`} aria-hidden="true"/> }
export function DataSkeleton({ variant = 'table', label = 'Loading content' }: { variant?: 'dashboard' | 'table' | 'cards' | 'detail' | 'form'; label?: string }) {
  return <div className={`data-skeleton skeleton-${variant}`} role="status" aria-label={label}><span className="sr-only">{label}…</span>
    {variant === 'dashboard' ? <><div className="skeleton-kpis">{Array.from({length:6},(_,i)=><div key={i}><Skeleton className="sk-label"/><Skeleton className="sk-number"/></div>)}</div><Skeleton className="sk-chart"/><div className="skeleton-rows">{Array.from({length:5},(_,i)=><Skeleton key={i} className="sk-row"/>)}</div></>
    : variant === 'cards' ? <div className="skeleton-card-grid">{Array.from({length:3},(_,i)=><div key={i}><Skeleton className="sk-image"/><Skeleton className="sk-title"/><Skeleton className="sk-line"/></div>)}</div>
    : variant === 'form' || variant === 'detail' ? <div className="skeleton-detail-grid"><Skeleton className="sk-image"/><div><Skeleton className="sk-title"/>{Array.from({length:4},(_,i)=><Skeleton key={i} className="sk-field"/>)}</div></div>
    : <div className="skeleton-rows">{Array.from({length:5},(_,i)=><div className="sk-table-row" key={i}><Skeleton className="sk-label"/><Skeleton className="sk-line"/><Skeleton className="sk-label"/></div>)}</div>}
  </div>
}
export function ErrorState({ message, retry, children }: { message: string; retry?: () => void; children?: ReactNode }) {
  return <div className="data-error" role="alert"><AlertCircle size={19} aria-hidden="true"/><div><p>{message}</p>{retry&&<button className="workspace-text-button" onClick={retry}>Try again</button>}{children}</div></div>
}
export function RefreshState({ fetching, paused, updatedAt }: { fetching: boolean; paused?: boolean; updatedAt?: number }) {
  return <span className="data-refresh" role="status" aria-live="polite">{paused ? <><WifiOff size={15} aria-hidden="true"/>Offline · reconnect to refresh</> : fetching ? 'Updating…' : updatedAt ? `Updated ${new Date(updatedAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}` : ''}</span>
}
export function Pagination({ page, total, size = 25, busy, onPage, label }: { page: number; total: number; size?: number; busy?: boolean; onPage: (page:number)=>void; label: string }) {
  if (page === 1 && total <= size) return null
  return <nav className="admin-pagination" aria-label={label}><button disabled={busy||page<=1} onClick={()=>onPage(page-1)}>Previous</button><span>Page {page} of {Math.max(1,Math.ceil(total/size))}</span><button disabled={busy||page*size>=total} onClick={()=>onPage(page+1)}>Next</button></nav>
}
