// Gera as ilustrações "a lápis" do Mester como SVG: traços tremidos, contornos em festão e hachuras.
// Uso: node scripts/sketch.mjs  (escreve em src/assets/sketch/)
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../src/assets/sketch')

// ---------- base ----------
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

class Sketch {
  constructor(w, h, seed) {
    this.w = w; this.h = h
    this.r = rng(seed)
    this.strokes = [] // { pts, w, o }
  }
  rand(a = 1, b) { return b === undefined ? this.r() * a : a + this.r() * (b - a) }
  jit(amp) { return (this.r() - 0.5) * 2 * amp }
  pick(list) { return list[Math.floor(this.r() * list.length)] }
  // traço à mão: pontos intermediários tremidos e um leve desvio de pressão
  stroke(pts, w = 1, o = 0.6, wobble = 0.6) {
    const out = []
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, y1 - y0)
      const n = Math.max(1, Math.round(len / 7))
      for (let j = 0; j < n; j++) {
        const t = j / n
        out.push([x0 + (x1 - x0) * t + this.jit(wobble), y0 + (y1 - y0) * t + this.jit(wobble)])
      }
    }
    const last = pts[pts.length - 1]
    out.push([last[0] + this.jit(wobble), last[1] + this.jit(wobble)])
    this.strokes.push({ pts: out, w, o })
  }
  // traço cru (pontos já prontos)
  raw(pts, w = 1, o = 0.6) { this.strokes.push({ pts, w, o }) }
  // hachura: tracinhos em zigue-zague dentro de uma região (test(x,y) → densidade 0..1)
  hatch(x0, y0, x1, y1, step, density, { angle = -0.9, len = 7, w = 0.8, o = 0.5, spread = 0.5 } = {}) {
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const px = x + this.jit(step * 0.6), py = y + this.jit(step * 0.6)
        const d = density(px, py)
        if (d <= 0 || this.r() > d) continue
        const a = angle + this.jit(spread), l = len * (0.6 + this.r() * 0.8)
        const dx = Math.cos(a) * l, dy = Math.sin(a) * l
        // zigue-zague curto, como o lápis indo e voltando
        const k = 1.6 + this.r() * 1.2
        this.raw([[px, py], [px + dx, py + dy], [px + dx * 0.25 + k, py + dy * 0.25 + k * 0.6], [px + dx * 1.05 + k, py + dy * 1.05 + k * 0.6]], w * (0.8 + this.r() * 0.5), o * (0.7 + this.r() * 0.6))
      }
    }
  }
  // rabisco de folhagem: arquinhos soltos, como o lápis girando no lugar
  scribble(x0, y0, x1, y1, step, density, { r = 3, w = 0.8, o = 0.5 } = {}) {
    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const px = x + this.jit(step * 0.6), py = y + this.jit(step * 0.6)
        const d = density(px, py)
        if (d <= 0 || this.r() > d) continue
        const rr = r * (0.6 + this.r() * 0.8), a0 = this.r() * Math.PI * 2, sweep = (2.2 + this.r() * 2.6) * (this.r() > 0.5 ? 1 : -1)
        const pts = []
        for (let t = 0; t <= 1.001; t += 0.2) {
          const a = a0 + sweep * t
          pts.push([px + Math.cos(a) * rr * (1 + t * 0.35) + t * 1.5, py + Math.sin(a) * rr * (0.75 + t * 0.2)])
        }
        this.raw(pts, w * (0.8 + this.r() * 0.5), o * (0.65 + this.r() * 0.7))
      }
    }
  }
  svg() {
    // junta os traços em poucos <path> por faixa de espessura e opacidade
    const groups = new Map()
    for (const s of this.strokes) {
      const w = s.w < 0.85 ? 0.7 : s.w < 1.3 ? 1.1 : s.w < 2 ? 1.6 : 2.4
      const o = s.o < 0.4 ? 0.32 : s.o < 0.62 ? 0.52 : s.o < 0.8 ? 0.72 : 0.92
      const key = `${w}|${o}`
      const d = 'M' + s.pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
      groups.set(key, (groups.get(key) ?? '') + d)
    }
    const paths = [...groups].map(([key, d]) => {
      const [w, o] = key.split('|')
      return `<path d="${d}" stroke-width="${w}" opacity="${o}"/>`
    }).join('')
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const s of this.strokes) for (const [x, y] of s.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
    const box = [x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12].map((v) => Math.round(v)).join(' ')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="none" stroke="#2b2b2b" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>\n`
  }
}

// ---------- folhagem ----------
// Massa de folhas: elipse com contorno em festão (arquinhos) e sombra hachurada embaixo e à direita.
// `front` são as massas que ficam na frente (escondem o que está atrás).
const inside = (b, x, y, k = 1) => ((x - b.x) / (b.rx * k)) ** 2 + ((y - b.y) / (b.ry * k)) ** 2 < 1

function foliage(sk, b, front, shade) {
  const hidden = (x, y) => front.some((f) => inside(f, x, y, 0.93))
  // contorno: arquinhos ao longo da elipse
  const per = Math.PI * (b.rx + b.ry)
  const n = Math.round(per / sk.rand(9, 13))
  let a = sk.rand(Math.PI * 2)
  for (let i = 0; i < n; i++) {
    const a0 = a, a1 = a + (Math.PI * 2) / n
    a = a1
    const mid = (a0 + a1) / 2
    // lado iluminado (cima/esquerda) mais leve e com falhas; lado da sombra mais marcado
    const lit = -Math.cos(mid) * 0.5 - Math.sin(mid) * 0.8 // >0 no alto à esquerda
    if (sk.r() < (lit > 0 ? 0.16 : 0.05)) continue
    const bulge = sk.rand(2.5, 5.5)
    const pts = []
    for (let t = 0; t <= 1.001; t += 0.25) {
      const ang = a0 + (a1 - a0) * t
      const out = Math.sin(t * Math.PI) * bulge
      const x = b.x + Math.cos(ang) * (b.rx + out) + sk.jit(0.7), y = b.y + Math.sin(ang) * (b.ry + out) + sk.jit(0.7)
      pts.push([x, y])
    }
    if (hidden(pts[2][0], pts[2][1])) continue
    sk.raw(pts, lit > 0 ? 0.8 : 1.1, lit > 0 ? 0.42 : 0.62)
  }
  // sombra: mais densa embaixo/à direita e nas massas de trás
  // tufos por dentro da massa: arcos curtos de festão que quebram o vazio das partes claras
  const inner = 1 + Math.floor(sk.r() * 3)
  for (let k = 0; k < inner; k++) {
    const cx = b.x + sk.jit(b.rx * 0.35), cy = b.y + sk.jit(b.ry * 0.3), kr = sk.rand(0.35, 0.7)
    const from = sk.rand(0.05, 0.6) * Math.PI, span = sk.rand(0.5, 1.1) * Math.PI
    const m = Math.max(3, Math.round((span * (b.rx + b.ry) * 0.5 * kr) / 10))
    for (let i = 0; i < m; i++) {
      const a0 = from + (span * i) / m, a1 = from + (span * (i + 1)) / m, bulge = sk.rand(2, 4.5)
      const pts = []
      for (let t = 0; t <= 1.001; t += 0.25) {
        const ang = a0 + (a1 - a0) * t, out = Math.sin(t * Math.PI) * bulge
        pts.push([cx + Math.cos(ang) * (b.rx * kr + out) + sk.jit(0.6), cy + Math.sin(ang) * (b.ry * kr + out) + sk.jit(0.6)])
      }
      if (!inside(b, pts[2][0], pts[2][1], 0.95) || hidden(pts[2][0], pts[2][1]) || sk.r() < 0.12) continue
      sk.raw(pts, 0.8, 0.4)
    }
  }
  const dens = (x, y) => {
    if (!inside(b, x, y, 0.97) || hidden(x, y)) return 0
    const u = (x - b.x) / b.rx, v = (y - b.y) / b.ry
    const dark = u * 0.4 + v * 0.8 // 0 no centro, + embaixo à direita
    return Math.max(0, shade + dark * 0.85 - 0.3)
  }
  const step = Math.max(4.4, Math.min(b.rx, b.ry) * 0.11)
  sk.scribble(b.x - b.rx, b.y - b.ry, b.x + b.rx, b.y + b.ry, step, dens, { r: step * 0.62, o: 0.5 })
  sk.hatch(b.x - b.rx, b.y - b.ry, b.x + b.rx, b.y + b.ry, step * 1.5, (x, y) => dens(x, y) * 0.8, { len: step * 1.3, w: 0.8, o: 0.42, angle: -0.95, spread: 0.6 })
}

// ---------- árvore ----------
function tree(sk, cx, base, height, { lean = 0, crown = 1 } = {}) {
  const top = base - height * 0.42
  const tw = height * 0.05 // meia largura do tronco na base
  const tips = []
  const limbs = []
  // tronco: duas bordas tremidas, mais largo embaixo
  const tx = (t) => cx + lean * t * t * height * 0.25 + Math.sin(t * 5) * 2
  const L = [], R = []
  for (let t = 0; t <= 1.001; t += 0.1) {
    const y = base + (top - base) * t, w = tw * (1 - t * 0.55) + (t < 0.15 ? (0.15 - t) * tw * 2.2 : 0)
    L.push([tx(t) - w, y]); R.push([tx(t) + w, y])
  }
  sk.stroke(L, 1.3, 0.75, 0.9)
  sk.stroke(R, 1.9, 0.9, 0.9)
  // casca: riscos verticais, mais fechados do lado da sombra
  sk.hatch(cx - tw * 1.3, top, cx + tw * 1.6 + lean * 20, base, 4.2, (x, y) => {
    const t = (base - y) / (base - top), w = tw * (1 - t * 0.55)
    const u = (x - tx(t)) / w
    return u > -1 && u < 1 ? 0.18 + Math.max(0, u) * 0.75 : 0
  }, { angle: -1.45, len: 7, w: 0.9, o: 0.6, spread: 0.25 })
  // galhos: recursivos, afinando
  const grow = (x, y, ang, len, th, depth) => {
    const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len
    const mx = (x + x1) / 2 + sk.jit(len * 0.08), my = (y + y1) / 2 + sk.jit(len * 0.08)
    limbs.push({ pts: [[x, y], [mx, my], [x1, y1]], th })
    if (depth === 0 || len < 16) { tips.push([x1, y1]); return }
    const kids = 2
    for (let i = 0; i < kids; i++) {
      const spread = (i - (kids - 1) / 2) * sk.rand(0.5, 0.8) + sk.jit(0.15)
      grow(x1, y1, ang + spread, len * sk.rand(0.62, 0.8), th * 0.62, depth - 1)
    }
    if (depth >= 2) tips.push([mx, my])
  }
  const tX = tx(1)
  grow(tX, top, -Math.PI / 2 - 0.6 + lean * 0.2, height * 0.2, tw * 0.75, 2)
  grow(tX, top, -Math.PI / 2 + 0.1 + lean * 0.3, height * 0.24, tw * 0.8, 2)
  grow(tX, top, -Math.PI / 2 + 0.72 + lean * 0.2, height * 0.19, tw * 0.7, 2)
  grow(tx(0.72), base + (top - base) * 0.72, -Math.PI / 2 - 1.05, height * 0.15, tw * 0.5, 1)

  // copa: massas de folhas nas pontas dos galhos, de trás para a frente
  const blobs = tips.flatMap(([x, y]) => {
    const s = height * 0.092 * crown * sk.rand(0.7, 1.4)
    const main = { x: x + sk.jit(height * 0.02), y: y + sk.jit(height * 0.02) - s * 0.2, rx: s * sk.rand(1, 1.45), ry: s * sk.rand(0.72, 1.05) }
    // um tufo menor encostado, para a copa não parecer feita de ovos iguais
    const k = sk.rand(0.45, 0.7), a = sk.rand(Math.PI * 2)
    return sk.r() < 0.7 ? [main, { x: main.x + Math.cos(a) * main.rx * 0.8, y: main.y + Math.sin(a) * main.ry * 0.7, rx: main.rx * k, ry: main.ry * k }] : [main]
  })
  // as de baixo/direita ficam atrás (sombra); as de cima/esquerda na frente (luz)
  blobs.sort((a, b) => (b.x * 0.5 + b.y) - (a.x * 0.5 + a.y))
  const cxm = blobs.reduce((s, b) => s + b.x, 0) / blobs.length, cym = blobs.reduce((s, b) => s + b.y, 0) / blobs.length
  // galhos aparecem só nas falhas da copa
  for (const l of limbs) {
    const [a, m, b] = l.pts
    const seg = (p, q) => {
      const hiddenAt = (x, y) => blobs.some((f) => inside(f, x, y, 0.8))
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      if (hiddenAt(mid[0], mid[1]) && l.th < tw * 0.45) return
      if (l.th > 3.2) {
        const nx = -(q[1] - p[1]), ny = q[0] - p[0], nl = Math.hypot(nx, ny) || 1
        const ox = (nx / nl) * l.th * 0.5, oy = (ny / nl) * l.th * 0.5
        sk.stroke([[p[0] - ox, p[1] - oy], [q[0] - ox, q[1] - oy]], 1.1, 0.7, 0.7)
        sk.stroke([[p[0] + ox, p[1] + oy], [q[0] + ox, q[1] + oy]], 1.6, 0.88, 0.7)
      } else sk.stroke([p, q], Math.max(0.9, l.th * 0.8), 0.85, 0.6)
    }
    seg(a, m); seg(m, b)
  }
  blobs.forEach((b, i) => {
    const shade = Math.min(0.85, Math.max(-0.15, 0.22 + ((b.x - cxm) / (height * 0.3)) * 0.4 + ((b.y - cym) / (height * 0.25)) * 0.55))
    foliage(sk, b, blobs.slice(i + 1), shade)
  })
  return { blobs, top }
}

// chão: riscos horizontais e tufos de capim
function ground(sk, x0, x1, y, { tufts = 6 } = {}) {
  for (let i = 0; i < 5; i++) {
    const a = sk.rand(x0, x1 - 40), l = sk.rand(30, (x1 - x0) * 0.5)
    sk.stroke([[a, y + sk.rand(0, 7)], [Math.min(x1, a + l), y + sk.rand(0, 7)]], 0.9, 0.45, 0.9)
  }
  for (let i = 0; i < tufts; i++) tuft(sk, sk.rand(x0, x1), y + sk.rand(-1, 5), sk.rand(7, 15))
}
function tuft(sk, x, y, h) {
  const n = 3 + Math.floor(sk.r() * 4)
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.28 + sk.jit(0.12), l = h * sk.rand(0.6, 1)
    sk.raw([[x + sk.jit(1.5), y], [x + Math.cos(a) * l * 0.5 + sk.jit(0.6), y + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l + Math.cos(a) * 2, y + Math.sin(a) * l]], 0.9, 0.6)
  }
}

// ---------- outras peças ----------
function bench(sk, x, y, w) {
  const h = w * 0.42
  // encosto e assento em ripas
  for (let i = 0; i < 3; i++) sk.stroke([[x, y - h + i * 6], [x + w, y - h + i * 6 - 2]], 1.2, 0.8, 0.5)
  for (let i = 0; i < 3; i++) sk.stroke([[x - 3, y - h * 0.45 + i * 4], [x + w + 4, y - h * 0.45 + i * 4 - 2]], 1.3, 0.85, 0.5)
  for (const px of [x + 6, x + w - 8]) {
    sk.stroke([[px, y - h], [px, y]], 1.5, 0.9, 0.4)
    sk.stroke([[px + 8, y - h * 0.4], [px + 10, y + 2]], 1.3, 0.8, 0.4)
  }
  sk.hatch(x - 6, y - 2, x + w + 16, y + 8, 4, () => 0.55, { len: 8, angle: 0.05, spread: 0.2, o: 0.45 })
}

function leafSprig(sk, x, y, ang, len, leaves = 7) {
  const pts = []
  for (let t = 0; t <= 1.001; t += 0.1) pts.push([x + Math.cos(ang) * len * t + Math.sin(t * 3) * len * 0.06, y + Math.sin(ang) * len * t - Math.sin(t * Math.PI) * len * 0.12])
  sk.stroke(pts, 1.2, 0.8, 0.5)
  for (let i = 1; i <= leaves; i++) {
    const t = i / (leaves + 0.5), p = pts[Math.min(pts.length - 1, Math.round(t * 10))]
    const side = i % 2 ? 1 : -1, la = ang + side * sk.rand(0.7, 1.05), ll = len * 0.2 * (1.15 - t * 0.6)
    leaf(sk, p[0], p[1], la, ll)
  }
  leaf(sk, pts[10][0], pts[10][1], ang - 0.1, len * 0.16)
}
function leaf(sk, x, y, a, l) {
  const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l
  const nx = -Math.sin(a), ny = Math.cos(a), b = l * 0.24
  // amêndoa: duas curvas suaves da base à ponta, uma mais marcada (lado da sombra)
  const side = (s) => {
    const pts = []
    for (let t = 0; t <= 1.001; t += 0.125) {
      const bow = Math.sin(Math.PI * Math.pow(t, 0.8)) * b * s
      pts.push([x + Math.cos(a) * l * t + nx * bow + sk.jit(0.35), y + Math.sin(a) * l * t + ny * bow + sk.jit(0.35)])
    }
    return pts
  }
  sk.raw(side(1), 1, 0.78)
  sk.raw(side(-1), 0.9, 0.55)
  sk.raw([[x, y], [(x + ex) / 2 + nx * b * 0.12, (y + ey) / 2 + ny * b * 0.12], [ex, ey]], 0.7, 0.45)
  // sombra de um lado da folha
  for (let t = 0.22; t < 0.82; t += 0.1) {
    const px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t, bow = Math.sin(Math.PI * Math.pow(t, 0.8)) * b * 0.8
    sk.raw([[px, py], [px + nx * bow + Math.cos(a) * l * 0.06, py + ny * bow + Math.sin(a) * l * 0.06]], 0.7, 0.38)
  }
}

// flor miúda: miolo rabiscado e pétalas em laço
function flower(sk, x, y, h) {
  const top = [x + sk.jit(h * 0.08), y - h]
  const stem = []
  for (let t = 0; t <= 1.001; t += 0.2) stem.push([x + (top[0] - x) * t + Math.sin(t * 3) * h * 0.04, y + (top[1] - y) * t])
  sk.stroke(stem, 0.9, 0.7, 0.3)
  const [cx, cy] = top, n = 7 + Math.floor(sk.r() * 4), r = Math.max(5, h * 0.1)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + sk.jit(0.12), pr = r * sk.rand(0.85, 1.2), pts = []
    for (let t = 0; t <= 1.001; t += 0.2) {
      const w = Math.sin(t * Math.PI) * pr * 0.22, d = pr * (0.25 + t * 0.75)
      pts.push([cx + Math.cos(a) * d - Math.sin(a) * w, cy + Math.sin(a) * d + Math.cos(a) * w])
    }
    for (let t = 1; t >= -0.001; t -= 0.2) {
      const w = -Math.sin(t * Math.PI) * pr * 0.22, d = pr * (0.25 + t * 0.75)
      pts.push([cx + Math.cos(a) * d - Math.sin(a) * w, cy + Math.sin(a) * d + Math.cos(a) * w])
    }
    sk.raw(pts, 0.8, 0.6)
  }
  sk.scribble(cx - r * 0.3, cy - r * 0.3, cx + r * 0.3, cy + r * 0.3, r * 0.2, () => 1, { r: r * 0.16, o: 0.8 })
  leaf(sk, stem[2][0], stem[2][1], -0.6, h * 0.24); leaf(sk, stem[1][0], stem[1][1], Math.PI + 0.6, h * 0.2)
}

function bush(sk, x, y, s) {
  const blobs = []
  for (let i = 0; i < 5; i++) blobs.push({ x: x + sk.jit(s * 0.7), y: y - s * 0.45 + sk.jit(s * 0.3), rx: s * sk.rand(0.42, 0.62), ry: s * sk.rand(0.34, 0.48) })
  blobs.sort((a, b) => (b.x * 0.5 + b.y) - (a.x * 0.5 + a.y))
  blobs.forEach((b, i) => foliage(sk, b, blobs.slice(i + 1), 0.12 + ((b.x - x) / s) * 0.3 + ((b.y - (y - s * 0.45)) / s) * 0.5))
}

// ---------- desenhos ----------
const drawings = {
  // Praça: árvore com banco
  praca(sk) {
    tree(sk, 300, 700, 600, { lean: 0.25 })
    bench(sk, 395, 705, 120)
    ground(sk, 150, 560, 706, { tufts: 9 })
  },
  // Árvore sozinha (estados vazios)
  arvore(sk) {
    tree(sk, 290, 720, 640, { lean: -0.2, crown: 1.08 })
    ground(sk, 170, 430, 726, { tufts: 6 })
  },
  // Jardim: arbustos e flores
  jardim(sk) {
    bush(sk, 210, 430, 170); bush(sk, 400, 440, 120); bush(sk, 300, 452, 90)
    for (let i = 0; i < 9; i++) flower(sk, 80 + i * 52 + sk.jit(16), 468 + sk.jit(5), sk.rand(40, 76))
    ground(sk, 60, 540, 470, { tufts: 12 })
  },
  // Canteiro: guia de pedra com mudas e capim
  canteiro(sk) {
    const y = 380
    sk.stroke([[70, y], [530, y - 8]], 1.5, 0.85, 0.7); sk.stroke([[62, y + 26], [538, y + 18]], 1.7, 0.9, 0.7)
    sk.stroke([[70, y], [62, y + 26]], 1.4, 0.85, 0.5); sk.stroke([[530, y - 8], [538, y + 18]], 1.4, 0.85, 0.5)
    for (let x = 110; x < 520; x += sk.rand(50, 80)) sk.stroke([[x, y - 1], [x - 2, y + 24]], 0.9, 0.5, 0.5)
    sk.hatch(64, y + 2, 536, y + 24, 5, (px) => 0.2 + (px / 600) * 0.3, { len: 7, angle: -1.1, o: 0.4 })
    sk.hatch(60, y + 28, 545, y + 40, 4.5, () => 0.5, { len: 9, angle: 0.03, spread: 0.2, o: 0.4 })
    for (let i = 0; i < 8; i++) flower(sk, 100 + i * 56 + sk.jit(14), y - 6, sk.rand(44, 92))
    bush(sk, 190, y - 2, 80); bush(sk, 420, y - 4, 96)
    for (let i = 0; i < 16; i++) tuft(sk, sk.rand(80, 520), y - 4 + sk.jit(3), sk.rand(12, 30))
  },
  // Muro: tijolos à mostra e uma trepadeira
  muro(sk) {
    const x0 = 70, x1 = 530, y0 = 190, y1 = 430, row = 24
    sk.stroke([[x0, y0], [x1, y0 - 6]], 1.7, 0.9, 0.8); sk.stroke([[x0 - 4, y0 - 12], [x1 + 4, y0 - 18]], 1.4, 0.8, 0.8)
    sk.stroke([[x0, y0], [x0 - 4, y0 - 12]], 1.2, 0.8, 0.4); sk.stroke([[x1, y0 - 6], [x1 + 4, y0 - 18]], 1.2, 0.8, 0.4)
    sk.stroke([[x0, y0], [x0 + 2, y1]], 1.5, 0.85, 0.8); sk.stroke([[x1, y0 - 6], [x1 - 2, y1 - 4]], 1.7, 0.9, 0.8)
    for (let r = 1, y = y0 + row; y < y1; y += row, r++) {
      // fiadas com falhas: reboco caído mostra o tijolo só em manchas
      for (let x = x0 + (r % 2 ? 0 : 28); x < x1 - 10; x += 56) {
        const show = Math.sin(x * 0.013 + r * 0.9) + Math.cos(r * 0.6 + x * 0.004) > 0.15
        if (!show) continue
        const sl = -6 * ((x - x0) / (x1 - x0))
        sk.stroke([[x, y + sl], [Math.min(x1 - 4, x + 54), y + sl - 0.6]], 0.9, 0.55, 0.6)
        sk.stroke([[x + 2, y + sl], [x + 1, y + sl - row + 2]], 0.9, 0.5, 0.5)
        if (sk.r() > 0.55) sk.hatch(x + 4, y + sl - row + 4, x + 50, y + sl - 3, 4.5, () => 0.6, { len: 6, angle: -1, o: 0.38 })
      }
    }
    // rachadura
    sk.stroke([[330, y0 + 4], [322, y0 + 40], [336, y0 + 78], [326, y0 + 120], [334, y0 + 150]], 1.1, 0.8, 1.6)
    // trepadeira no canto esquerdo
    const blobs = []
    for (let i = 0; i < 9; i++) blobs.push({ x: x0 + 30 + sk.rand(0, 130) * (1 - i / 14), y: y0 - 20 + i * 28 + sk.jit(10), rx: sk.rand(30, 52), ry: sk.rand(22, 34) })
    blobs.forEach((b, i) => foliage(sk, b, blobs.slice(i + 1), 0.15 + (i / 9) * 0.35))
    ground(sk, 50, 550, y1, { tufts: 14 })
  },
  // Fachada: casa com telhado de telhas, porta e janela
  fachada(sk) {
    const x0 = 120, x1 = 480, y0 = 250, y1 = 470
    sk.stroke([[x0, y0], [x0 + 2, y1]], 1.6, 0.9, 0.7); sk.stroke([[x1, y0], [x1 - 1, y1]], 1.8, 0.92, 0.7)
    sk.stroke([[x0 - 30, y1], [x1 + 40, y1 - 2]], 1.5, 0.85, 0.9)
    // telhado: fiadas de telhas em arquinhos
    const rx0 = x0 - 26, rx1 = x1 + 26, ry0 = 150
    sk.stroke([[rx0, y0], [rx1, y0 - 2]], 1.9, 0.92, 0.7)
    sk.stroke([[rx0, y0], [rx0 + 46, ry0]], 1.4, 0.85, 0.6); sk.stroke([[rx1, y0 - 2], [rx1 - 46, ry0 - 2]], 1.6, 0.9, 0.6)
    sk.stroke([[rx0 + 46, ry0], [rx1 - 46, ry0 - 2]], 1.5, 0.85, 0.7)
    for (let r = 0; r < 6; r++) {
      const t = (r + 0.5) / 6, y = ry0 + (y0 - ry0) * t, a = rx0 + 46 * (1 - t), b = rx1 - 46 * (1 - t)
      for (let x = a + (r % 2 ? 8 : 0); x < b - 12; x += 16) {
        sk.raw([[x, y - 7 + sk.jit(0.6)], [x + 4, y + sk.jit(0.8)], [x + 8, y + 1.5 + sk.jit(0.8)], [x + 12, y + sk.jit(0.8)], [x + 16, y - 7 + sk.jit(0.6)]], 0.9, sk.rand(0.4, 0.7))
      }
    }
    sk.hatch(x0 + 2, y0 + 2, x1 - 2, y0 + 26, 4.5, (_, y) => 0.75 - (y - y0) / 40, { len: 8, angle: -1.2, o: 0.45 })
    // porta
    sk.stroke([[270, y1], [270, 340], [330, 338], [331, y1]], 1.5, 0.9, 0.6)
    sk.stroke([[300, 340], [300, y1]], 0.9, 0.6, 0.5)
    sk.hatch(272, 342, 329, y1, 5, () => 0.42, { len: 8, angle: -1.5, spread: 0.15, o: 0.4 })
    // janelas com venezianas
    for (const wx of [160, 372]) {
      sk.stroke([[wx, 372], [wx, 310], [wx + 66, 309], [wx + 67, 372], [wx, 372]], 1.3, 0.85, 0.6)
      sk.stroke([[wx + 33, 310], [wx + 33, 372]], 1, 0.7, 0.4)
      for (let y = 318; y < 370; y += 7) sk.stroke([[wx + 4, y], [wx + 30, y]], 0.8, 0.5, 0.4)
      sk.hatch(wx + 36, 312, wx + 64, 370, 4.5, () => 0.65, { len: 7, angle: -0.9, o: 0.5 })
      sk.stroke([[wx - 6, 376], [wx + 73, 375]], 1.5, 0.85, 0.5)
    }
    // vaso ao lado da porta e mato na calçada
    sk.stroke([[352, y1], [348, y1 - 22], [374, y1 - 22], [370, y1]], 1.2, 0.85, 0.4)
    bush(sk, 361, y1 - 20, 46)
    ground(sk, 90, 520, y1 + 2, { tufts: 8 })
  },
  // Ramo: detalhe pequeno para cantos de página
  ramo(sk) {
    leafSprig(sk, 40, 150, -0.35, 330, 9)
    leafSprig(sk, 130, 122, -1.1, 110, 4)
  },
  // Faixa de árvores para rodapé
  horizonte(sk) {
    sk.stroke([[20, 196], [880, 192]], 1.1, 0.6, 1.2)
    const spots = [[110, 150, -0.2], [260, 190, 0.2], [430, 130, 0.1], [600, 175, -0.25], [770, 145, 0.15]]
    for (const [x, h, lean] of spots) tree(sk, x, 195, h * 1.3, { lean, crown: 1.25 })
    ground(sk, 30, 870, 197, { tufts: 22 })
  },
}

const sizes = { ramo: [420, 200], horizonte: [900, 220], jardim: [600, 520], canteiro: [600, 460], muro: [600, 480], fachada: [600, 520] }
mkdirSync(OUT, { recursive: true })
Object.entries(drawings).forEach(([name, draw], i) => {
  const [w, h] = sizes[name] ?? [600, 760]
  const sk = new Sketch(w, h, 7 + i * 101)
  draw(sk)
  writeFileSync(join(OUT, `${name}.svg`), sk.svg())
  console.log(name, sk.strokes.length, 'traços')
})
