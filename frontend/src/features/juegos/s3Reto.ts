import type { PreguntaVista } from '@/features/orientation/model/vista'
import type { GustoReto, ResultadoReto } from './tipos'

/**
 * Etapa de retos dentro de la orientación (pregunta `S3_reto`, `opcion_multiple`, omisible). Sin cambios de contrato:
 * la respuesta es `{ pregunta_id: 'S3_reto', codigos: [...] }` y omitir envía `codigos: []`.
 */
export const PREGUNTA_RETOS = 'S3_reto'

export const esPreguntaRetos = (pregunta: PreguntaVista | null | undefined): boolean =>
  pregunta?.id === PREGUNTA_RETOS && pregunta.tipo === 'opcion_multiple'

/** «¿Qué te gustó más?» de la reflexión: mismos códigos acordados. `nada_especial` no se traduce. */
const GUSTOS_TRADUCIBLES: ReadonlySet<GustoReto> = new Set(['resolver', 'crear', 'decidir', 'planificar'])

/**
 * Traduce SOLO preferencias declaradas en la reflexión cerrada de cada reto:
 * - el código del reto, si el estudiante dijo que lo disfrutó «Bastante» o «Mucho» (disfrute ≥ 4) o que le gustaría
 *   hacer algo así más seguido («Sí»);
 * - cada «¿Qué te gustó más?» marcado (resolver, crear, decidir, planificar), tal cual.
 * Nunca usa abandono, pasos, duración, éxito ni fracaso. Un reto sin reflexión no aporta códigos.
 * Devuelve códigos sin duplicados, en el orden en que se declararon.
 */
export function codigosDeclarados(resultados: readonly ResultadoReto[]): string[] {
  const codigos: string[] = []
  const agregar = (c: string) => { if (!codigos.includes(c)) codigos.push(c) }
  for (const r of resultados) {
    const reflexion = r.estado === 'completado' ? r.reflexion : null
    if (!reflexion) continue
    if ((reflexion.disfrute !== null && reflexion.disfrute >= 4) || reflexion.repetiria === 'si') agregar(r.retoId)
    for (const g of reflexion.gustoMas) if (GUSTOS_TRADUCIBLES.has(g)) agregar(g)
  }
  return codigos
}

/** Conserva solo códigos que el backend ofrece en la pregunta vigente, en el orden de sus opciones. */
export const codigosParaPregunta = (pregunta: PreguntaVista, codigos: readonly string[]): string[] =>
  pregunta.opciones.map(o => o.codigo).filter(c => codigos.includes(c))
