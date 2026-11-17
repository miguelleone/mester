import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from './cn'
import { Icon, type IconName } from './Icon'
import { Spinner } from './Spinner'

type Variant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'link'
type Size = 'sm' | 'md' | 'lg'

// Pílulas: preta para ações, branca para as secundárias e a de destaque só para a ação principal da tela
const variants: Record<Variant, string> = {
  primary: 'bg-ink-1 text-white enabled:hover:bg-[#2c2c2c]',
  secondary: 'bg-white text-ink-1 enabled:hover:bg-paper-2',
  accent: 'bg-accent text-ink-1 enabled:hover:brightness-95',
  ghost: 'text-ink-1 enabled:hover:bg-paper-2',
  // Link entre colchetes: [ ver espaço ]
  link: 'text-ink-1',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-[14px] gap-1.5',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-[52px] px-6 text-[16px] gap-2',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
  block?: boolean
  icon?: IconName
  iconRight?: IconName
}

export function Button({ variant = 'primary', size = 'md', loading, block, icon, iconRight, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  if (variant === 'link') {
    return (
      <button
        {...rest}
        type={type}
        disabled={disabled || loading}
        className={cn('group inline-flex items-center gap-1 rounded-sm text-[14px] font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40', variants.link, className)}
      >
        <span aria-hidden className="text-ink-3">[</span>
        <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-ink-1">{children}</span>
        <span aria-hidden className="text-ink-3">]</span>
      </button>
    )
  }
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap transition-[background-color,filter] select-none',
        'disabled:cursor-not-allowed disabled:opacity-40',
        sizes[size], variants[variant], block && 'w-full', className,
      )}
    >
      {loading ? <Spinner /> : icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} className="-ml-0.5" />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} className="-mr-0.5" />}
    </button>
  )
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  icon: IconName
  variant?: Exclude<Variant, 'link'>
  size?: Size
  children?: ReactNode
}

const round: Record<Size, string> = { sm: 'size-9', md: 'size-11', lg: 'size-[52px]' }

// Botão redondo de um ícone; o label vira aria-label e title
export function IconButton({ label, icon, variant = 'primary', size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      title={label}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full transition-[background-color,filter] disabled:cursor-not-allowed disabled:opacity-40', round[size], variants[variant], className)}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : size === 'lg' ? 22 : 20} />
    </button>
  )
}
