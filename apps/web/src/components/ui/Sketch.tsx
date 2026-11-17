import type { SpaceType } from '../../api'
import { cn } from './cn'
import arvore from '../../assets/sketch/arvore.svg'
import canteiro from '../../assets/sketch/canteiro.svg'
import fachada from '../../assets/sketch/fachada.svg'
import horizonte from '../../assets/sketch/horizonte.svg'
import jardim from '../../assets/sketch/jardim.svg'
import muro from '../../assets/sketch/muro.svg'
import praca from '../../assets/sketch/praca.svg'
import ramo from '../../assets/sketch/ramo.svg'

// Ilustrações a lápis (geradas por scripts/sketch.mjs) para os lugares vazios da interface
const src = { arvore, canteiro, fachada, horizonte, jardim, muro, praca, ramo }
export type SketchName = keyof typeof src

// Cada tipo de espaço tem o seu desenho
export const spaceSketch: Record<SpaceType, SketchName> = { praca: 'praca', muro: 'muro', canteiro: 'canteiro', fachada: 'fachada', jardim: 'jardim' }

export function Sketch({ name, className, alt = '' }: { name: SketchName; className?: string; alt?: string }) {
  return <img src={src[name]} alt={alt} draggable={false} className={cn('pointer-events-none select-none', className)} />
}

// Marca: o M como capitular, o resto na sans
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline font-medium tracking-[-0.03em]', className)}>
      <span aria-hidden className="mr-[0.04em] font-deco text-[1.5em] leading-[0.7] font-normal tracking-normal">M</span>
      <span aria-hidden>ester</span>
      <span className="sr-only">Mester</span>
    </span>
  )
}
