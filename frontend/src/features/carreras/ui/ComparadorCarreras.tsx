import { useId } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@heroui/react'
import { Columns3, X } from 'lucide-react'
import { dato, type RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { duracion, pensionReferencial, procedencia } from '../model/presentacion'
import { AVISO_ECONOMICO, ListaDatos, Viabilidad } from './DatosCarrera'

export type ComparadorCarrerasProps = {
  carreras: readonly RecomendacionVista[]
  onQuitar: (id: string) => void
  disabled?: boolean
}

const filas: { nombre: string; contenido: (r: RecomendacionVista) => ReactNode }[] = [
  { nombre: 'Duración', contenido: duracion },
  { nombre: 'Tipo de formación', contenido: r => dato(r.tipo) },
  { nombre: 'Pensión mensual referencial', contenido: pensionReferencial },
  { nombre: 'Viabilidad económica', contenido: r => <Viabilidad carrera={r} /> },
  { nombre: 'Afinidades detectadas', contenido: r => <ListaDatos items={r.afinidades} /> },
  { nombre: 'Requisitos', contenido: r => dato(r.familia?.requisitos) },
  { nombre: 'Salidas laborales', contenido: r => <ListaDatos items={r.familia?.salidas} /> },
  { nombre: 'Procedencia', contenido: procedencia },
]

/** Componente controlado; el padre selecciona entre dos y tres IDs únicos del turno vigente. */
export function ComparadorCarreras({ carreras, onQuitar, disabled = false }: ComparadorCarrerasProps) {
  const titulo = useId()
  const ayuda = useId()
  const valido = carreras.length >= 2 && carreras.length <= 3 && new Set(carreras.map(c => c.id)).size === carreras.length
  return <section aria-labelledby={titulo} className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-5 text-foreground shadow-soft sm:p-8">
    <h3 id={titulo} className="flex items-center gap-3 font-display text-xl font-bold"><Columns3 aria-hidden="true" className="size-6 shrink-0 text-primary" />Tus opciones, lado a lado</h3>
    <p className="text-sm text-muted">Compara lo que importa para ti. No hay una opción ganadora: tú decides qué camino seguir explorando.</p>
    {!valido ? <p role="status" className="rounded-lg bg-secondary p-5 text-secondary-foreground">{carreras.length < 2
      ? 'Selecciona dos o tres alternativas para ver sus diferencias.' : 'Elige entre dos y tres alternativas distintas para comparar.'}</p>
      : <>
        <p id={ayuda} className="text-sm text-muted">En pantallas pequeñas, desliza la tabla horizontalmente. Con teclado, enfoca la tabla y usa las flechas.</p>
        <div role="region" aria-label="Tabla comparativa de carreras" aria-describedby={ayuda} tabIndex={0}
          className="overflow-x-auto rounded-lg border border-border-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <table className="w-full min-w-[42rem] table-fixed border-collapse text-left text-sm">
            <caption className="sr-only">Comparación de {carreras.length} alternativas recomendadas, sin clasificación ni puntuaciones.</caption>
            <thead className="bg-secondary text-secondary-foreground"><tr>
              <th scope="col" className="w-36 p-4 align-top">Aspecto</th>
              {carreras.map(c => <th scope="col" key={c.id} className="min-w-48 p-4 align-top">
                <span className="block break-words font-display text-base">{dato(c.nombre)}</span>
                <Button variant="outline" size="sm" className="mt-3 min-h-11" isDisabled={disabled}
                  aria-label={`Quitar ${dato(c.nombre)} de la comparación`} onPress={() => onQuitar(c.id)}><X aria-hidden="true" className="size-4" />Quitar</Button>
              </th>)}
            </tr></thead>
            <tbody>{filas.map(f => <tr key={f.nombre} className="border-t border-border">
              <th scope="row" className="p-4 align-top font-semibold">{f.nombre}</th>
              {carreras.map(c => <td key={c.id} className="break-words border-l border-border p-4 align-top leading-relaxed">{f.contenido(c)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="text-sm text-muted">{AVISO_ECONOMICO}</p>
      </>}
  </section>
}
