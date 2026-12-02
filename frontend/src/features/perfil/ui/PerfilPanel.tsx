import { useId } from 'react'
import { ShieldCheck } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { construirMapa, estadoPerfil, resumenDeclarativo } from '../model/mapa'
import type { DeclaracionVista, PerfilVista } from '../model/perfil'
import { MapaAutoconocimiento } from './MapaAutoconocimiento'
import type { RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { SeccionNotas } from './SeccionNotas'
import { SeccionPresupuesto } from './SeccionPresupuesto'

type Props = {
  perfil: PerfilVista | null
  declaraciones: DeclaracionVista[]
  /** Alternativas VÁLIDAS del turno (para V2). Sin ellas no se compara el presupuesto. */
  recomendaciones?: readonly RecomendacionVista[] | null
}

/**
 * Perfil vocacional (05.2): cabecera NEXI, resumen declarativo, mapa de autoconocimiento y notas con letras.
 * No muestra edad, grado, ciudad ni textos libres; no calcula puntajes ni infiere capacidades.
 */
export default function PerfilPanel({ perfil, declaraciones, recomendaciones }: Props) {
  const tituloId = useId()
  const estado = estadoPerfil(perfil, declaraciones)
  const resumen = resumenDeclarativo(perfil, declaraciones)
  return (
    <section aria-labelledby={tituloId} data-estado-perfil={estado} className="space-y-8 text-foreground">
      <header className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <NexiAvatar state="acompañamiento" caption={false} />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={tituloId} className="text-2xl font-bold">Tu perfil</h2>
            {estado === 'parcial' && <span className="rounded-full border border-border-strong px-2.5 py-0.5 text-xs font-semibold">Perfil en construcción</span>}
          </div>
          <p className="leading-relaxed">Esto es lo que compartiste. No es una evaluación: puedes revisarlo y conversarlo en familia.</p>
        </div>
      </header>

      {estado === 'ausente' ? (
        <p role="status" className="rounded-xl border border-border bg-surface p-5">Todavía no tenemos información para tu perfil.</p>
      ) : (
        <>
          {resumen.length > 0 && (
            <section aria-labelledby="resumen-titulo" className="rounded-xl bg-secondary p-5 text-secondary-foreground">
              <h3 id="resumen-titulo" className="font-semibold">En resumen</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">{resumen.map(f => <li key={f}>{f}</li>)}</ul>
            </section>
          )}
          <MapaAutoconocimiento mapa={construirMapa(perfil, declaraciones)} />
          {perfil
            ? <SeccionNotas notas={perfil.notas} />
            : <p className="text-sm text-muted">Todavía no compartiste tus notas.</p>}
          {perfil?.presupuestoMensual != null && recomendaciones?.length
            ? <SeccionPresupuesto presupuesto={perfil.presupuestoMensual} recomendaciones={recomendaciones} /> : null}
          {perfil?.presupuestoMensual === 0 && (
            <p className="text-sm text-muted">El presupuesto de referencia figura como S/ 0: puede indicar una opción pública o con beca, o que aún no lo sabes. Confírmalo en familia.</p>
          )}
        </>
      )}
      <p className="flex items-start gap-2 text-xs text-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        No mostramos tu edad, grado, ciudad ni textos libres. Nada de esto se guarda.
      </p>
    </section>
  )
}
