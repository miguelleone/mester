import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

type Tone = 'success' | 'error' | 'info'
type Toast = { id: number; tone: Tone; message: ReactNode }

const ToastContext = createContext<((message: ReactNode, tone?: Tone) => void) | null>(null)

let seq = 0

// Aviso em pílula preta: no topo no celular (embaixo fica a barra de navegação), no rodapé no desktop. Some em 5s.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))

  const show = useCallback((message: ReactNode, tone: Tone = 'success') => {
    const id = ++seq
    setToasts((t) => [...t.slice(-2), { id, tone, message }])
    setTimeout(() => dismiss(id), 5000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-[2000] flex flex-col items-center gap-2 p-3 max-md:top-14 md:bottom-0 md:pb-5"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex max-w-full animate-rise items-center gap-2.5 rounded-full bg-ink-1 py-1.5 pr-1.5 pl-2 text-[14px] font-medium text-white shadow-float"
          >
            <span className={t.tone === 'success' ? 'flex size-7 items-center justify-center rounded-full bg-accent text-ink-1' : 'flex size-7 items-center justify-center rounded-full bg-white/15'}>
              <Icon name={t.tone === 'success' ? 'check' : t.tone === 'error' ? 'alert' : 'clock'} size={16} />
            </span>
            <span className="min-w-0 flex-1 pr-1">{t.message}</span>
            <button type="button" aria-label="Fechar aviso" onClick={() => dismiss(t.id)} className="flex size-8 items-center justify-center rounded-full text-white/70 hover:bg-white/15 hover:text-white focus-visible:outline-white">
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>')
  return ctx
}
