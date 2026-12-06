import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { Plus } from 'lucide-react'
import type { Product } from '../../types'

type ProductPickerProps = {
  products: Product[]
  quantities: Record<string, number>
  onAdd: (productId: string) => void
}

export function ProductPicker({ products, quantities, onAdd }: ProductPickerProps) {
  const rail = useRef<HTMLDivElement>(null)

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(rail.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || [])
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (index < 0 || !buttons.length) return
    event.preventDefault()
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowRight' ? 1 : -1)))
    buttons[next].focus({ preventScroll: true })
    buttons[next].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' })
  }

  return <div className="selection-picker-wrap">
    <p className="sr-only" id="selection-picker-help">Choose a product image to add it to your selection. Swipe to browse, or use the left and right arrow keys.</p>
    <div ref={rail} className="selection-picker" role="group" aria-label="Add products" aria-describedby="selection-picker-help" onKeyDown={moveFocus}>
      {products.map(product => {
        const quantity = quantities[product.id] || 0
        return <button
          type="button"
          key={product.id}
          className="selection-product-card"
          data-selected={quantity > 0 || undefined}
          aria-label={`Add ${product.name} to selection${quantity ? `. ${quantity} selected` : ''}`}
          title={product.name}
          disabled={!product.inquiryAvailability || quantity >= 999}
          onClick={() => onAdd(product.id)}
        >
          <img src={product.images[0]} alt="" loading="lazy" draggable={false}/>
          {quantity > 0 && <span className="selection-product-count" aria-hidden="true">{quantity}</span>}
          <span className="selection-product-add" aria-hidden="true"><Plus size={18}/></span>
        </button>
      })}
    </div>
  </div>
}
