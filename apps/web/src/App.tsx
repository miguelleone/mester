import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchSpaces, spaceTypeLabel, type Space, type SpaceDetail } from './api'
import { SpacesMap } from './components/SpacesMap'
import { AuthPanel } from './components/AuthPanel'
import { ReportForm } from './components/ReportForm'
import { SpaceList } from './components/SpaceList'
import { SpacePage } from './components/SpacePage'
import { Button, Icon, IconButton, Logo, Segmented, Sketch, StatusTag, cn, useToast } from './components/ui'
import { useAuth } from './auth'

type Point = { lat: number; lng: number }
// No celular aparece uma coisa de cada vez: o texto (índice, página do espaço, formulário) ou o mapa
type View = 'texto' | 'mapa'

// Rota simples por hash: #/espacos/<id> abre a página do espaço (link compartilhável)
const readSelected = () => location.hash.match(/^#\/espacos\/([\w-]+)$/)?.[1] ?? null
const nn = (n: number | undefined) => String(n ?? 0).padStart(2, '0')

const steps = [
  ['Reporte', 'Quem passa marca o ponto no mapa e conta o que viu.'],
  ['Proposta', 'Moradores, adotantes e prestadores propõem o cuidado.'],
  ['Obra', 'A prefeitura acompanha enquanto o trabalho acontece.'],
  ['Adoção', 'O espaço ganha quem cuide dele dali em diante.'],
]

export default function App() {
  const { user } = useAuth()
  const toast = useToast()
  const [spaces, setSpaces] = useState<Space[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(readSelected)
  const [reporting, setReporting] = useState(false)
  const [draft, setDraft] = useState<Point | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [view, setView] = useState<View>('texto')
  const wantsReport = useRef(false)
  const column = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchSpaces()
      .then(setSpaces)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
    const onHash = () => setSelectedId(readSelected())
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  // Quem clicou em reportar sem conta continua de onde parou depois de entrar; sair no meio cancela o reporte
  useEffect(() => {
    if (!user) stopReporting()
    else if (wantsReport.current) startReporting()
    wantsReport.current = false
  }, [user])
  useEffect(() => { if (!authOpen && !user) wantsReport.current = false }, [authOpen, user])

  // Cada página começa do topo
  useEffect(() => { column.current?.scrollTo(0, 0) }, [selectedId, reporting])

  // O número de cada espaço é o mesmo no mapa, no índice e na página
  const numbers = useMemo(() => new Map(spaces.map((s, i) => [s.id, i + 1])), [spaces])
  const selected = spaces.find((s) => s.id === selectedId)

  function select(id: string | null) {
    if (id) location.hash = `/espacos/${id}`
    else history.replaceState(null, '', location.pathname + location.search)
    setSelectedId(id)
  }

  function startReporting() {
    if (!user) {
      wantsReport.current = true
      return setAuthOpen(true)
    }
    select(null)
    setReporting(true)
    setView('mapa')
  }

  function stopReporting() {
    setReporting(false)
    setDraft(null)
  }

  function goHome() {
    stopReporting()
    select(null)
    setView('texto')
  }

  // Mantém mapa e índice em sincronia com o que voltou da API (novo espaço ou etapa alterada), sem mudar a numeração
  function upsert(s: SpaceDetail) {
    const { id, name, type, status, lat, lng } = s
    const next = { id, name, type, status, lat, lng }
    setSpaces((prev) => (prev.some((p) => p.id === id) ? prev.map((p) => (p.id === id ? next : p)) : [...prev, next]))
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center gap-4 px-4 md:px-6">
        <a href="#" onClick={(e) => { e.preventDefault(); goHome() }} aria-label="Mester, voltar ao início" className="rounded-sm">
          <Logo className="text-[22px]" />
        </a>
        <p className="eyebrow hidden lg:block">Cuidado urbano <span aria-hidden>—</span> Recife</p>
        <div className="ml-auto flex items-center gap-2">
          {!reporting && <Button size="sm" variant="accent" icon="plus" className="max-md:hidden" onClick={startReporting}>Reportar espaço</Button>}
          <AuthPanel open={authOpen} onOpenChange={setAuthOpen} />
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1">
        {/* Coluna de leitura: índice, página do espaço ou formulário de reporte */}
        <div
          ref={column}
          className={cn(
            'overflow-y-auto px-4 pt-4 pb-28 max-md:absolute max-md:inset-0 max-md:z-10 max-md:bg-paper md:w-[440px] md:shrink-0 md:px-6 md:pb-10 lg:w-[520px] xl:w-[600px] xl:px-8',
            view === 'mapa' && 'max-md:hidden',
          )}
        >
          {reporting ? (
            <ReportForm
              draft={draft}
              onCancel={goHome}
              onShowMap={() => setView('mapa')}
              onCreated={(s) => { upsert(s); stopReporting(); select(s.id); setView('texto'); toast('Reporte enviado, obrigado') }}
            />
          ) : selectedId ? (
            <SpacePage
              key={selectedId}
              id={selectedId}
              number={numbers.get(selectedId)}
              onChange={upsert}
              onBack={() => select(null)}
              onLogin={() => setAuthOpen(true)}
              onShowMap={() => setView('mapa')}
            />
          ) : (
            <div className="flex flex-col gap-10">
              <div className="flex flex-col gap-5">
                <p className="eyebrow">
                  Recife <span aria-hidden>—</span> {loading ? 'abrindo o mapa' : `${nn(spaces.length)} ${spaces.length === 1 ? 'espaço' : 'espaços'} no mapa`}
                </p>
                <h1 className="text-[44px] lg:text-[54px] xl:text-[64px]">Espaços da cidade à espera de cuidado.</h1>
                <p className="dropcap max-w-[44ch] text-[17px] leading-[1.5] text-ink-2">
                  Mester é o mapa das praças, canteiros, muros e fachadas que pedem atenção. Quem passa reporta, quem pode adota, e a cidade acompanha cada etapa até o espaço voltar a ser de todos.
                </p>
              </div>

              <SpaceList spaces={spaces} numbers={numbers} loading={loading} error={error} onSelect={select} onReport={startReporting} />

              <footer className="flex flex-col gap-6 pt-4">
                <h2 className="eyebrow">Como um espaço volta à vida</h2>
                <ol className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {steps.map(([title, text], i) => (
                    <li key={title} className="grid grid-cols-[2rem_1fr] text-[15px]">
                      <span className="text-ink-3 tabular-nums">({i + 1})</span>
                      <p className="text-ink-2"><span className="font-medium text-ink-1">{title}.</span> {text}</p>
                    </li>
                  ))}
                </ol>
                {/* fim da página: uma rua a lápis no lugar de um rodapé vazio */}
                <Sketch name="horizonte" className="mt-2 w-full opacity-80" />
                <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-3">
                  Mester, feito no Recife.
                  <a href="#/design" className="rounded-sm font-medium text-ink-1 underline decoration-transparent underline-offset-4 hover:decoration-ink-1">
                    <span aria-hidden className="text-ink-3">[ </span>design system<span aria-hidden className="text-ink-3"> ]</span>
                  </a>
                </p>
              </footer>
            </div>
          )}
        </div>

        {/* Mapa: à direita no desktop; no celular ocupa a tela quando escolhido na barra de baixo */}
        <div
          className={cn(
            'relative isolate overflow-hidden rounded-sheet bg-paper-2 max-md:absolute max-md:inset-x-2 max-md:top-0 max-md:bottom-(--dock) md:mr-3 md:mb-3 md:flex-1',
            reporting && 'picking',
            view === 'texto' && 'max-md:invisible',
          )}
        >
          <SpacesMap spaces={spaces} numbers={numbers} selectedId={selectedId} picking={reporting} draft={draft} onPick={setDraft} onSelect={select} />

          {/* Marcando o ponto: a dica fica no topo do mapa no desktop; no celular vai para baixo, com o botão de seguir */}
          {reporting && (
            <div className="pointer-events-none absolute inset-x-0 z-[1000] flex flex-col items-center gap-2 px-3 max-md:bottom-4 md:top-3">
              <p aria-live="polite" className="flex h-9 items-center gap-2 rounded-full bg-ink-1 pr-4 pl-3 text-[13px] font-medium text-white shadow-float">
                <Icon name={draft ? 'check' : 'pin'} size={16} className={draft ? 'text-accent' : undefined} />
                {draft ? 'Ponto marcado. Toque de novo para ajustar.' : 'Toque no mapa para marcar o ponto.'}
              </p>
              {draft && <Button variant="accent" size="lg" iconRight="arrowRight" className="pointer-events-auto animate-rise shadow-float md:hidden" onClick={() => setView('texto')}>Continuar</Button>}
            </div>
          )}

          {/* Celular: tocar num pino mostra um resumo; o resumo abre a página */}
          {!reporting && selected && (
            <div className="absolute inset-x-3 bottom-3 z-[1000] animate-rise md:hidden">
              <button type="button" onClick={() => setView('texto')} className="flex w-full items-center gap-3 rounded-card bg-white p-3 pl-4 text-left shadow-float">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="eyebrow"><span className="tabular-nums">{nn(numbers.get(selected.id))}</span> — {spaceTypeLabel[selected.type]}</span>
                  <span className="truncate text-[19px] leading-tight font-medium tracking-[-0.02em]">{selected.name}</span>
                  <StatusTag status={selected.status} on="white" className="mt-1 self-start" />
                </span>
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-1 text-white"><Icon name="arrowRight" /></span>
                <span className="sr-only">Abrir a página do espaço</span>
              </button>
              <IconButton label="Fechar resumo" icon="close" size="sm" className="absolute -top-3 -right-1 shadow-float" onClick={() => select(null)} />
            </div>
          )}
        </div>

        {/* Celular: barra flutuante que troca entre o texto e o mapa */}
        <nav aria-label="Navegação" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex h-(--dock) items-start justify-center gap-2 bg-linear-to-t from-paper from-55% to-paper/0 pt-3 md:hidden">
          <Segmented
            label={reporting ? 'Passo do reporte' : 'O que ver'}
            size="lg"
            value={view}
            onChange={setView}
            options={reporting ? [{ value: 'mapa', label: 'Ponto' }, { value: 'texto', label: 'Detalhes' }] : [{ value: 'texto', label: 'Espaços' }, { value: 'mapa', label: 'Mapa' }]}
            className="pointer-events-auto shadow-float"
          />
          {reporting
            ? <IconButton label="Cancelar reporte" icon="close" variant="secondary" size="lg" className="pointer-events-auto shadow-float" onClick={goHome} />
            : <IconButton label="Reportar espaço" icon="plus" variant="accent" size="lg" className="pointer-events-auto shadow-float" onClick={startReporting} />}
        </nav>
      </main>
    </div>
  )
}
