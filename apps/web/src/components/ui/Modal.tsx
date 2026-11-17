import { useEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './Button'

type ModalProps = { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }

// <dialog> nativo (prende o foco, fecha com Esc, devolve o foco) como folha de papel arredondada
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="m-auto w-[calc(100%-1.5rem)] max-w-[440px] rounded-sheet bg-paper p-0 text-ink-1 shadow-float backdrop:bg-ink-1/45 open:animate-rise"
    >
      <div className="flex items-start gap-3 px-6 pt-6">
        <h2 className="flex-1 pt-1 text-[30px]">{title}</h2>
        <IconButton label="Fechar" icon="close" variant="secondary" size="sm" onClick={onClose} />
      </div>
      <div className="px-6 pt-4 pb-6">{children}</div>
      {footer && <div className="flex justify-end gap-2 px-6 pb-6">{footer}</div>}
    </dialog>
  )
}
