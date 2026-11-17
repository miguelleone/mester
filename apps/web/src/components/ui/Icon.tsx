import { cn } from './cn'

// Ícones de traço fino (24×24, 1.6 px), desenhados à mão para o Mester
const paths = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  arrowLeft: 'M19 12H5m6-6l-6 6 6 6',
  arrowRight: 'M5 12h14m-6-6l6 6-6 6',
  arrowUpRight: 'M7 17L17 7M8 7h9v9',
  chevronDown: 'M6 9l6 6 6-6',
  pin: 'M12 21s-6.5-5.6-6.5-10.4a6.5 6.5 0 0113 0C18.500 15.400 12 21 12 21zM12 13a2.4 2.4 0 100-4.800 2.400 2.400 0 000 4.800z',
  map: 'M9 4.500l-5.500 2v13L9 17.500l6 2 5.500-2v-13l-5.500 2-6-2zM9 4.500v13M15 6.500v13',
  list: 'M8.500 6.500h11M8.500 12h11M8.500 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01',
  grid: 'M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20c.8-3.600 3.800-5.500 7.500-5.500s6.700 1.900 7.500 5.500',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5.200l3.300 2',
  camera: 'M4 8.500h3.200l1.500-2.500h6.600l1.500 2.500H20v10H4v-10zM12 16.500a3.200 3.200 0 100-6.400 3.200 3.200 0 000 6.400z',
  link: 'M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1',
  alert: 'M12 8v5M12 16.500h.01M12 21a9 9 0 100-18 9 9 0 000 18z',
  logout: 'M14 5H6v14h8M10 12h10m-3.500-3.500L20 12l-3.500 3.500',
} as const

export type IconName = keyof typeof paths

export function Icon({ name, className, size = 20 }: { name: IconName; className?: string; size?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      <path d={paths[name]} />
    </svg>
  )
}
