import { useEffect, useRef, useState, type ReactNode } from 'react'
import { statusLabel, type SpaceStatus } from '../api'
import { BEACH, BUILDING, GREEN, MAJOR, ROAD, WATER, ZONE, paint } from '../components/map/pixelStyle'
import {
  Button, Checkbox, Field, Icon, IconButton, Input, Logo, Modal, PixelMap, Segmented, Select, Sketch, StatusMeter, StatusSteps, StatusTag, Textarea,
  cn, statuses, useToast, type IconName, type SketchName,
} from '../components/ui'

/*
 * Showcase do design system (v0.7 "grafite"). Abre em #/design.
 * Não é documentação separada: tudo aqui usa os mesmos tokens e componentes do app.
 */

export type Screen = { src: string; label: string; mobile?: boolean }

const pins = [
  { x: 0.46, y: 0.31, n: 1, status: 'com_proposta' as const },
  { x: 0.58, y: 0.6, n: 2, status: 'reportado' as const },
  { x: 0.3, y: 0.44, n: 3, status: 'em_obra' as const },
  { x: 0.2, y: 0.2, n: 4, status: 'adotado' as const, selected: true },
  { x: 0.74, y: 0.8, n: 5, status: 'reportado' as const },
  { x: 0.12, y: 0.55, n: 6, status: 'reportado' as const },
  { x: 0.67, y: 0.1, n: 7, status: 'com_proposta' as const },
  { x: 0.83, y: 0.52, n: 8, status: 'adotado' as const },
  { x: 0.4, y: 0.9, n: 9, status: 'reportado' as const },
  { x: 0.53, y: 0.72, n: 10, status: 'em_obra' as const },
]

/* ---------- contraste (WCAG) calculado na hora, para o número nunca mentir ---------- */
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return `${((hi + 0.05) / (lo + 0.05)).toFixed(1).replace('.', ',')}:1`
}
const PAPER = '#ededed', INK = '#111111'

/* ---------- peças do showcase ---------- */

function Section({ n, title, lead, children }: { n: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 lg:grid-cols-[240px_1fr]">
      <div className="flex flex-col gap-3 lg:sticky lg:top-8 lg:self-start">
        <p className="eyebrow tabular-nums">{n}</p>
        <h2 className="text-[36px]">{title}</h2>
        {lead && <p className="max-w-[36ch] text-[15px] text-ink-2">{lead}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-10">{children}</div>
    </section>
  )
}

function Block({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h3 className="eyebrow">{label}</h3>
      <div className={className}>{children}</div>
    </div>
  )
}

function Swatch({ name, hex, on = INK, note, outline }: { name: string; hex: string; on?: string; note?: string; outline?: boolean }) {
  return (
    <div
      className={cn('flex h-32 flex-col justify-between rounded-card p-4', outline && 'shadow-[inset_0_0_0_1px_var(--color-line)]')}
      style={{ background: hex, color: on }}
    >
      <span className="text-[15px] leading-tight font-medium">{name}</span>
      <span className="text-[12px] leading-snug tabular-nums">
        {hex.toUpperCase()}
        <br />
        {note ?? `texto ${contrast(hex, on)}`}
      </span>
    </div>
  )
}

// Amostra de uma textura do mapa, pintada pelo mesmo código do mapa real
function Texture({ label, make }: { label: string; make: (x: number, y: number) => number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const cw = 64, ch = 44
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const cells = new Uint8Array(cw * ch)
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) cells[y * cw + x] = make(x, y)
    c.width = cw
    c.height = ch
    c.getContext('2d')!.putImageData(new ImageData(paint(cells, cw, ch), cw, ch), 0, 0)
  }, [make])
  return (
    <figure className="flex flex-col gap-2">
      <canvas ref={ref} role="img" aria-label={`Textura: ${label}`} className="pixelated rounded-field" style={{ width: cw * 2, height: ch * 2 }} />
      <figcaption className="text-[13px] text-ink-2">{label}</figcaption>
    </figure>
  )
}

const block = (x: number, y: number) => (x % 18 === 0 || y % 14 === 0 ? ROAD : x % 18 > 2 && x % 18 < 16 && y % 14 > 2 && y % 14 < 12 && (x % 18 < 8 || x % 18 > 10) ? BUILDING : ZONE)
const textures: [string, (x: number, y: number) => number][] = [
  ['Quadras, prédios e ruas', block],
  ['Rua larga', (x, y) => (Math.abs(y - 22 - Math.round(x / 9)) < 3 ? ROAD : block(x, y))],
  ['Avenida', (x, y) => (Math.abs(y - 22 + Math.round(x / 12)) < 3 ? MAJOR : block(x, y))],
  ['Água', (x, y) => (y > 14 + 5 * Math.sin(x / 9) ? WATER : ZONE)],
  ['Praça e área verde', (x, y) => (Math.hypot(x - 32, (y - 22) * 1.2) < 17 ? GREEN : block(x, y))],
  ['Areia', (x, y) => (x > 46 + 3 * Math.sin(y / 6) ? WATER : x > 30 + 3 * Math.sin(y / 6) ? BEACH : ZONE)],
]

const icons: IconName[] = ['plus', 'close', 'check', 'arrowLeft', 'arrowRight', 'arrowUpRight', 'chevronDown', 'pin', 'map', 'list', 'grid', 'user', 'clock', 'camera', 'link', 'alert', 'logout']

const sketches: [SketchName, string][] = [
  ['horizonte', 'Fim da página'],
  ['arvore', 'Índice vazio'],
  ['ramo', 'Canto da folha de login'],
  ['praca', 'Praça sem foto'],
  ['jardim', 'Jardim sem foto'],
  ['canteiro', 'Canteiro sem foto'],
  ['muro', 'Muro sem foto'],
  ['fachada', 'Fachada sem foto'],
]

// A fonte enviada só aparece se estiver instalada no computador; medimos para saber
function useHasFont(family: string) {
  const [has, setHas] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    const measure = () => {
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx || !alive) return
      const w = (font: string) => { ctx.font = font; return ctx.measureText('MesterAGRQ').width }
      setHas(w(`80px "${family}", monospace`) !== w('80px monospace'))
    }
    // load() rejeita assim que uma das fontes declaradas falha (a local, por exemplo); `ready` espera as outras terminarem
    const settle = () => { document.fonts.ready.then(measure) }
    document.fonts.load(`80px "${family}"`, 'M').then(settle, settle)
    document.fonts.addEventListener('loadingdone', measure)
    return () => { alive = false; document.fonts.removeEventListener('loadingdone', measure) }
  }, [family])
  return has
}

// `screens`, `screensNote` e `appHref` existem para a prévia publicada fora do app (sem rotas): telas como imagem e sem link de volta
export function Showcase({ screens, screensNote, appHref = '#' }: { screens?: Screen[]; screensNote?: string; appHref?: string | null }) {
  const toast = useToast()
  const [modal, setModal] = useState(false)
  const [status, setStatus] = useState<SpaceStatus>('com_proposta')
  const [view, setView] = useState<'espacos' | 'mapa'>('espacos')
  const hasAymeric = useHasFont('CS Aymeric Drawn')

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1240px] flex-col gap-24 px-4 pb-16 md:px-8">
      <header className="flex h-16 items-center gap-4">
        <Logo className="text-[22px]" />
        <p className="eyebrow max-sm:hidden">Design system <span aria-hidden>—</span> v0.7</p>
        {appHref != null && (
          <a href={appHref} className="ml-auto rounded-sm text-[14px] font-medium underline decoration-transparent underline-offset-4 hover:decoration-ink-1">
            <span aria-hidden className="text-ink-3">[ </span>abrir o app<span aria-hidden className="text-ink-3"> ]</span>
          </a>
        )}
      </header>

      {/* Abertura */}
      <div className="grid items-end gap-x-12 gap-y-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <p className="eyebrow">v0.7 <span aria-hidden>—</span> Grafite</p>
          <h1 className="text-[56px] sm:text-[80px] xl:text-[104px]">Grafite sobre papel.</h1>
          <p className="dropcap max-w-[46ch] text-[18px] leading-[1.5] text-ink-2">
            Uma só família sem serifa, tinta preta sobre papel cinza e uma única cor guardada para o que importa. A letra desenhada volta ao seu ofício de manuscrito: abre o texto e quase mais nada. Onde a tela ficaria vazia entra um desenho a lápis, e o mapa da cidade vira uma gravura de pixels.
          </p>
        </div>
        <PixelMap pins={pins} className="aspect-[4/3] rounded-sheet bg-paper-2" />
      </div>

      <Section n="01" title="Cor" lead="Tudo em cinza. O amarelo-esverdeado é a única cor e só entra como fundo, com texto preto por cima.">
        <Block label="Papel" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Swatch name="Papel" hex={PAPER} outline />
          <Swatch name="Papel 2" hex="#e2e2e2" />
          <Swatch name="Branco" hex="#ffffff" note="campos e cartões" />
          <Swatch name="Traço" hex="#cfcfcf" note="etapa com proposta" />
        </Block>
        <Block label="Tinta (contraste sobre o papel)" className="grid grid-cols-3 gap-3">
          <Swatch name="Tinta 1" hex="#111111" on="#ffffff" note={`texto e ações · ${contrast('#111111', PAPER)}`} />
          <Swatch name="Tinta 2" hex="#474747" on="#ffffff" note={`texto de apoio · ${contrast('#474747', PAPER)}`} />
          <Swatch name="Tinta 3" hex="#636363" on="#ffffff" note={`notas e rótulos · ${contrast('#636363', PAPER)}`} />
        </Block>
        <Block label="Destaque" className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Swatch name="Destaque" hex="#abab00" note={`texto preto por cima · ${contrast('#abab00', INK)}`} />
          <Swatch name="Destaque suave" hex="#dcdc8f" />
        </Block>
        <Block label="Onde o destaque aparece">
          <ol className="grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2">
            {[
              ['A ação principal da tela', <Button key="a" variant="accent" size="sm" icon="plus">Reportar espaço</Button>],
              ['O espaço que foi adotado', <StatusTag key="b" status="adotado" />],
              ['A capitular iluminada', <span key="c" className="flex size-9 items-center justify-center rounded-md bg-accent font-deco text-[28px] leading-none">M</span>],
              ['A confirmação e a seleção de texto', <span key="d" className="mark text-[14px] font-medium">Reporte enviado</span>],
            ].map(([text, sample], i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2">
                <span className="text-ink-3 tabular-nums">({i + 1})</span>
                <span>{text}</span>
                {sample}
              </li>
            ))}
          </ol>
        </Block>
      </Section>

      <Section n="02" title="Tipografia" lead="Inter para tudo, do título à nota. A fonte desenhada é ornamento: capitular, monograma da marca e nada de texto corrido.">
        <Block label="Inter Variable" className="flex flex-col gap-5">
          {[
            ['Título de página · 64 / 1,02 · peso 500', <span key="1" className="block text-[44px] leading-[1.02] font-medium tracking-[-0.03em] sm:text-[64px]">Espaços da cidade</span>],
            ['Título · 30', <span key="2" className="block text-[30px] leading-[1.05] font-medium tracking-[-0.03em]">Praça Maciel Pinheiro</span>],
            ['Corpo · 16 / 1,5', <span key="3" className="block max-w-[52ch]">Mato alto perto do coreto e dois bancos quebrados. As crianças da escola ao lado usam a praça todo fim de tarde.</span>],
            ['Nota · 13', <span key="4" className="block text-[13px] text-ink-3">Seu Antônio · 03—10—2026</span>],
            ['Rótulo · 11, caixa alta', <span key="5" className="eyebrow block">O que está acontecendo</span>],
          ].map(([label, sample], i) => (
            <div key={i} className="grid gap-x-6 gap-y-1 sm:grid-cols-[200px_1fr] sm:items-baseline">
              <span className="text-[12px] text-ink-3">{label}</span>
              {sample}
            </div>
          ))}
        </Block>

        <Block label="Fonte decorativa" className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-card bg-white p-6">
            <p className="text-[88px] leading-none" style={{ fontFamily: '"CS Aymeric Drawn", "Almendra Display", serif' }}>A M R</p>
            <div>
              <p className="font-medium">CS Aymeric Drawn</p>
              <p className="text-[13px] text-ink-3">
                {hasAymeric === false
                  ? 'A fonte que você enviou. Não está instalada neste computador, então a amostra acima usa a alternativa livre.'
                  : 'A fonte que você enviou. Versão demo: só A–Z, sem acentos nem números.'}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-card bg-white p-6">
            <p className="text-[88px] leading-none" style={{ fontFamily: '"Almendra Display", serif' }}>A M R</p>
            <div>
              <p className="font-medium">Almendra Display</p>
              <p className="text-[13px] text-ink-3">Alternativa livre (OFL), com acentos. É a que vai no repositório e aparece para quem não tem a outra instalada.</p>
            </div>
          </div>
        </Block>

        <Block label="Como ela entra no texto" className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          <p className="dropcap text-[17px] leading-[1.5]">Capitular simples, na abertura de um texto longo. A primeira letra ocupa três linhas e o resto segue na sans, como nos livros antigos.</p>
          <p className="dropcap dropcap-accent text-[17px] leading-[1.5]">Mato alto perto do coreto: a capitular iluminada abre o primeiro relato de cada espaço, sobre um bloco na cor de destaque.</p>
          <ol className="flex flex-col gap-2 text-[15px]">
            {['Listas longas ganham número entre parênteses.', 'Como nas cartas e nos livros antigos.', 'Sem marcadores, sem linhas divisórias.'].map((t, i) => (
              <li key={t} className="grid grid-cols-[2rem_1fr]"><span className="text-ink-3 tabular-nums">({i + 1})</span>{t}</li>
            ))}
          </ol>
          <div className="flex flex-col items-start gap-3 text-[15px]">
            <Button variant="link">link entre colchetes</Button>
            <p><span className="eyebrow mr-3">Desde</span><span className="font-medium tabular-nums">03—10—2026</span></p>
            <p>Marca-texto para <span className="mark">um número ou palavra</span> que importa.</p>
          </div>
        </Block>
      </Section>

      <Section n="03" title="Componentes" lead="Pílulas pretas, botões redondos e campos brancos sem borda. O foco do teclado é sempre um contorno preto de 2 px.">
        <Block label="Botões" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button>Reforçar reporte</Button>
            <Button variant="secondary">Entrar</Button>
            <Button variant="accent" iconRight="arrowRight">Enviar reporte</Button>
            <Button variant="ghost" icon="arrowLeft">Espaços</Button>
            <Button variant="link">copiar link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg">Grande · 52</Button>
            <Button>Médio · 44</Button>
            <Button size="sm">Pequeno · 36</Button>
            <Button loading>Enviando</Button>
            <Button disabled>Desativado</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <IconButton label="Reportar espaço" icon="plus" variant="accent" size="lg" />
            <IconButton label="Mapa" icon="map" size="lg" />
            <IconButton label="Fechar" icon="close" variant="secondary" />
            <IconButton label="Lista" icon="list" variant="secondary" />
            <IconButton label="Voltar" icon="arrowLeft" variant="ghost" size="sm" />
          </div>
        </Block>

        <Block label="Alternador" className="flex flex-wrap items-center gap-3">
          <Segmented label="O que ver" size="lg" value={view} onChange={setView} options={[{ value: 'espacos', label: 'Espaços' }, { value: 'mapa', label: 'Mapa' }]} />
          <Segmented label="O que ver (médio)" value={view} onChange={setView} options={[{ value: 'espacos', label: 'Espaços' }, { value: 'mapa', label: 'Mapa' }]} />
          <Segmented label="O que ver (pequeno)" size="sm" value={view} onChange={setView} options={[{ value: 'espacos', label: 'pixels' }, { value: 'mapa', label: 'ruas' }]} />
        </Block>

        <Block label="Campos" className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <Field label="Nome do espaço"><Input placeholder="Ex.: Praça da Rua do Sol" /></Field>
          <Field label="Tipo">
            <Select defaultValue="praca">
              <option value="praca">Praça</option>
              <option value="canteiro">Canteiro</option>
              <option value="muro">Muro</option>
            </Select>
          </Field>
          <Field label="O que está acontecendo?" hint="Entre 10 e 2000 caracteres."><Textarea rows={3} placeholder="Lixo, mato alto, pichação..." /></Field>
          <div className="flex flex-col gap-5">
            <Field label="Email" error="Este email não parece válido."><Input type="email" defaultValue="ana@exemplo" /></Field>
            <Checkbox defaultChecked label="É um espaço público" description="Praça, calçada, canteiro..." />
          </div>
        </Block>

        <Block label="Etapas" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2">
            {statuses.map((s) => <StatusTag key={s} status={s} />)}
            <span className="flex flex-wrap items-center gap-2 rounded-[20px] bg-white px-3 py-2 sm:ml-2">
              {statuses.map((s) => <StatusTag key={s} status={s} on="white" />)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-ink-2">
            {statuses.map((s) => <span key={s} className="flex items-center gap-2"><StatusMeter status={s} />{statusLabel[s]}</span>)}
          </div>
          <div className="flex max-w-[520px] flex-col gap-4">
            <StatusSteps status={status} />
            <Segmented label="Etapa de exemplo" size="sm" className="self-start max-sm:hidden" value={status} onChange={setStatus} options={statuses.map((s) => ({ value: s, label: statusLabel[s] }))} />
          </div>
        </Block>

        <Block label="Avisos e folha" className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => toast('Reporte enviado, obrigado')}>Aviso de sucesso</Button>
          <Button variant="secondary" onClick={() => toast('Link copiado', 'info')}>Aviso neutro</Button>
          <Button variant="secondary" onClick={() => toast('Não deu para enviar. Tente de novo.', 'error')}>Aviso de erro</Button>
          <Button onClick={() => setModal(true)}>Abrir folha</Button>
          <Modal open={modal} onClose={() => setModal(false)} title="Entrar">
            <Sketch name="ramo" className="absolute top-3 right-16 h-14 opacity-70" />
            <div className="flex flex-col gap-4">
              <Field label="Email"><Input type="email" autoComplete="email" /></Field>
              <Field label="Senha"><Input type="password" autoComplete="current-password" /></Field>
              <Button size="lg" block className="mt-1" onClick={() => setModal(false)}>Entrar</Button>
            </div>
          </Modal>
        </Block>

        <Block label="Ícones" className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
          {icons.map((name) => (
            <div key={name} className="flex flex-col items-center gap-2 rounded-field bg-white px-2 py-4">
              <Icon name={name} size={22} />
              <span className="text-[11px] text-ink-3">{name}</span>
            </div>
          ))}
        </Block>
      </Section>

      <Section n="04" title="Mapa" lead="No lugar do ASCII, pixels densos: cada célula de 2 px ganha um tom ou uma textura conforme o que existe ali. Os nomes das ruas vêm por cima, em texto de verdade.">
        <PixelMap pins={pins} className="aspect-[4/3] rounded-sheet bg-paper-2 sm:aspect-[16/9]" />
        <Block label="Texturas" className="grid grid-cols-[repeat(auto-fill,128px)] gap-x-4 gap-y-5">
          {textures.map(([label, make]) => <Texture key={label} label={label} make={make} />)}
        </Block>
        <Block label="Pinos" className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-ink-2">
          {statuses.map((s, i) => <span key={s} className="flex items-center gap-2"><span className={cn('map-pin', `s-${s}`)}>{String(i + 1).padStart(2, '0')}</span>{statusLabel[s]}</span>)}
          <span className="flex items-center gap-3 pl-1"><span className="map-pin is-selected">05</span>Selecionado</span>
          <span className="flex items-center gap-2"><span className="map-pin is-draft">+</span>Novo ponto</span>
        </Block>
        <p className="max-w-[60ch] text-[15px] text-ink-2">
          No app, os tiles do OpenStreetMap passam por esse mesmo filtro no navegador. Quem precisa achar uma rua com calma troca para o mapa comum, em cinza, no alternador <span className="font-medium text-ink-1">pixels | ruas</span>.
        </p>
      </Section>

      <Section n="05" title="Ilustrações" lead="Desenhos a lápis para os lugares que ficariam mortos: índice vazio, espaço sem foto, canto de uma folha, fim de página.">
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3">
          {sketches.map(([name, where]) => (
            <figure key={name} className={cn('flex flex-col gap-2.5', name === 'horizonte' && 'col-span-2')}>
              <div className={cn('flex items-end justify-center overflow-hidden rounded-card bg-white px-5 pt-8 pb-4', name === 'horizonte' ? 'aspect-[8/3]' : 'aspect-[4/3]')}>
                <Sketch name={name} className="max-h-full max-w-full" />
              </div>
              <figcaption className="flex flex-col px-1">
                <span className="text-[15px] leading-tight font-medium">{name}</span>
                <span className="text-[13px] text-ink-3">{where}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="max-w-[60ch] text-[15px] text-ink-2">
          São gerados por código (<span className="font-medium text-ink-1">scripts/sketch.mjs</span>) e salvos como SVG. Dá para trocar qualquer um por um desenho feito à mão sem mexer nas telas.
        </p>
      </Section>

      {screens && screens.length > 0 && (
        <Section n="06" title="Telas" lead={<>As telas do app com o sistema aplicado, no desktop e no celular. {screensNote}</>}>
          <div className="flex flex-col gap-8">
            {screens.filter((s) => !s.mobile).map((s) => (
              <figure key={s.label} className="flex flex-col gap-2.5">
                <img src={s.src} alt={`Tela: ${s.label}`} className="aspect-[16/10] w-full rounded-card bg-white object-cover" />
                <figcaption className="px-1 text-[13px] text-ink-3">{s.label}</figcaption>
              </figure>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
            {screens.filter((s) => s.mobile).map((s) => (
              <figure key={s.label} className="flex flex-col gap-2.5">
                <img src={s.src} alt={`Tela no celular: ${s.label}`} className="aspect-[390/844] w-full rounded-card bg-white object-cover" />
                <figcaption className="px-1 text-[13px] text-ink-3">{s.label}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      <footer className="flex flex-col gap-4">
        <Sketch name="horizonte" className="w-full max-w-[720px] self-center opacity-80" />
        <p className="flex flex-wrap justify-between gap-2 text-[13px] text-ink-3">
          <span>Mester, design system v0.7.</span>
          <span>Inter · Almendra Display · mapa © OpenStreetMap</span>
        </p>
      </footer>
    </div>
  )
}
