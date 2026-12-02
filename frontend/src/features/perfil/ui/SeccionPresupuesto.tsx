import { lazy } from 'react'
import type { RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { rangosPension, soles } from '../model/graficos'
import { ChartFrame } from './ChartFrame'

const PresupuestoChart = lazy(() => import('./charts/PresupuestoChart'))

/**
 * V2 · Presupuesto mensual frente a pensión mensual referencial (ambos en soles).
 * Muestra origen y datos no disponibles; no indica si la alternativa es asequible.
 */
export function SeccionPresupuesto({ presupuesto, recomendaciones }: { presupuesto: number; recomendaciones: readonly RecomendacionVista[] }) {
  const { validos, noDisponibles } = rangosPension(recomendaciones)
  const tabla = (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-left text-sm">
        <caption className="sr-only">Pensión mensual referencial por alternativa y presupuesto mensual de referencia ({soles(presupuesto)})</caption>
        <thead><tr className="text-muted">
          <th scope="col" className="py-2">Alternativa</th><th scope="col">Pensión mínima</th><th scope="col">Pensión máxima</th><th scope="col">Origen</th>
        </tr></thead>
        <tbody>
          {validos.map(r => (
            <tr key={r.careerId} className="border-t border-border">
              <th scope="row" className="py-2 font-medium">{r.nombre}</th><td>{soles(r.min)}</td><td>{soles(r.max)}</td><td>{r.fuente}</td>
            </tr>
          ))}
          {noDisponibles.map(r => (
            <tr key={r.careerId} className="border-t border-border">
              <th scope="row" className="py-2 font-medium">{r.nombre}</th>
              <td colSpan={3} className="text-muted">Dato no disponible{r.motivo === 'inconsistente' ? ': rango inconsistente' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <ChartFrame titulo="Presupuesto y pensiones referenciales" tabla={tabla}
      descripcion={<>Compara tu presupuesto mensual de referencia ({soles(presupuesto)}) con el rango de pensión mensual referencial de cada alternativa, en soles. Es solo una comparación: no indica si puedes pagarla. La beca o el costo total no están incluidos.</>}
      grafico={validos.length ? <PresupuestoChart rangos={validos} presupuesto={presupuesto} /> : <p className="text-sm text-muted">No hay rangos de pensión disponibles para comparar.</p>}
      pie={<div className="space-y-1 text-sm text-muted">
        {validos.length > 0 && <p>Origen: {[...new Set(validos.map(r => r.fuente))].join(', ')}.</p>}
        {noDisponibles.length > 0 && <p>Dato no disponible: {noDisponibles.map(r => r.nombre).join(', ')}.</p>}
      </div>} />
  )
}
