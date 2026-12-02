import { motion, useReducedMotion } from 'motion/react'
import { Compass, Heart, MessageCircleQuestion, Star, type LucideIcon } from 'lucide-react'
import type { ItemMapa, MapaAutoconocimiento as Mapa } from '../model/mapa'

const CUADRANTES: { clave: keyof Mapa; titulo: string; descripcion: string; icono: LucideIcon; tono: string }[] = [
  { clave: 'fortalezas', titulo: 'Fortalezas', descripcion: 'Lo que dices que se te da bien', icono: Star, tono: 'bg-secondary text-secondary-foreground' },
  { clave: 'intereses', titulo: 'Intereses', descripcion: 'Lo que te gusta o te llama la atención', icono: Heart, tono: 'bg-brand-accent text-brand-accent-foreground' },
  { clave: 'prioridades', titulo: 'Prioridades', descripcion: 'Lo que elegiste en la orientación', icono: Compass, tono: 'bg-brand-accent text-brand-accent-foreground' },
  { clave: 'preocupaciones', titulo: 'Preocupaciones', descripcion: 'Lo que marcaste que te preocupa', icono: MessageCircleQuestion, tono: 'bg-secondary text-secondary-foreground' },
]
const ORIGEN: Record<ItemMapa['origen'], string> = { perfil: 'De tu perfil', sesion: 'De tus respuestas', experiencia: 'De tus retos' }

/** Origen REAL del cuadrante: se deriva de sus elementos (nunca de una suposición por cuadrante). */
const origenes = (items: ItemMapa[]) => [...new Set(items.map(i => i.origen))].map(o => ORIGEN[o])

/** «Mi mapa de autoconocimiento» (sustituye a la FODA). Solo información declarada y trazable. */
export function MapaAutoconocimiento({ mapa }: { mapa: Mapa }) {
  const reduce = useReducedMotion()
  return (
    <section aria-labelledby="mapa-titulo" className="space-y-4">
      <div>
        <h3 id="mapa-titulo" className="text-xl font-bold">Mi mapa de autoconocimiento</h3>
        <p className="mt-1 text-sm text-muted">Reúne lo que compartiste. No es una evaluación ni un diagnóstico.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {CUADRANTES.map(({ clave, titulo, descripcion, icono: Icono, tono }, i) => {
          const items = mapa[clave]
          return (
            <motion.li key={clave} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : i * 0.05 }}
              className="rounded-xl border border-border bg-surface p-5">
              <section aria-labelledby={`cuadrante-${clave}`} data-cuadrante={clave}>
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className={'flex size-10 shrink-0 items-center justify-center rounded-full ' + tono}><Icono className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <h4 id={`cuadrante-${clave}`} className="font-semibold">{titulo}</h4>
                    <p className="text-sm text-muted">{descripcion}</p>
                  </div>
                  {items.length > 0 && (
                    <p data-testid={`origen-${clave}`} className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
                      <span className="sr-only">Origen: </span>{origenes(items).join(' · ')}
                    </p>
                  )}
                </div>
                {items.length ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {items.map(item => item.contexto ? (
                      <li key={item.clave} className="w-full rounded-lg border border-border-strong px-3 py-2">
                        <span className="block font-semibold">{item.texto}</span>
                        <span className="mt-0.5 block text-xs text-muted"><span className="sr-only">Respuesta a la pregunta: </span>{item.contexto}</span>
                      </li>
                    ) : (
                      <li key={item.clave} className="rounded-full border border-border-strong px-3 py-1.5 text-sm">{item.texto}</li>
                    ))}
                  </ul>
                ) : <p className="mt-4 text-sm text-muted">Aún no lo compartiste.</p>}
              </section>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
