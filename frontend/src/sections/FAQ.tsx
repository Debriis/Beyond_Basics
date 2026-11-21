import { Plus } from 'lucide-react'
import type { FAQItem } from '../types'
export function FAQ({ items }: { items: FAQItem[] }) {
  return <div className="faq"><p className="eyebrow">A FEW THINGS TO KNOW</p><h2>Good questions.</h2><div className="faq-list">{items.map((item, index) => <details key={item.id}><summary><span>0{index + 1}</span>{item.question}<Plus size={17}/></summary><p>{item.answer}</p></details>)}</div></div>
}
