import L from 'leaflet'
import { BEACH, BUILDING, CASING, DARK, GREEN, LAND, MAJOR, NCLS, ROAD, WATER, ZONE, paint, toCells } from './pixelStyle'

/*
 * Camada do mapa real em pixels densos. Cada tile do OpenStreetMap é baixado, lido pixel a
 * pixel (a cor diz o que é: água, verde, prédio, rua, avenida...) e redesenhado em células de
 * 2 px com o estilo de pixelStyle.ts. Os nomes que vêm no tile são apagados antes de pintar.
 * Se o servidor de tiles não liberar CORS, o tile aparece como imagem em tons de cinza.
 */

const TILE = 256
const CELL = 2

// Paleta do estilo padrão do OSM (openstreetmap-carto) → classe
const reference: [number, number][] = [
  [0xf2efe9, LAND],
  [0xe0dfdf, ZONE], [0xf2dad9, ZONE], [0xffd6d1, ZONE], [0xebdbe8, ZONE], [0xffffe5, ZONE], [0xeeeeee, ZONE], [0xdddde8, ZONE],
  [0xaad3df, WATER],
  [0xc8facc, GREEN], [0xcdebb0, GREEN], [0xadd19e, GREEN], [0xaae0cb, GREEN], [0xdffce2, GREEN], [0xc8d7ab, GREEN], [0xaedfa3, GREEN], [0xdef6c0, GREEN],
  [0xd9d0c9, BUILDING], [0xc4b6ab, BUILDING],
  [0xffffff, ROAD],
  [0xf7fabf, MAJOR], [0xfcd6a4, MAJOR], [0xf9b29c, MAJOR], [0xe892a2, MAJOR], [0xa06b00, MAJOR], [0xc84e2f, MAJOR], [0xdc2a67, MAJOR], [0x707d05, MAJOR],
  [0xbbbbbb, CASING], [0x999999, CASING], [0xfa8072, CASING],
  [0xfff1ba, BEACH], [0xf5e9c6, BEACH],
]

const cache = new Map<number, number>()
function classify(r: number, g: number, b: number): number {
  const key = (r << 16) | (g << 8) | b
  let k = cache.get(key)
  if (k !== undefined) return k
  if (Math.max(r, g, b) < 100) k = DARK
  else {
    let best = Infinity
    for (const [hex, cls] of reference) {
      const dr = r - (hex >> 16), dg = g - ((hex >> 8) & 255), db = b - (hex & 255)
      const d = dr * dr + dg * dg + db * db
      if (d < best) { best = d; k = cls }
    }
    // Cor fora da paleta (estilo diferente, borda suavizada): decide pelo matiz
    if (best > 40 * 40) k = b > r + 20 && b >= g ? WATER : g > r + 10 && g > b ? GREEN : r + g + b > 690 ? LAND : ZONE
  }
  if (cache.size > 50_000) cache.clear()
  cache.set(key, k!)
  return k!
}

/**
 * Apaga os nomes que vêm desenhados no tile: as letras (pixels escuros) e o halo branco em volta
 * delas viram a classe mais comum da vizinhança que não é texto.
 */
function eraseLabels(px: Uint8Array) {
  const W = TILE
  const mask = new Uint8Array(W * W)
  let any = false
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      if (px[y * W + x] !== DARK) continue
      any = true
      for (let dy = -2; dy <= 2; dy++) {
        const yy = y + dy
        if (yy < 0 || yy >= W) continue
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx
          if (xx >= 0 && xx < W) mask[yy * W + xx] = 1
        }
      }
    }
  }
  if (!any) return
  // Imagem integral por classe, contando só o que está fora da máscara
  const S = W + 1
  const sums: Uint32Array[] = []
  for (let k = 0; k < NCLS - 1; k++) {
    const s = new Uint32Array(S * S)
    for (let y = 0; y < W; y++) {
      let row = 0
      for (let x = 0; x < W; x++) {
        if (!mask[y * W + x] && px[y * W + x] === k) row++
        s[(y + 1) * S + x + 1] = s[y * S + x + 1] + row
      }
    }
    sums.push(s)
  }
  const R = 6
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue
      const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(W, y + R + 1)
      let best = 0, k = LAND
      for (let c = 0; c < NCLS - 1; c++) {
        const s = sums[c]
        const n = s[y1 * S + x1] - s[y0 * S + x1] - s[y1 * S + x0] + s[y0 * S + x0]
        if (n > best) { best = n; k = c }
      }
      px[y * W + x] = k
    }
  }
}

function drawPixels(canvas: HTMLCanvasElement, img: HTMLImageElement, coords: L.Coords) {
  const off = document.createElement('canvas')
  off.width = off.height = TILE
  const octx = off.getContext('2d', { willReadFrequently: true })!
  octx.drawImage(img, 0, 0, TILE, TILE)
  const data = octx.getImageData(0, 0, TILE, TILE).data // lança erro se o tile não liberou CORS
  const px = new Uint8Array(TILE * TILE)
  for (let i = 0; i < px.length; i++) px[i] = data[i * 4 + 3] < 128 ? LAND : classify(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
  eraseLabels(px)
  const { cells, cw, ch } = toCells(px, TILE, TILE, CELL)
  // Um pixel do canvas por célula; o CSS amplia sem suavizar (pixels nítidos em qualquer tela)
  canvas.width = cw
  canvas.height = ch
  canvas.getContext('2d')!.putImageData(new ImageData(paint(cells, cw, ch, coords.x * cw, coords.y * ch), cw, ch), 0, 0)
}

export type PixelTileOptions = L.GridLayerOptions & { url: string }

export const PixelTileLayer = L.GridLayer.extend({
  createTile(this: L.GridLayer & { options: PixelTileOptions }, coords: L.Coords, done: L.DoneCallback) {
    const canvas = document.createElement('canvas')
    canvas.style.imageRendering = 'pixelated'
    const url = L.Util.template(this.options.url, { ...coords, s: 'abc'[(coords.x + coords.y) % 3] })

    // Sem CORS não dá para ler os pixels: mostra o tile original, apagado
    const fallback = () => {
      const plain = new Image()
      plain.onload = () => {
        canvas.width = canvas.height = TILE
        const ctx = canvas.getContext('2d')!
        ctx.filter = 'grayscale(1) contrast(0.85) brightness(1.04)'
        ctx.drawImage(plain, 0, 0, TILE, TILE)
        done(undefined, canvas)
      }
      plain.onerror = () => done(new Error(`tile ${url}`), canvas)
      plain.src = url
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        drawPixels(canvas, img, coords)
        done(undefined, canvas)
      } catch {
        fallback()
      }
    }
    img.onerror = fallback
    img.src = url
    return canvas
  },
}) as unknown as new (options: PixelTileOptions) => L.GridLayer
