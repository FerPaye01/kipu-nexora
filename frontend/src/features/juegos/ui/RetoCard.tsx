import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Clock } from 'lucide-react'
import type { RetoMeta } from '../tipos'
import { RetoArte } from './RetoArte'

/** Tarjeta del selector: abre el detalle del reto. Un reto pendiente se puede ver, no iniciar. */
export function RetoCard({ reto, onElegir }: { reto: RetoMeta; onElegir: () => void }) {
  const reduce = useReducedMotion()
  const pendiente = reto.estado === 'pendiente'
  return (
    <motion.article whileHover={reduce ? undefined : { y: -4 }} transition={{ duration: 0.15 }}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
      <RetoArte reto={reto} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">{reto.tipoTarea}</span>
          <span className="inline-flex items-center gap-1 text-muted"><Clock aria-hidden="true" className="size-3.5" /> aprox. {reto.duracionMin} min</span>
          {pendiente && <span className="rounded-full border border-dashed border-border-strong px-2.5 py-1 text-muted">Pendiente · {reto.subfase}</span>}
        </div>
        <h3 className="text-xl font-bold">{reto.titulo}</h3>
        <p className="flex-1 text-sm leading-relaxed text-muted">{reto.descripcion}</p>
        <button type="button" onClick={onElegir}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-border-strong px-5 text-sm font-semibold transition-colors hover:bg-secondary">
          {pendiente ? 'Ver detalles' : 'Elegir'} <ArrowRight aria-hidden="true" className="size-4" />
          <span className="sr-only">: {reto.titulo}</span>
        </button>
      </div>
    </motion.article>
  )
}
