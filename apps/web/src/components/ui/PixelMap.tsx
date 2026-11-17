import { useEffect, useRef, useState } from 'react'
import type { SpaceStatus } from '../../api'
import { BEACH, BUILDING, GREEN, LAND, MAJOR, ROAD, WATER, ZONE, paint } from '../map/pixelStyle'
import { cn } from './cn'

/*
 * Mapa ilustrativo em pixels densos, inspirado no centro do Recife: rios, mar, praia, avenidas,
 * ruas, quadras e praças. Usa o mesmo estilo do mapa real (map/pixelStyle.ts), mas desenha uma
 * cidade inventada; serve para o showcase e para ilustrações.
 */
type Pin = { x: number; y: number; n: number; status: SpaceStatus; selected?: boolean }
type P = [number, number]

const rivers: { pts: P[]; w: number }[] = [
  { pts: [[0, 0.66], [0.12, 0.6], [0.26, 0.69], [0.4, 0.64], [0.5, 0.55], [0.6, 0.47], [0.7, 0.5], [0.8, 0.58], [0.93, 0.62]], w: 0.03 },
  { pts: [[0.55, 0], [0.6, 0.14], [0.66, 0.29], [0.7, 0.42], [0.71, 0.49]], w: 0.018 },
  { pts: [[0.1, 1], [0.22, 0.86], [0.3, 0.82], [0.42, 0.85], [0.5, 1]], w: 0.012 },
]
const avenues: P[][] = [
  [[0, 0.34], [0.3, 0.36], [0.66, 0.39], [0.88, 0.37]],
  [[0.36, 0], [0.38, 0.46], [0.34, 1]],
  [[0, 0.15], [0.5, 0.12], [1, 0.09]],
  [[0.46, 1], [0.62, 0.8], [0.88, 0.68]],
]
const streets: P[][] = [
  [[0.1, 0.95], [0.2, 0.75], [0.12, 0.45], [0.18, 0]],
  [[0.6, 0.3], [0.78, 0.22], [0.86, 0.04]],
  [[0.5, 0.12], [0.52, 0.36]],
  [[0.24, 0.36], [0.27, 0.58]],
  [[0.66, 0.39], [0.76, 0.5]],
  [[0.62, 0.8], [0.66, 0.6], [0.78, 0.56]],
  [[0, 0.5], [0.2, 0.52], [0.38, 0.5]],
  [[0.78, 0.22], [0.88, 0.3], [0.88, 0.37]],
  [[0.38, 0.82], [0.6, 0.9], [0.86, 0.86]],
]
const parks: [number, number, number][] = [[0.46, 0.42, 0.04], [0.64, 0.24, 0.026], [0.2, 0.24, 0.05], [0.56, 0.86, 0.035], [0.82, 0.78, 0.025]]
const labels: { x: number; y: number; t: string; major?: boolean }[] = [
  { x: 0.46, y: 0.27, t: 'Boa Vista', major: true },
  { x: 0.66, y: 0.16, t: 'Santo Amaro' },
  { x: 0.23, y: 0.31, t: 'Derby' },
  { x: 0.14, y: 0.07, t: 'Graças' },
  { x: 0.79, y: 0.45, t: 'Recife Antigo', major: true },
  { x: 0.72, y: 0.74, t: 'São José' },
  { x: 0.2, y: 0.78, t: 'Ilha do Leite' },
]

function dist(px: number, py: number, pts: P[], aspect: number) {
  let best = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], ay = pts[i][1] * aspect, bx = pts[i + 1][0], by = pts[i + 1][1] * aspect
    const dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py * aspect - ay) * dy) / (dx * dx + dy * dy)))
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py * aspect - (ay + t * dy)))
  }
  return best
}
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

// Uma classe de terreno por célula
function city(cw: number, ch: number) {
  const cells = new Uint8Array(cw * ch)
  const aspect = ch / cw
  const px = 1 / cw // uma célula, em unidades do mapa
  const cos = Math.cos(0.2), sin = Math.sin(0.2)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const u = (x + 0.5) / cw, v = (y + 0.5) / ch
      const coast = 0.91 + 0.022 * Math.sin(v * 9)
      let k = LAND
      // quadras: grade levemente girada, com prédios dentro
      const gu = (u * cos + v * aspect * sin) / px, gv = (-u * sin + v * aspect * cos) / px
      const bu = ((gu % 22) + 22) % 22, bv = ((gv % 16) + 16) % 16
      const block = hash(Math.floor(gu / 22), Math.floor(gv / 16))
      if (bu < 1 || bv < 1) k = ROAD
      else if (block > 0.22) k = bu > 3 && bu < 20 && bv > 3 && bv < 14 && hash(Math.floor(bu / 5) + block * 50, Math.floor(bv / 4)) > 0.3 ? BUILDING : ZONE
      if (parks.some(([px0, py0, r]) => Math.hypot(u - px0, (v - py0) * aspect) < r)) k = GREEN
      if (streets.some((s) => dist(u, v, s, aspect) < px * 0.6)) k = ROAD
      const water = rivers.some((r) => dist(u, v, r.pts, aspect) < r.w)
      if (water) k = WATER
      if (u > coast - px * 5) k = BEACH
      if (u > coast) k = WATER
      // avenidas passam por cima de tudo (viram pontes sobre a água)
      if (u < coast - px * 5 && avenues.some((a) => dist(u, v, a, aspect) < px * 2.2)) k = MAJOR
      cells[y * cw + x] = k
    }
  }
  return cells
}

export function PixelMap({ pins = [], cell = 2, className, label = 'Mapa ilustrativo do centro do Recife' }: {
  pins?: Pin[]; cell?: number; className?: string; label?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<[number, number]>([0, 0])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const c = canvas.current
    const cw = Math.floor(size[0] / cell), ch = Math.floor(size[1] / cell)
    if (!c || cw < 4 || ch < 4) return
    c.width = cw
    c.height = ch
    c.getContext('2d')!.putImageData(new ImageData(paint(city(cw, ch), cw, ch), cw, ch), 0, 0)
  }, [size, cell])

  return (
    <div ref={wrap} role="img" aria-label={label} className={cn('relative overflow-hidden', className)}>
      <canvas ref={canvas} className="pixelated absolute inset-0 size-full" />
      {labels.filter((l) => l.major || size[0] > 520).map((l) => (
        <span
          key={l.t}
          aria-hidden
          className="absolute -translate-x-1/2 -translate-y-1/2 text-[11px] font-medium tracking-[0.02em] whitespace-nowrap text-ink-1 [text-shadow:0_0_3px_var(--color-paper),0_0_3px_var(--color-paper),0_0_2px_var(--color-paper)]"
          style={{ left: `${l.x * 100}%`, top: `${l.y * 100}%` }}
        >
          {l.t}
        </span>
      ))}
      {pins.map((p) => (
        <span key={p.n} aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, zIndex: p.selected ? 2 : 1 }}>
          <span className={cn('map-pin', `s-${p.status}`, p.selected && 'is-selected')}>{String(p.n).padStart(2, '0')}</span>
        </span>
      ))}
    </div>
  )
}
