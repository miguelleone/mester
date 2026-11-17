import {
  createContext, useContext, useId,
  type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'
import { cn } from './cn'
import { Icon } from './Icon'

type Ctx = { id: string; describedBy?: string; invalid: boolean }
const FieldContext = createContext<Ctx | null>(null)

type FieldProps = {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  children: ReactNode
  className?: string
}

// Mensagem de erro: sem vermelho, um ícone e peso no texto dão o aviso
export function ErrorText({ children, id, className }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <p id={id} role="alert" className={cn('flex items-start gap-1.5 text-[14px] font-medium', className)}>
      <Icon name="alert" size={18} className="mt-px" />
      {children}
    </p>
  )
}

// Campo: rótulo em cima, dica e erro ligados por aria
export function Field({ label, hint, error, optional, children, className }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <FieldContext.Provider value={{ id, describedBy, invalid: !!error }}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label htmlFor={id} className="text-[14px] font-medium">
          {label}
          {optional && <span className="ml-1.5 font-normal text-ink-3">opcional</span>}
        </label>
        {children}
        {hint && !error && <p id={hintId} className="text-[13px] text-ink-3">{hint}</p>}
        {error && <ErrorText id={errorId}>{error}</ErrorText>}
      </div>
    </FieldContext.Provider>
  )
}

function useField(id?: string) {
  const ctx = useContext(FieldContext)
  return {
    id: id ?? ctx?.id,
    'aria-describedby': ctx?.describedBy,
    'aria-invalid': ctx?.invalid || undefined,
  }
}

// Campo branco sobre o papel, sem borda. 16px evita o zoom do iOS.
const control = cn(
  'w-full rounded-field border-0 bg-white px-4 text-[16px] text-ink-1',
  'placeholder:text-ink-3 transition-shadow',
  'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink-1',
  'aria-invalid:shadow-[inset_0_0_0_2px_var(--color-ink-1)]',
  'disabled:cursor-not-allowed disabled:text-ink-3',
)

export function Input({ className, id, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...useField(id)} {...rest} className={cn(control, 'h-12', className)} />
}

export function Textarea({ className, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...useField(id)} rows={4} {...rest} className={cn(control, 'resize-y py-3 leading-snug', className)} />
}

export function Select({ className, id, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn('relative', className)}>
      <select {...useField(id)} {...rest} className={cn(control, 'h-12 cursor-pointer appearance-none pr-11')}>
        {children}
      </select>
      <Icon name="chevronDown" size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2" />
    </div>
  )
}

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; description?: ReactNode }

// Caixa de seleção: quadrado branco que fica preto com o visto
export function Checkbox({ label, description, className, ...rest }: CheckboxProps) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 py-1', className)}>
      <input type="checkbox" {...rest} className="peer sr-only" />
      <span aria-hidden className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-[7px] bg-white text-transparent transition-colors peer-checked:bg-ink-1 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-1">
        <Icon name="check" size={16} />
      </span>
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {description && <span className="text-[13px] text-ink-3">{description}</span>}
      </span>
    </label>
  )
}
