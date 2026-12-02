import type { ReactNode } from 'react'
import { dato, estadosEconomicos, type RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { SIN_DATO } from '../model/presentacion'

export function ListaDatos({ items }: { items?: readonly string[] | null }) {
  return items?.length ? <ul className="list-disc space-y-1 pl-5">{items.map((item, i) => <li key={i}>{dato(item)}</li>)}</ul> : <p>{SIN_DATO}</p>
}

export function Viabilidad({ carrera }: { carrera: RecomendacionVista }) {
  const estado = carrera.estadoEconomico
  return <div className="space-y-2">
    <p className="font-medium">{estado && Object.hasOwn(estadosEconomicos, estado) ? estadosEconomicos[estado] : 'Estado económico no disponible'}</p>
    <p>{dato(carrera.viabilidad)}</p>
  </div>
}

export function DatoCarrera({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-2 break-words"><dt className="text-sm font-semibold text-muted">{titulo}</dt><dd className="leading-relaxed">{children}</dd></div>
}

export const AVISO_ECONOMICO = 'Los montos son referenciales: no garantizan asequibilidad, becas ni el costo total de estudiar. Confirma los datos antes de tomar una decisión.'
