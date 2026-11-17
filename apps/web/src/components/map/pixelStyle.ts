/*
 * Estilo do mapa em pixels densos: cada célula de 2 px ganha um tom de cinza ou uma textura
 * conforme o que existe ali. Ruas viram linhas escuras (as largas ficam brancas com contorno),
 * água vira hachura horizontal, verde vira pontilhado e prédios viram blocos chapados.
 * Serve tanto para os tiles reais (pixelTiles.ts) quanto para o mapa ilustrativo (PixelMap.tsx).
 */

// Classes do terreno
export const LAND = 0, ZONE = 1, WATER = 2, GREEN = 3, BUILDING = 4, ROAD = 5, MAJOR = 6, CASING = 7, BEACH = 8, DARK = 9
export const NCLS = 10

// Tons (0xRRGGBB). Tudo em cinza: a cor de destaque fica só nos pinos.
export const tone = {
  paper: 0xededed,
  zone: 0xe6e6e6,
  building: 0xd0d0d0,
  water: 0xdddddd,
  waterLine: 0x8e8e8e,
  shore: 0x5c5c5c,
  greenDot: 0x6a6a6a,
  beachDot: 0x9c9c9c,
  road: 0x8a8a8a,
  roadFill: 0xfbfbfb,
  major: 0x151515,
}

// Ruído determinístico por posição (para a areia)
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * Reduz a grade de classes (w × h, uma classe por pixel) para células de `cell` px.
 * Vias têm prioridade: uma rua fina não pode sumir no meio da quadra.
 */
export function toCells(cls: Uint8Array, w: number, h: number, cell: number) {
  const cw = Math.floor(w / cell), ch = Math.floor(h / cell)
  const out = new Uint8Array(cw * ch)
  const count = new Uint8Array(NCLS)
  const n = cell * cell
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      count.fill(0)
      for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) count[cls[(cy * cell + y) * w + cx * cell + x]]++
      let k = LAND
      if (count[MAJOR] * 4 >= n) k = MAJOR
      else if (count[ROAD] * 4 >= n) k = ROAD
      else if (count[CASING] * 2 >= n) k = CASING
      else {
        let best = 0
        for (const c of [WATER, GREEN, BUILDING, BEACH, ZONE, LAND]) if (count[c] > best) { best = count[c]; k = c }
      }
      out[cy * cw + cx] = k
    }
  }
  return { cells: out, cw, ch }
}

/**
 * Pinta as células em RGBA. `gx0`/`gy0` são a posição global da primeira célula, para as
 * texturas continuarem de um tile para o outro.
 */
export function paint(cells: Uint8Array, cw: number, ch: number, gx0 = 0, gy0 = 0): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(cw * ch * 4)
  const at = (x: number, y: number, self: number) => (x < 0 || y < 0 || x >= cw || y >= ch ? self : cells[y * cw + x])
  // via: rua, avenida ou o contorno que o próprio tile desenha
  const road = (k: number) => k === ROAD || k === MAJOR || k === CASING
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const k = cells[y * cw + x]
      const gx = gx0 + x, gy = gy0 + y
      const l = at(x - 1, y, k), r = at(x + 1, y, k), u = at(x, y - 1, k), d = at(x, y + 1, k)
      let c = tone.paper
      if (road(k)) {
        // miolo de via larga fica claro; a borda (ou a via fina inteira) fica escura
        const inner = k !== CASING && road(l) && road(r) && road(u) && road(d)
        c = inner ? tone.roadFill : k === MAJOR || l === MAJOR || r === MAJOR || u === MAJOR || d === MAJOR ? tone.major : tone.road
      } else if (k === WATER) {
        const edge = (l !== WATER && !road(l)) || (r !== WATER && !road(r)) || (u !== WATER && !road(u)) || (d !== WATER && !road(d))
        // hachura horizontal tracejada, como água em gravura
        c = edge ? tone.shore : gy % 3 === 0 && (gx + gy * 5) % 13 < 9 ? tone.waterLine : tone.water
      } else if (k === GREEN) {
        // pontilhado em quincôncio
        c = gy % 2 === 0 && (gx + gy) % 4 === 0 ? tone.greenDot : tone.paper
      } else if (k === BUILDING) {
        c = tone.building
      } else if (k === BEACH) {
        c = hash(gx, gy) > 0.8 ? tone.beachDot : tone.paper
      } else if (k === ZONE) {
        c = tone.zone
      }
      const i = (y * cw + x) * 4
      out[i] = c >> 16; out[i + 1] = (c >> 8) & 255; out[i + 2] = c & 255; out[i + 3] = 255
    }
  }
  return out
}
