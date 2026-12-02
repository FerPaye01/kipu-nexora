import { dato, numeroValido, type RecomendacionVista } from '@/features/orientation/model/recomendacion'

export const SIN_DATO = 'Dato no disponible'
const soles = (valor: number) => `S/ ${valor.toLocaleString('es-PE', { maximumFractionDigits: 20 })}`

/** Presentación exclusivamente: no completa rangos, suma costos ni estima asequibilidad. */
export function pensionReferencial(r: RecomendacionVista): string {
  const min = numeroValido(r.pensionMin) ? r.pensionMin : null
  const max = numeroValido(r.pensionMax) ? r.pensionMax : null
  if (min !== null && max !== null) {
    if (min > max) return 'Dato no disponible: rango inconsistente.'
    return `${soles(min)} – ${soles(max)} al mes`
  }
  if (min !== null) return `Mínima: ${soles(min)} al mes · máxima no disponible`
  if (max !== null) return `Máxima: ${soles(max)} al mes · mínima no disponible`
  return SIN_DATO
}

export function duracion(r: RecomendacionVista): string {
  return numeroValido(r.duracionAnios) && r.duracionAnios > 0
    ? `${r.duracionAnios} ${r.duracionAnios === 1 ? 'año' : 'años'}` : SIN_DATO
}

export function procedencia(r: RecomendacionVista): string {
  if (r.fuente === 'oficial_manantial') return 'Catálogo oficial Manantial (oficial_manantial)'
  if (r.fuente === 'ampliado_kipu') return 'Catálogo ampliado KIPU (ampliado_kipu)'
  return dato(r.fuente)
}
