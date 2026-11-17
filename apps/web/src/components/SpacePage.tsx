import { useEffect, useState, type FormEvent } from 'react'
import {
  addReport, fetchSpace, photoUrl, updateStatus, spaceTypeLabel, statusLabel,
  type Report, type SpaceDetail, type SpaceStatus,
} from '../api'
import { useAuth } from '../auth'
import { Button, ErrorText, Field, Select, Sketch, Spinner, StatusSteps, Textarea, spaceSketch, statuses, useToast } from './ui'
import { PhotoPicker } from './PhotoPicker'

// Datas como em ficha técnica: 03—10—2026
const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '—')

type Props = {
  id: string
  number: number | undefined
  onChange: (s: SpaceDetail) => void
  onBack: () => void
  onLogin: () => void
  /** no celular, mostra o espaço no mapa */
  onShowMap: () => void
}

function Photos({ report }: { report: Report }) {
  if (report.photos.length === 0) return null
  return (
    <div className="grid grid-cols-3 gap-2">
      {report.photos.map((p, j) => (
        <a key={p} href={photoUrl(p)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-field">
          <img src={photoUrl(p)} alt={`Foto ${j + 1} de ${report.author.name}`} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105" />
        </a>
      ))}
    </div>
  )
}

// Página do espaço: título, jornada, ficha, o primeiro relato com capitular, os reforços e o formulário
export function SpacePage({ id, number, onChange, onBack, onLogin, onShowMap }: Props) {
  const { user, token } = useAuth()
  const toast = useToast()
  const [space, setSpace] = useState<SpaceDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    setSpace(null)
    setError(null)
    fetchSpace(id).then(setSpace).catch((e: Error) => setError(e.message))
  }, [id])

  async function run(action: () => Promise<SpaceDetail>, done: string) {
    setBusy(true)
    setError(null)
    try {
      const s = await action()
      setSpace(s)
      onChange(s)
      toast(done)
      return true
    } catch (err) {
      setError((err as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function onReinforce(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const description = String(new FormData(form).get('description'))
    if (await run(() => addReport(token!, id, description, photos), 'Reforço enviado')) {
      form.reset()
      setPhotos([])
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      toast('Link copiado', 'info')
    } catch {
      toast('Não deu para copiar o link', 'error')
    }
  }

  const canManage = user?.role === 'gestor' || user?.role === 'admin'
  const alreadyReported = !!user && !!space?.reports.some((r) => r.author.id === user.id)
  const [first, ...others] = space?.reports ?? []
  const hasPhotos = !!first && first.photos.length > 0

  return (
    <article className="flex flex-col gap-7">
      <div className="-ml-3 flex items-center justify-between">
        <Button variant="ghost" size="sm" icon="arrowLeft" onClick={onBack}>Espaços</Button>
        <div className="flex gap-4">
          <Button variant="link" className="md:hidden" onClick={onShowMap}>ver no mapa</Button>
          <Button variant="link" onClick={copyLink}>copiar link</Button>
        </div>
      </div>

      {!space && !error && <p className="text-[15px] text-ink-2"><Spinner className="mr-2" />Carregando o espaço</p>}
      {error && <ErrorText>{error}</ErrorText>}

      {space && (
        <>
          <header className="flex flex-col gap-3">
            <p className="eyebrow">
              <span className="tabular-nums">{String(number ?? 0).padStart(2, '0')}</span> — {spaceTypeLabel[space.type]} · {space.isPublic ? 'público' : 'privado'}
            </p>
            <h1 className="text-[38px] md:text-[46px]">{space.name}</h1>
            <StatusSteps status={space.status} className="mt-2" />
          </header>

          {/* Sem foto, o lugar vazio ganha o desenho do tipo de espaço */}
          {hasPhotos ? <Photos report={first} /> : (
            <div className="flex h-56 items-end justify-center rounded-card bg-white px-6 pt-6 pb-4">
              <Sketch name={spaceSketch[space.type]} className="max-h-full max-w-full" />
            </div>
          )}

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 xl:flex xl:justify-between">
            {[
              ['Situação', statusLabel[space.status]],
              ['Desde', date(space.createdAt)],
              ['Reportes', String(space.reports.length).padStart(2, '0')],
              ['Local', `${space.lat.toFixed(4)}, ${space.lng.toFixed(4)}`],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5">
                <dt className="eyebrow">{k}</dt>
                <dd className="text-[15px] font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          {canManage && (
            <Field label="Mudar a etapa" hint="Só gestores veem este campo.">
              <Select
                value={space.status}
                disabled={busy}
                onChange={(e) => {
                  const next = e.target.value as SpaceStatus
                  run(() => updateStatus(token!, id, next), `Etapa: ${statusLabel[next].toLowerCase()}`)
                }}
              >
                {statuses.map((st) => <option key={st} value={st}>{statusLabel[st]}</option>)}
              </Select>
            </Field>
          )}

          {first && (
            <section className="flex flex-col gap-3">
              <h2 className="eyebrow">O que está acontecendo</h2>
              <p className="dropcap dropcap-accent text-[18px] leading-[1.45] whitespace-pre-line">{first.description}</p>
              <p className="text-[13px] text-ink-3">{first.author.name} · {date(first.createdAt)}</p>
            </section>
          )}

          {others.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="eyebrow">Quem também passou por aqui ({others.length})</h2>
              <ol className="flex flex-col gap-5">
                {others.map((r, i) => (
                  <li key={r.id} className="grid grid-cols-[2rem_1fr] gap-x-3">
                    <span className="pt-0.5 text-[13px] text-ink-3 tabular-nums">({i + 2})</span>
                    <div className="flex flex-col gap-2">
                      <p className="whitespace-pre-line">{r.description}</p>
                      <Photos report={r} />
                      <p className="text-[13px] text-ink-3">{r.author.name} · {date(r.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {user && !alreadyReported && (
            <form onSubmit={onReinforce} className="flex flex-col gap-4 rounded-card bg-paper-2 p-5">
              <Field label="Também passa por aqui?" hint="Seu relato reforça o reporte e ajuda a prefeitura a priorizar.">
                <Textarea name="description" required minLength={10} maxLength={2000} rows={3} placeholder="Conte o que você viu" />
              </Field>
              <PhotoPicker value={photos} onChange={setPhotos} onBusy={setUploading} />
              <Button type="submit" className="self-start" icon="plus" loading={busy} disabled={uploading}>Reforçar reporte</Button>
            </form>
          )}
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-paper-2 p-5">
              <p className="max-w-[30ch] text-[15px] text-ink-2">Também passa por aqui? Entre para reforçar este reporte.</p>
              <Button variant="secondary" onClick={onLogin}>Entrar</Button>
            </div>
          )}
        </>
      )}
    </article>
  )
}
