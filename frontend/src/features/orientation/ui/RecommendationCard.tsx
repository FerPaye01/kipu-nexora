import { useId } from 'react'
import { Card } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { Clock, Wallet, BookOpen, BriefcaseBusiness, Sparkles } from 'lucide-react'
import { dato, estadosEconomicos, numeroValido, type RecomendacionVista } from '../model/recomendacion'
import { CarreraImagen } from './CarreraImagen'

function Lista({ items }: { items?: string[] | null }) {
  return items?.length ? <ul className="list-disc space-y-1 pl-5">{items.map((item, index) => <li key={index}>{dato(item)}</li>)}</ul> : <p>Dato no disponible</p>
}
export function RecommendationCard({ recomendacion: r }: { recomendacion: RecomendacionVista }) {
  const id = useId()
  const reduce = useReducedMotion()
  const min = numeroValido(r.pensionMin)
  const max = numeroValido(r.pensionMax)
  const inconsistent = min && max && r.pensionMin! > r.pensionMax!
  const money = (value: number) => 'S/ ' + value.toLocaleString('es-PE')
  const incomplete = !r.fuente?.trim() || !r.razon?.trim() || !r.estadoEconomico || !(r.estadoEconomico in estadosEconomicos)
  return (
    <motion.article aria-labelledby={id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.25 }} className="min-w-0">
      <Card className="h-full min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-5 text-foreground shadow-soft sm:p-8">
        {/* Cabecera visual decorativa por career_id (04.5.4); la jerarquía de texto no cambia. */}
        <CarreraImagen key={r.id} careerId={r.id} className="-mx-5 -mt-5 mb-1 w-[calc(100%+2.5rem)] max-w-none sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]" />
        <Card.Header className="space-y-3">
          <p className="text-sm text-muted">{dato(r.tipo)} · {dato(r.area)}</p>
          <h2 id={id} className="font-display text-2xl font-bold break-words">{dato(r.nombre)}</h2>
          {incomplete && <p className="text-sm font-medium text-danger">Información incompleta</p>}
        </Card.Header>
        <Card.Content className="space-y-6 break-words">
          <section className="rounded-lg bg-secondary p-5 text-secondary-foreground">
            <h3 className="mb-3 flex items-start gap-2 font-semibold"><Sparkles aria-hidden="true" className="size-5 shrink-0" />Por qué aparece entre tus opciones</h3>
            <p className="leading-relaxed">{dato(r.razon)}</p>
            <h3 className="mt-4 mb-2 text-sm font-semibold">Afinidades descritas</h3>
            <Lista items={r.afinidades} />
          </section>
          <div className="grid gap-6 sm:grid-cols-2">
            <section><h3 className="mb-2 flex items-center gap-2 font-semibold"><Clock aria-hidden="true" className="size-5" />Duración</h3><p>{numeroValido(r.duracionAnios) && r.duracionAnios > 0 ? r.duracionAnios + (r.duracionAnios === 1 ? ' año' : ' años') : 'Dato no disponible'}</p></section>
            <section><h3 className="mb-2 flex items-center gap-2 font-semibold"><BookOpen aria-hidden="true" className="size-5" />Requisitos</h3><p>{dato(r.familia?.requisitos)}</p></section>
            <section className="sm:col-span-2"><h3 className="mb-2 flex items-center gap-2 font-semibold"><Wallet aria-hidden="true" className="size-5" />Pensión referencial</h3>
              {inconsistent ? <p>Dato no disponible: rango inconsistente.</p> : <dl className="grid gap-2 sm:grid-cols-2"><div><dt className="text-sm text-muted">Mínima</dt><dd>{min ? money(r.pensionMin!) : 'Dato no disponible'}</dd></div><div><dt className="text-sm text-muted">Máxima</dt><dd>{max ? money(r.pensionMax!) : 'Dato no disponible'}</dd></div></dl>}
              <p className="mt-3 font-medium">{r.estadoEconomico && estadosEconomicos[r.estadoEconomico] || 'Estado económico no disponible'}</p>
              <p className="mt-2">{dato(r.viabilidad)}</p>
              <p className="mt-2 text-sm text-muted">Valores referenciales; no garantizan una beca ni el costo total.</p>
            </section>
            <section className="sm:col-span-2"><h3 className="mb-2 flex items-center gap-2 font-semibold"><BriefcaseBusiness aria-hidden="true" className="size-5" />Salidas laborales</h3><Lista items={r.familia?.salidas} /></section>
          </div>
          <details className="rounded-md border border-border-strong px-4">
            <summary className="min-h-11 cursor-pointer py-3 font-semibold">Información para conversar en familia</summary>
            <div className="space-y-3 pb-4">
              {!r.familia && <p>Resumen familiar: Dato no disponible</p>}
              <h3 className="font-semibold">Inversión estimada</h3><p>{dato(r.familia?.inversion)}</p>
              <h3 className="font-semibold">Consejo recibido</h3><p>{dato(r.familia?.consejo)}</p>
            </div>
          </details>
        </Card.Content>
        <Card.Footer className="mt-4 border-t border-border pt-4 text-sm text-muted">Fuente: {dato(r.fuente)}</Card.Footer>
      </Card>
    </motion.article>
  )
}
