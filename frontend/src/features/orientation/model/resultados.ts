import type { RecomendacionVista } from './recomendacion'
import { estadosEconomicos } from './recomendacion'
import type { TurnoVista } from './vista'

export type AvisoVista = { tipo: 'riesgo'; texto: string | null; lineas: { nombre: string; descripcion: string }[] }
export type IntegridadResultados = 'ausentes' | 'invalidos' | 'incompletos' | 'validos'
const texto = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

/** Integridad de presentación, no clasificación vocacional ni validación del catálogo (backend). */
export function integridadResultados(items: unknown): IntegridadResultados {
  if (items == null || (Array.isArray(items) && items.length === 0)) return 'ausentes'
  if (!Array.isArray(items)) return 'invalidos'
  if (items.some(r => !r || typeof r !== 'object' || !texto(r.id))) return 'invalidos'
  const optionalText = (v: unknown) => v == null || typeof v === 'string'
  const optionalNumber = (v: unknown) => v == null || typeof v === 'number'
  const optionalList = (v: unknown) => v == null || (Array.isArray(v) && v.every(optionalText))
  if (items.some(r => !['nombre', 'tipo', 'area', 'fuente', 'razon', 'viabilidad', 'estadoEconomico'].every(k => optionalText(r[k]))
    || !['duracionAnios', 'pensionMin', 'pensionMax'].every(k => optionalNumber(r[k])) || !optionalList(r.afinidades)
    || (r.familia != null && (typeof r.familia !== 'object' || Array.isArray(r.familia)
      || !['inversion', 'requisitos', 'consejo'].every(k => optionalText(r.familia[k])) || !optionalList(r.familia.salidas))))) return 'invalidos'
  if (new Set(items.map(r => r.id.trim())).size !== items.length) return 'invalidos'
  if (items.length < 3) return 'incompletos'
  if (items.some((r: RecomendacionVista) => !texto(r.nombre) || !texto(r.fuente) || !texto(r.razon)
    || !r.estadoEconomico || !Object.hasOwn(estadosEconomicos, r.estadoEconomico))) return 'incompletos'
  return 'validos'
}

/** Solo la pregunta vigente y compatible con el turno puede recibir respuestas. */
export function preguntaActiva(turno: TurnoVista | null) {
  if (!turno?.pregunta) return null
  if (turno.aviso) return turno.pregunta.id.startsWith('R_') && turno.pregunta.tipo !== 'feedback' ? turno.pregunta : null
  if (turno.status === 'ready' && integridadResultados(turno.recomendaciones) !== 'validos') return null
  return turno.pregunta
}
export function carrerasDelTurno(turno: TurnoVista) {
  return turno.status === 'ready'
    ? (integridadResultados(turno.recomendaciones) === 'validos' ? turno.recomendaciones! : []).map(r => ({ careerId: r.id, nombre: r.nombre ?? 'Dato no disponible' }))
    : turno.carrerasFeedback
}
