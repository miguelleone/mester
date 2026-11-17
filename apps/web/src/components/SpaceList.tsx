import { useState } from 'react'
import { spaceTypeLabel, type Space, type SpaceStatus } from '../api'
import { Button, ErrorText, Sketch, Spinner, StatusMeter, StatusTag, cn, spaceSketch, statusShort, statuses } from './ui'

type Layout = 'grade' | 'lista'
const LAYOUT_KEY = 'mester:indice'
const readLayout = (): Layout => {
  try { return localStorage.getItem(LAYOUT_KEY) === 'lista' ? 'lista' : 'grade' } catch { return 'grade' }
}

type Props = {
  spaces: Space[]
  numbers: Map<string, number>
  loading: boolean
  error: string | null
  onSelect: (id: string) => void
  onReport: () => void
}

const nn = (n: number | undefined) => String(n ?? 0).padStart(2, '0')

// Índice dos espaços: filtro por etapa e duas leituras, em grade (com desenho) ou em lista
export function SpaceList({ spaces, numbers, loading, error, onSelect, onReport }: Props) {
  const [filter, setFilter] = useState<SpaceStatus | null>(null)
  const [layout, setLayout] = useState<Layout>(readLayout)
  function changeLayout(l: Layout) {
    setLayout(l)
    try { localStorage.setItem(LAYOUT_KEY, l) } catch { /* sem armazenamento: só não lembra a escolha */ }
  }

  const shown = filter ? spaces.filter((s) => s.status === filter) : spaces
  const chip = (active: boolean) => cn('inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[14px] whitespace-nowrap transition-colors', active ? 'bg-ink-1 font-medium text-white' : 'text-ink-2 hover:bg-paper-2')

  if (loading) return <p className="py-6 text-[15px] text-ink-2"><Spinner className="mr-2" />Buscando os espaços no mapa</p>
  if (error) return <ErrorText className="py-6">Não foi possível carregar os espaços: {error}</ErrorText>

  if (spaces.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-card bg-white p-6">
        <Sketch name="arvore" className="h-40 self-center" />
        <h2 className="text-[26px]">Nenhum espaço reportado ainda</h2>
        <p className="max-w-[38ch] text-ink-2">Viu uma praça largada ou um canteiro sem cuidado? Marque no mapa e conte o que está acontecendo.</p>
        <Button variant="accent" icon="plus" onClick={onReport}>Reportar o primeiro</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="eyebrow">Índice</h2>
        <div role="group" aria-label="Formato do índice" className="flex gap-3">
          {(['grade', 'lista'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={layout === l} onClick={() => changeLayout(l)} className={cn('rounded-sm text-[13px] tracking-[0.04em] uppercase', layout === l ? 'font-semibold text-ink-1' : 'text-ink-3 hover:text-ink-1')}>
              <span aria-hidden>[ </span>{l}<span aria-hidden> ]</span>
            </button>
          ))}
        </div>
      </div>
      {/* no celular os filtros rolam de lado em vez de quebrar a linha */}
      <div role="group" aria-label="Filtrar por etapa" className="-mx-4 -my-1 flex overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className={chip(!filter)}>
          todos <span className={cn('text-[12px] tabular-nums', !filter ? 'text-white/70' : 'text-ink-3')}>{spaces.length}</span>
        </button>
        {statuses.map((st) => {
          const n = spaces.filter((s) => s.status === st).length
          return (
            <button key={st} type="button" aria-pressed={filter === st} onClick={() => setFilter(filter === st ? null : st)} className={chip(filter === st)}>
              {statusShort[st]} <span className={cn('text-[12px] tabular-nums', filter === st ? 'text-white/70' : 'text-ink-3')}>{n}</span>
            </button>
          )
        })}
      </div>

      {shown.length === 0 && <p className="py-6 text-ink-2">Nenhum espaço nesta etapa por enquanto.</p>}

      {layout === 'grade' ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6">
          {shown.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onSelect(s.id)} className="group flex w-full flex-col gap-2.5 rounded-card text-left">
                <span className="relative flex aspect-[4/3] w-full items-end justify-center overflow-hidden rounded-card bg-white px-4 pt-9 pb-3">
                  <Sketch name={spaceSketch[s.type]} className="max-h-full max-w-full transition-transform duration-300 group-hover:scale-[1.04]" />
                  <span className="absolute top-3 left-3.5 text-[12px] font-medium tabular-nums">{nn(numbers.get(s.id))}</span>
                  <StatusTag status={s.status} on="white" className="absolute top-2.5 right-2.5" />
                </span>
                <span className="flex flex-col px-1">
                  <span className="text-[16px] leading-tight font-medium">{s.name}</span>
                  <span className="text-[13px] text-ink-3">{spaceTypeLabel[s.type]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="-mx-3 flex flex-col">
          {shown.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onSelect(s.id)} className="grid w-full grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-field px-3 py-3 text-left transition-colors hover:bg-white">
                <span className="text-[13px] text-ink-3 tabular-nums">{nn(numbers.get(s.id))}</span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[18px] leading-tight font-medium tracking-[-0.02em]">{s.name}</span>
                  <span className="text-[13px] text-ink-3">{spaceTypeLabel[s.type]} · {statusShort[s.status]}</span>
                </span>
                <StatusMeter status={s.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
