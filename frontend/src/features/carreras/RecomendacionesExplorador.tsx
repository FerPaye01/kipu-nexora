import { useId, useRef, useState } from 'react'
import { Card } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, Compass } from 'lucide-react'
import { dato, type RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { CarreraImagen } from '@/features/orientation/ui/CarreraImagen'
import { duracion, pensionReferencial, procedencia } from './model/presentacion'
import { DetalleCarrera } from './ui/DetalleCarrera'
import { ComparadorCarreras } from './ui/ComparadorCarreras'

export type RecomendacionesExploradorProps = {
  recomendaciones: readonly RecomendacionVista[]
  disabled?: boolean
}

/** Reinicia selección si cambia el conjunto/orden de alternativas; valores actualizados se leen de las props. */
export function RecomendacionesExplorador(props: RecomendacionesExploradorProps) {
  return <Explorador key={JSON.stringify(props.recomendaciones.map(r => r.id))} {...props} />
}

function Explorador({ recomendaciones, disabled = false }: RecomendacionesExploradorProps) {
  const [ids, setIds] = useState<string[]>([])
  const id = useId()
  const reduce = useReducedMotion()
  const checks = useRef(new Map<string, HTMLInputElement>())
  const seleccionadas = recomendaciones.filter(r => ids.includes(r.id))
  const duplicadas = new Set(recomendaciones.map(r => r.id)).size !== recomendaciones.length
  function quitar(careerId: string) {
    if (disabled) return
    setIds(prev => prev.filter(item => item !== careerId))
    // El botón de la tabla puede desaparecer al quedar una selección: volver a un control estable.
    checks.current.get(careerId)?.focus()
  }
  if (!recomendaciones.length || duplicadas) return <p role="status" className="rounded-xl border border-border bg-surface p-5 text-foreground">
    {!recomendaciones.length ? 'Todavía no hay alternativas para explorar.' : 'No podemos comparar alternativas repetidas. Espera recomendaciones distintas.'}
  </p>
  return <section aria-labelledby={id} className="min-w-0 space-y-6 text-foreground">
    <header className="space-y-3">
      <h3 id={id} className="flex items-center gap-2 font-display text-xl font-bold"><Compass aria-hidden="true" className="size-6 text-primary" />Explora a tu ritmo</h3>
      <p className="text-muted">Abre cada carrera para conocer sus detalles. Elige dos o tres para compararlas; no necesitas decidir ahora.</p>
      <p role="status" aria-live="polite" aria-atomic="true" className="text-sm font-medium text-primary">{ids.length} de 3 alternativas seleccionadas{ids.length === 3 ? '. Quita una para elegir otra.' : '.'}</p>
    </header>
    <fieldset className="min-w-0">
      <legend className="sr-only">Selecciona hasta tres carreras para comparar</legend>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {recomendaciones.map(r => {
          const checked = ids.includes(r.id)
          return <motion.div key={r.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="min-w-0">
            <Card className={`h-full overflow-hidden rounded-xl border bg-surface text-foreground shadow-soft ${checked ? 'border-primary' : 'border-border'}`}>
              <CarreraImagen careerId={r.id} className="w-full" />
              <Card.Header className="space-y-2 px-5 pt-4">
                <p className="text-sm text-muted">{dato(r.tipo)} · {dato(r.area)}</p>
                <h4 className="break-words font-display text-xl font-bold">{dato(r.nombre)}</h4>
              </Card.Header>
              <Card.Content className="space-y-4 break-words px-5">
                <p className="rounded-lg bg-secondary p-4 text-sm leading-relaxed text-secondary-foreground"><span className="mb-1 block font-semibold">Por qué aparece entre tus opciones</span>{dato(r.razon)}</p>
                <dl className="space-y-2 text-sm"><div><dt className="text-muted">Duración</dt><dd>{duracion(r)}</dd></div><div><dt className="text-muted">Pensión referencial</dt><dd>{pensionReferencial(r)}</dd></div></dl>
                <p className="text-xs text-muted">Fuente: {procedencia(r)}</p>
              </Card.Content>
              <Card.Footer className="mt-auto flex flex-col items-stretch gap-3 px-5 pb-5">
                <DetalleCarrera carrera={r} disabled={disabled} />
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border-strong px-3 py-2 text-sm focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-primary has-disabled:cursor-not-allowed has-disabled:opacity-60">
                  <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={checked}
                    ref={node => { if (node) checks.current.set(r.id, node); else checks.current.delete(r.id) }}
                    disabled={disabled || (!checked && ids.length === 3)} aria-label={`Comparar ${dato(r.nombre)}`}
                    onChange={() => setIds(prev => prev.includes(r.id) ? prev.filter(item => item !== r.id) : prev.length < 3 ? [...prev, r.id] : prev)} />
                  <span>{checked ? 'En tu comparación' : 'Añadir a comparación'}</span>{checked && <Check aria-hidden="true" className="ml-auto size-4 text-primary" />}
                </label>
              </Card.Footer>
            </Card>
          </motion.div>
        })}
      </div>
    </fieldset>
    <ComparadorCarreras carreras={seleccionadas} onQuitar={quitar} disabled={disabled} />
  </section>
}

export default RecomendacionesExplorador
