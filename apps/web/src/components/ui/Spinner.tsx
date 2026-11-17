import { cn } from './cn'

// Anel girando, na cor do texto ao redor
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cn('inline-block size-4 animate-spin-slow rounded-full border-[1.6px] border-current border-t-transparent align-[-2px]', className)} />
}
