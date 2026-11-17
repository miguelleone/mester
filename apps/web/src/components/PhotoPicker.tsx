import { useState, type ChangeEvent } from 'react'
import { photoUrl, uploadPhoto } from '../api'
import { useAuth } from '../auth'
import { ErrorText, Icon, Spinner } from './ui'

const MAX = 5

type Props = { value: string[]; onChange: (photos: string[]) => void; onBusy?: (busy: boolean) => void }

// Envia cada foto assim que escolhida e guarda os caminhos para o reporte
export function PhotoPicker({ value, onChange, onBusy }: Props) {
  const { token } = useAuth()
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState<string | null>(null)

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX - value.length)
    e.target.value = ''
    if (!files.length || !token) return
    setError(null)
    setUploading(files.length)
    onBusy?.(true)
    const urls: string[] = []
    for (const f of files) {
      try {
        urls.push(await uploadPhoto(token, f))
      } catch (err) {
        setError(`${f.name}: ${(err as Error).message}`)
      }
      setUploading((n) => n - 1)
    }
    onBusy?.(false)
    onChange([...value, ...urls])
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={url} className="relative">
            <img src={photoUrl(url)} alt={`Foto ${i + 1}`} className="size-[72px] rounded-field object-cover" />
            <button
              type="button"
              aria-label={`Remover foto ${i + 1}`}
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-ink-1 text-white hover:bg-[#2c2c2c]"
            >
              <Icon name="close" size={12} />
            </button>
          </div>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={i} className="flex size-[72px] items-center justify-center rounded-field bg-white text-ink-2">
            <Spinner />
          </div>
        ))}
        {value.length + uploading < MAX && (
          <label className="flex size-[72px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-field bg-white text-ink-2 transition-colors hover:text-ink-1 has-focus-visible:outline-2 has-focus-visible:outline-ink-1">
            <Icon name="camera" size={22} />
            <span className="text-[11px] font-medium">Foto</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} className="sr-only" />
          </label>
        )}
      </div>
      <p className="text-[13px] text-ink-3">Até {MAX} fotos, JPG, PNG ou WebP, 5 MB cada.</p>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  )
}
