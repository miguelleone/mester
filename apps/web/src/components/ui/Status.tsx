import { statusLabel, type SpaceStatus } from '../../api'
import { cn } from './cn'

// A jornada tem quatro etapas; o tom vai do branco ao preto e termina no destaque
export const statuses = Object.keys(statusLabel) as SpaceStatus[]
export const statusStep: Record<SpaceStatus, number> = { reportado: 1, com_proposta: 2, em_obra: 3, adotado: 4 }
export const statusShort: Record<SpaceStatus, string> = { reportado: 'reportado', com_proposta: 'proposta', em_obra: 'em obra', adotado: 'adotado' }

const tag: Record<SpaceStatus, string> = {
  reportado: 'bg-st-reportado text-ink-1',
  com_proposta: 'bg-st-proposta text-ink-1',
  em_obra: 'bg-st-obra text-white',
  adotado: 'bg-st-adotado text-ink-1',
}

// Etiqueta da etapa. A cor nunca vai sozinha: o nome da etapa está sempre escrito.
// `on` diz a superfície onde ela fica: sobre branco, a de "reportado" (branca) passa para o tom do papel.
export function StatusTag({ status, on = 'paper', className }: { status: SpaceStatus; on?: 'paper' | 'white'; className?: string }) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap', on === 'white' && status === 'reportado' ? 'bg-paper text-ink-1' : tag[status], className)}>
      {statusLabel[status]}
    </span>
  )
}

// Quatro tracinhos: quantas etapas o espaço já andou
export function StatusMeter({ status, className }: { status: SpaceStatus; className?: string }) {
  const step = statusStep[status]
  return (
    <span role="img" aria-label={`Etapa ${step} de 4: ${statusLabel[status]}`} className={cn('inline-flex shrink-0 gap-[3px]', className)}>
      {statuses.map((s, i) => (
        <span key={s} className={cn('h-[5px] w-3 rounded-full', i < step ? 'bg-ink-1' : 'bg-ink-1/15')} />
      ))}
    </span>
  )
}

// Jornada completa, com o nome de cada etapa (página do espaço)
export function StatusSteps({ status, className }: { status: SpaceStatus; className?: string }) {
  const step = statusStep[status]
  return (
    <ol aria-label={`Etapa atual: ${statusLabel[status]}`} className={cn('grid grid-cols-4 gap-1.5', className)}>
      {statuses.map((s, i) => {
        const reached = i < step, current = i === step - 1
        return (
          <li key={s} aria-current={current ? 'step' : undefined} className="flex flex-col gap-1.5">
            <span className={cn('h-1.5 rounded-full', !reached ? 'bg-ink-1/12' : current && s === 'adotado' ? 'bg-accent' : 'bg-ink-1')} />
            <span className={cn('text-[12px] leading-tight', current ? 'font-semibold' : reached ? 'text-ink-2' : 'text-ink-3')}>
              <span className="tabular-nums">{i + 1}</span> {statusShort[s]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
