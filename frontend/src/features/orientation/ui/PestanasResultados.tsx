import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ListChecks, UserRound, UsersRound } from 'lucide-react'

export type Pestana = 'opciones' | 'perfil' | 'familia'
const PESTANAS: { id: Pestana; etiqueta: string; icono: typeof ListChecks }[] = [
  { id: 'opciones', etiqueta: 'Tus opciones', icono: ListChecks },
  { id: 'perfil', etiqueta: 'Tu perfil', icono: UserRound },
  { id: 'familia', etiqueta: 'Para tu familia', icono: UsersRound },
]

type Props = { activa: Pestana; onCambiar: (p: Pestana) => void; paneles: Record<Pestana, ReactNode> }

/**
 * Pestañas ARIA (tablist/tab/tabpanel) con foco itinerante: flechas, Inicio y Fin.
 * Los paneles inactivos se OCULTAN (`hidden`) sin desmontarse, para conservar recomendaciones, retos y feedback.
 */
export function PestanasResultados({ activa, onCambiar, paneles }: Props) {
  const base = useId()
  const reduce = useReducedMotion()
  const refs = useRef<Partial<Record<Pestana, HTMLButtonElement | null>>>({})
  const mover = (destino: Pestana) => { onCambiar(destino); refs.current[destino]?.focus() }
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = PESTANAS.length
    const destino = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
    if (destino === null) return
    e.preventDefault()
    mover(PESTANAS[destino]!.id)
  }
  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Resultados de tu orientación" className="inline-flex max-w-full flex-wrap gap-1 rounded-3xl border border-border bg-surface p-1 sm:rounded-full">
        {PESTANAS.map(({ id, etiqueta, icono: Icono }, i) => {
          const sel = activa === id
          return (
            <button key={id} type="button" role="tab" id={`${base}-tab-${id}`} aria-selected={sel} aria-controls={`${base}-panel-${id}`}
              tabIndex={sel ? 0 : -1} ref={el => { refs.current[id] = el }} onClick={() => onCambiar(id)} onKeyDown={e => onKey(e, i)}
              className={'relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ' + (sel ? 'text-primary-foreground' : 'text-foreground hover:bg-secondary')}>
              {sel && <motion.span layoutId={`${base}-indicador`} aria-hidden="true" className="absolute inset-0 rounded-full bg-primary"
                transition={{ duration: reduce ? 0 : 0.2 }} />}
              <Icono aria-hidden="true" className="relative size-4" /><span className="relative">{etiqueta}</span>
            </button>
          )
        })}
      </div>
      {PESTANAS.map(({ id }) => (
        <div key={id} role="tabpanel" id={`${base}-panel-${id}`} aria-labelledby={`${base}-tab-${id}`} hidden={activa !== id} tabIndex={0}
          className="outline-none focus-visible:ring-2 focus-visible:ring-primary">
          {paneles[id]}
        </div>
      ))}
    </div>
  )
}
