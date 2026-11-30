import { CAREER_IDS, CARRERAS_VISUALES, resolverImagenCarrera, type ImagenCarrera } from '@/shared/assets/carreras/carrera-assets'
import { CarreraImagen } from '../ui/CarreraImagen'

/** Resolver que simula un error de carga (URL inexistente) para revisar el fallback genérico. */
const conError = (): ImagenCarrera => ({ estado: 'disponible', careerId: 'C27', src: '/no-existe.webp', area: 'Tecnología' })

/**
 * SOLO DESARROLLO: revisión de recursos visuales del manifiesto (04.5.4).
 * Muestra datos oficiales del catálogo (id, nombre, área); no son recomendaciones.
 */
export function GaleriaCarreras() {
  const disponibles = CAREER_IDS.filter(id => resolverImagenCarrera(id).estado === 'disponible').length
  return (
    <section aria-labelledby="galeria-titulo" className="space-y-6">
      <div>
        <h2 id="galeria-titulo" className="text-2xl font-bold">Recursos visuales de carreras</h2>
        <p className="mt-2 text-sm text-muted">{disponibles} de {CAREER_IDS.length} ilustraciones disponibles; el resto usa el fallback por área.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAREER_IDS.map(id => {
          const estado = resolverImagenCarrera(id).estado
          return (
            <li key={id} className="overflow-hidden rounded-xl border border-border bg-surface">
              <CarreraImagen key={id} careerId={id} />
              <div className="p-3 text-sm">
                <p className="font-semibold">{id} · {CARRERAS_VISUALES[id].nombre}</p>
                <p className="text-muted">{CARRERAS_VISUALES[id].area} · {estado === 'disponible' ? 'Disponible' : 'Pendiente (fallback por área)'}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <h3 className="text-lg font-semibold">Fallback genérico</h3>
      <ul className="grid gap-4 sm:grid-cols-2">
        <li className="overflow-hidden rounded-xl border border-border bg-surface">
          <CarreraImagen careerId="X00" />
          <p className="p-3 text-sm">Identificador fuera del catálogo (X00)</p>
        </li>
        <li className="overflow-hidden rounded-xl border border-border bg-surface">
          <CarreraImagen careerId="C27" resolver={conError} />
          <p className="p-3 text-sm">Error de carga simulado</p>
        </li>
      </ul>
    </section>
  )
}
