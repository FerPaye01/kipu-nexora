import { BookOpen, BriefcaseBusiness, Clock, MessageCircleHeart, Wallet } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { dato, estadosEconomicos, numeroValido, type RecomendacionVista } from '../model/recomendacion'
import { CarreraImagen } from './CarreraImagen'

/**
 * Modo Familia · MVP (04.4.7 / fase 07): resume para la familia los datos que ENTREGA el backend
 * (`resumen_familia`, duración, estado económico y `family_comparison_note`). No redacta ni calcula nada.
 */
export function FamiliaPanel({ recomendaciones, notaFamilia }: { recomendaciones: readonly RecomendacionVista[]; notaFamilia?: string | null }) {
  return (
    <section aria-labelledby="familia-titulo" className="space-y-6 text-foreground">
      <header className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <NexiAvatar state="acompañamiento" caption={false} />
        <div className="space-y-1">
          <h2 id="familia-titulo" className="text-2xl font-bold">Para conversar en familia</h2>
          <p className="leading-relaxed">Un resumen claro de cada alternativa para revisarlo juntos. Orienta, no decide: la elección es del estudiante.</p>
        </div>
      </header>

      {notaFamilia?.trim() && (
        <section aria-labelledby="nota-familia" className="rounded-xl bg-secondary p-5 text-secondary-foreground">
          <h3 id="nota-familia" className="flex items-center gap-2 font-semibold"><MessageCircleHeart aria-hidden="true" className="size-5" /> Lo que comparten y en qué difieren</h3>
          <p className="mt-2 leading-relaxed">{notaFamilia}</p>
        </section>
      )}

      <ul className="grid gap-5">
        {recomendaciones.map(r => (
          <li key={r.id} className="overflow-hidden rounded-xl border border-border bg-surface">
            <article aria-labelledby={`familia-${r.id}`}>
              <div className="grid sm:grid-cols-[14rem_1fr]">
                <CarreraImagen key={r.id} careerId={r.id} className="h-full sm:aspect-auto" />
                <div className="space-y-4 p-5">
                  <div>
                    <p className="text-sm text-muted">{dato(r.tipo)} · {dato(r.area)}</p>
                    <h3 id={`familia-${r.id}`} className="text-xl font-bold">{dato(r.nombre)}</h3>
                  </div>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div><dt className="flex items-center gap-2 text-sm font-semibold"><Clock aria-hidden="true" className="size-4" /> Duración</dt>
                      <dd>{numeroValido(r.duracionAnios) && r.duracionAnios > 0 ? `${r.duracionAnios} ${r.duracionAnios === 1 ? 'año' : 'años'}` : 'Dato no disponible'}</dd></div>
                    <div><dt className="flex items-center gap-2 text-sm font-semibold"><Wallet aria-hidden="true" className="size-4" /> Inversión estimada</dt>
                      <dd>{dato(r.familia?.inversion)}</dd>
                      <dd className="text-sm text-muted">{r.estadoEconomico ? estadosEconomicos[r.estadoEconomico] : 'Estado económico no disponible'}</dd></div>
                    <div className="sm:col-span-2"><dt className="flex items-center gap-2 text-sm font-semibold"><BookOpen aria-hidden="true" className="size-4" /> Requisitos</dt>
                      <dd>{dato(r.familia?.requisitos)}</dd></div>
                    <div className="sm:col-span-2"><dt className="flex items-center gap-2 text-sm font-semibold"><BriefcaseBusiness aria-hidden="true" className="size-4" /> Salidas laborales</dt>
                      <dd>{r.familia?.salidas?.length ? r.familia.salidas.join(' · ') : 'Dato no disponible'}</dd></div>
                  </dl>
                  {r.familia?.consejo?.trim() && <p className="rounded-lg border border-border bg-background p-3 text-sm"><strong>A tener en cuenta:</strong> {r.familia.consejo}</p>}
                  <p className="text-xs text-muted">Fuente: {dato(r.fuente)}. Valores referenciales; no garantizan una beca ni el costo total.</p>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
