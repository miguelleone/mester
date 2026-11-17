import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { statusLabel, type Space, type SpaceStatus } from '../api'
import { Segmented, cn } from './ui'
import { PixelTileLayer } from './map/pixelTiles'

const RECIFE: [number, number] = [-8.0631, -34.8711]
const TILES = import.meta.env.VITE_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
// Nomes de ruas e bairros por cima dos pixels (tiles transparentes, só texto)
const LABELS = 'https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png'
const CARTO = '&copy; <a href="https://carto.com/attributions">CARTO</a>'

type Mode = 'pixels' | 'ruas'
const MODE_KEY = 'mester:mapa'
const readMode = (): Mode => {
  try { return localStorage.getItem(MODE_KEY) === 'ruas' ? 'ruas' : 'pixels' } catch { return 'pixels' }
}

// Pinos: círculo numerado no tom da etapa; o selecionado cresce e ganha um anel
const icons = new Map<string, L.DivIcon>()
function pinIcon(label: string, status: SpaceStatus | null, selected = false) {
  const key = `${label}|${status}|${selected}`
  let icon = icons.get(key)
  if (!icon) {
    icon = L.divIcon({
      className: 'map-pin-anchor',
      html: `<span class="map-pin ${status ? `s-${status}` : 'is-draft'}${selected ? ' is-selected' : ''}">${label}</span>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    })
    icons.set(key, icon)
  }
  return icon
}

function PixelTiles() {
  const map = useMap()
  useEffect(() => {
    const layer = new PixelTileLayer({ url: TILES, attribution: OSM, maxZoom: 19, updateWhenZooming: false, keepBuffer: 3 }).addTo(map)
    return () => { layer.remove() }
  }, [map])
  return null
}

function ClickToPick({ onPick }: { onPick: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

// O painel muda o tamanho do mapa; o Leaflet só percebe mudanças da janela
function FitContainer() {
  const map = useMap()
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(map.getContainer())
    return () => ro.disconnect()
  }, [map])
  return null
}

// Espaço escolhido na lista: traz o pino para a área visível
function FollowSelected({ space }: { space: Space | undefined }) {
  const map = useMap()
  useEffect(() => {
    if (!space) return
    const p = L.latLng(space.lat, space.lng)
    if (!map.getBounds().pad(-0.15).contains(p)) map.panTo(p)
  }, [map, space])
  return null
}

type Props = {
  spaces: Space[]
  /** número de cada espaço (o mesmo da lista) */
  numbers: Map<string, number>
  selectedId: string | null
  picking: boolean
  draft: { lat: number; lng: number } | null
  onPick: (p: { lat: number; lng: number }) => void
  onSelect: (id: string) => void
}

export function SpacesMap({ spaces, numbers, selectedId, picking, draft, onPick, onSelect }: Props) {
  const [mode, setMode] = useState<Mode>(readMode)
  function changeMode(m: Mode) {
    setMode(m)
    try { localStorage.setItem(MODE_KEY, m) } catch { /* sem armazenamento: só não lembra a escolha */ }
  }

  return (
    // A classe do modo fica no wrapper: o MapContainer não atualiza className depois de montado
    <div className={cn('relative h-full w-full', mode === 'ruas' && 'map-plain')}>
      <MapContainer center={RECIFE} zoom={14} minZoom={11} maxZoom={19} className="h-full w-full">
        {mode === 'pixels' ? (
          <>
            <PixelTiles />
            <TileLayer url={LABELS} attribution={CARTO} subdomains="abcd" maxZoom={19} className="map-labels" />
          </>
        ) : (
          <TileLayer url={TILES} attribution={OSM} maxZoom={19} />
        )}
        <FitContainer />
        <FollowSelected space={spaces.find((s) => s.id === selectedId)} />
        {picking && <ClickToPick onPick={onPick} />}
        {spaces.map((s) => {
          const selected = s.id === selectedId
          return (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={pinIcon(String(numbers.get(s.id) ?? 0).padStart(2, '0'), s.status, selected)}
              zIndexOffset={selected ? 1000 : 0}
              eventHandlers={{ click: () => { if (!picking) onSelect(s.id) } }}
            >
              <Tooltip direction="top" offset={[0, -12]}>{s.name} · {statusLabel[s.status]}</Tooltip>
            </Marker>
          )
        })}
        {draft && <Marker position={[draft.lat, draft.lng]} icon={pinIcon('+', null)} zIndexOffset={2000} interactive={false} />}
      </MapContainer>

      {/* Troca entre o mapa em pixels e o mapa comum (para achar a rua com calma) */}
      <Segmented
        label="Estilo do mapa"
        size="sm"
        value={mode}
        onChange={changeMode}
        options={[{ value: 'pixels', label: 'pixels' }, { value: 'ruas', label: 'ruas' }]}
        className="absolute top-3 right-3 z-[1000]"
      />
    </div>
  )
}
