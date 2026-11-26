import { Plus } from 'lucide-react'
import type { FAQItem } from '../types'
export function FAQ({ items }: { items: FAQItem[] }) {
  return <div className="faq"><h1>Good questions.</h1><div className="faq-list">{items.map(item => <details key={item.id}><summary>{item.question}<Plus size={17}/></summary><p>{item.answer}</p></details>)}</div></div>
}
