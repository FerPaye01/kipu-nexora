import { numeroValido, type RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { CURSOS, type NotaLetra, type PerfilVista } from './perfil'

/** V1 · Notas autodeclaradas: solo letras (sin conversión numérica, sin promedios). */
export type PuntoNota = { curso: string; letra: NotaLetra }
export function notasParaGrafico(notas: PerfilVista['notas']) {
  const puntos: PuntoNota[] = []
  const noCompartidas: string[] = []
  for (const c of CURSOS) {
    const letra = notas[c.codigo]
    if (letra) puntos.push({ curso: c.etiqueta, letra })
    else noCompartidas.push(c.etiqueta)
  }
  return { puntos, noCompartidas }
}

/**
 * V2 · Presupuesto frente a pensión referencial. Ambos importes son mensuales y en soles
 * (`presupuesto_mensual_soles` y `pension_*_soles`). Solo se comparan rangos válidos; no se infiere asequibilidad.
 */
export type RangoPension = { careerId: string; nombre: string; min: number; max: number; fuente: string }
export type PensionNoDisponible = { careerId: string; nombre: string; motivo: 'ausente' | 'inconsistente' }

export function rangosPension(recomendaciones: readonly RecomendacionVista[]) {
  const validos: RangoPension[] = []
  const noDisponibles: PensionNoDisponible[] = []
  for (const r of recomendaciones) {
    const nombre = r.nombre?.trim() || 'Dato no disponible'
    if (!numeroValido(r.pensionMin) || !numeroValido(r.pensionMax)) noDisponibles.push({ careerId: r.id, nombre, motivo: 'ausente' })
    else if (r.pensionMin > r.pensionMax) noDisponibles.push({ careerId: r.id, nombre, motivo: 'inconsistente' })
    else validos.push({ careerId: r.id, nombre, min: r.pensionMin, max: r.pensionMax, fuente: r.fuente?.trim() || 'Dato no disponible' })
  }
  return { validos, noDisponibles }
}

export const soles = (n: number) => `S/ ${n.toLocaleString('es-PE')}`
