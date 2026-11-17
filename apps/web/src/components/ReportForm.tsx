import { useState, type FormEvent } from 'react'
import { createSpace, spaceTypeLabel, type SpaceDetail, type SpaceType } from '../api'
import { useAuth } from '../auth'
import { Button, Checkbox, ErrorText, Field, Icon, Input, Select, Textarea, cn } from './ui'
import { PhotoPicker } from './PhotoPicker'

type Props = {
  draft: { lat: number; lng: number } | null
  onCreated: (s: SpaceDetail) => void
  onCancel: () => void
  /** no celular, volta para o mapa para marcar ou ajustar o ponto */
  onShowMap: () => void
}

export function ReportForm({ draft, onCreated, onCancel, onShowMap }: Props) {
  const { token } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft || !token) return
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)
    try {
      const space = await createSpace(token, {
        name: String(f.get('name')),
        type: f.get('type') as SpaceType,
        isPublic: f.get('isPublic') === 'on',
        description: String(f.get('description')),
        photos,
        ...draft,
      })
      onCreated(space)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">Novo reporte</p>
        <h1 className="text-[38px] md:text-[46px]">Reportar um espaço</h1>
      </header>

      {/* Passo 1: o ponto no mapa */}
      <div aria-live="polite" className={cn('flex items-center gap-3 rounded-card p-4', draft ? 'bg-white' : 'bg-paper-2')}>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', draft ? 'bg-accent' : 'bg-white')}>
          <Icon name={draft ? 'check' : 'pin'} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{draft ? 'Ponto marcado' : 'Marque o ponto no mapa'}</p>
          <p className="text-[13px] text-ink-3 tabular-nums">
            {draft ? <>{draft.lat.toFixed(5)}, {draft.lng.toFixed(5)}<span className="max-md:hidden"> · toque no mapa para ajustar</span></> : 'Toque no lugar onde fica o espaço.'}
          </p>
        </div>
        <Button variant="secondary" size="sm" className="md:hidden" onClick={onShowMap}>{draft ? 'Ajustar' : 'Abrir mapa'}</Button>
      </div>

      <Field label="Nome do espaço">
        <Input name="name" required minLength={3} maxLength={120} placeholder="Ex.: Praça da Rua do Sol" />
      </Field>
      <Field label="Tipo">
        <Select name="type" defaultValue="praca">
          {Object.entries(spaceTypeLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </Field>
      <Field label="O que está acontecendo?">
        <Textarea name="description" required minLength={10} maxLength={2000} placeholder="Lixo, mato alto, pichação, bancos quebrados..." />
      </Field>
      <Field label="Fotos" optional>
        <PhotoPicker value={photos} onChange={setPhotos} onBusy={setUploading} />
      </Field>
      <Checkbox name="isPublic" defaultChecked label="É um espaço público" description="Praça, calçada, canteiro, terreno da prefeitura..." />

      {error && <ErrorText>{error}</ErrorText>}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="accent" size="lg" iconRight="arrowRight" loading={busy} disabled={uploading || !draft}>
          {busy ? 'Enviando' : 'Enviar reporte'}
        </Button>
        <Button variant="ghost" size="lg" onClick={onCancel}>Cancelar</Button>
      </div>
      {!draft && <p className="-mt-3 text-[13px] text-ink-3">Para enviar, falta marcar o ponto no mapa.</p>}
    </form>
  )
}
