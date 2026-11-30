import type { FinReto, ReflexionReto, ResultadoReto, RetoId, RetoMeta } from './tipos'

/** Flujo de NEXI Challenges en memoria: selección → inicio → jugando → (reflexión) → resumen. */
export type FaseReto =
  | { fase: 'seleccion' }
  | { fase: 'inicio'; retoId: RetoId }
  | { fase: 'jugando'; retoId: RetoId; pasos: number }
  | { fase: 'reflexion'; retoId: RetoId; fin: FinReto }
  | { fase: 'resumen'; resultado: ResultadoReto }

export const retoJugable = (reto: RetoMeta) => reto.estado === 'disponible' && reto.cargar !== undefined

export type EstadoRetos = { actual: FaseReto; resultados: ResultadoReto[] }
export const ESTADO_RETOS: EstadoRetos = { actual: { fase: 'seleccion' }, resultados: [] }

export type AccionReto =
  | { tipo: 'ELEGIR'; reto: RetoMeta }
  | { tipo: 'EMPEZAR'; reto: RetoMeta }
  | { tipo: 'PASO' }
  | { tipo: 'ABANDONAR' }
  | { tipo: 'FINALIZAR' }
  | { tipo: 'REFLEXIONAR'; reflexion: ReflexionReto | null }
  | { tipo: 'VOLVER' }

export function flujoRetos(estado: EstadoRetos, accion: AccionReto): EstadoRetos {
  const { actual } = estado
  switch (accion.tipo) {
    case 'ELEGIR':
      // Un reto pendiente puede verse, pero no iniciarse.
      return actual.fase === 'seleccion' ? { ...estado, actual: { fase: 'inicio', retoId: accion.reto.id } } : estado
    case 'EMPEZAR':
      // Solo retos implementados: los pendientes nunca pasan a «jugando» (no se simulan).
      return actual.fase === 'inicio' && accion.reto.id === actual.retoId && retoJugable(accion.reto)
        ? { ...estado, actual: { fase: 'jugando', retoId: actual.retoId, pasos: 0 } } : estado
    case 'PASO':
      return actual.fase === 'jugando' ? { ...estado, actual: { ...actual, pasos: actual.pasos + 1 } } : estado
    case 'ABANDONAR': {
      if (actual.fase !== 'jugando') return estado
      const resultado: ResultadoReto = { retoId: actual.retoId, estado: 'abandonado', pasosRealizados: actual.pasos, reflexion: null }
      return { actual: { fase: 'resumen', resultado }, resultados: [...estado.resultados, resultado] }
    }
    case 'FINALIZAR':
      return actual.fase === 'jugando' ? { ...estado, actual: { fase: 'reflexion', retoId: actual.retoId, fin: { pasosRealizados: actual.pasos } } } : estado
    case 'REFLEXIONAR': {
      if (actual.fase !== 'reflexion') return estado
      const resultado: ResultadoReto = { retoId: actual.retoId, estado: 'completado', pasosRealizados: actual.fin.pasosRealizados, reflexion: accion.reflexion }
      return { actual: { fase: 'resumen', resultado }, resultados: [...estado.resultados, resultado] }
    }
    case 'VOLVER':
      return actual.fase === 'jugando' || actual.fase === 'reflexion' ? estado : { ...estado, actual: { fase: 'seleccion' } }
  }
}

/** Devolución neutral de NEXI: repite lo declarado, sin interpretar ni sugerir carreras. */
export function devolucionNexi(resultado: ResultadoReto, etiquetas: Record<string, string>): string {
  if (resultado.estado === 'abandonado') return 'Está bien dejarlo aquí. Puedes probar otro reto o volver cuando quieras.'
  const gustos = resultado.reflexion?.gustoMas.filter(g => g !== 'nada_especial').map(g => etiquetas[g]?.toLowerCase()) ?? []
  if (gustos.length === 0) return 'Gracias por probarlo. Puedes tenerlo en cuenta al revisar tus opciones, si te sirve.'
  return `Te gustó ${gustos.join(' y ')} en este reto. Puedes tenerlo en cuenta al revisar tus opciones.`
}
