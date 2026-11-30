import type { OrderStatus } from '../../types/orders'
const steps: {status: OrderStatus; label: string}[] = [
  {status:'new',label:'Requested'}, {status:'accepted',label:'Accepted'},
  {status:'in_production',label:'In production'}, {status:'ready',label:'Ready'}, {status:'completed',label:'Completed'},
]
export function OrderProgress({status}: {status: OrderStatus}) {
  const current = steps.findIndex(step => step.status === status)
  if (current < 0) return <p className="workspace-muted">This request is closed. Contact the studio if you have a question.</p>
  return <ol className="order-progress" aria-label="Order progress">{steps.map((step,index) => <li key={step.status} aria-current={index === current ? 'step' : undefined} className={index < current ? 'is-complete' : ''}><span aria-hidden="true">{index+1}</span><span>{step.label}</span></li>)}</ol>
}
