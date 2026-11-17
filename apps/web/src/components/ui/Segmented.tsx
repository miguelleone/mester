import { useRef, type KeyboardEvent } from 'react'
import { cn } from './cn'

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  /** nome do grupo para leitores de tela */
  label: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const heights = { sm: 'h-9 text-[13px]', md: 'h-11 text-[15px]', lg: 'h-[52px] text-[16px]' }

// Alternador em pílula: trilho preto, opção ativa em branco. No teclado funciona como um grupo de rádio (Tab entra, setas trocam).
export function Segmented<T extends string>({ value, options, onChange, label, size = 'md', className }: Props<T>) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: KeyboardEvent, i: number) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + options.length) % options.length
    onChange(options[next].value)
    buttons.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex shrink-0 rounded-full bg-ink-1 p-1 font-medium', heights[size], className)}>
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => { buttons.current[i] = el }}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKeyDown(e, i)}
          className={cn(
            'h-full rounded-full whitespace-nowrap transition-colors focus-visible:outline-offset-[-2px]',
            size === 'sm' ? 'px-3.5' : 'px-5',
            value === o.value ? 'bg-white text-ink-1' : 'text-white/75 hover:text-white focus-visible:outline-white',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
