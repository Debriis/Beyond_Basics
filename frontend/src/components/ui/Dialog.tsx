import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
export function Dialog({ children, onClose, label, className = 'zoom-dialog' }: { children: ReactNode; onClose: () => void; label: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.showModal()
    return () => { dialog?.close(); document.body.style.overflow = overflow }
  }, [])
  return <dialog ref={ref} className={className} data-lenis-prevent aria-label={label} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>{children}</dialog>
}
