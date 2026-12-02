import type { ErrorOrientacion, ResultadoTurno } from '../gateway/OrientationGateway'
import type { MensajeVista, RespuestaVista, TurnoVista } from './vista'
import type { DeclaracionVista } from '@/features/perfil/model/perfil'
import { declaracionDe, registrarDeclaracion } from '@/features/perfil/model/mapa'
import { PREGUNTA_RETOS } from '@/features/juegos/s3Reto'
import { carrerasDelTurno } from './resultados'

/** Estado de la sesión de orientación. Vive solo en memoria (orientation.md §6). */
export type Fase = 'inactivo' | 'iniciando' | 'pregunta' | 'enviando' | 'listo' | 'error'

export type Pendiente =
  | { tipo: 'iniciar' }
  | { tipo: 'responder'; respuesta: RespuestaVista; mensajeId: string }

export type EstadoOrientacion = {
  fase: Fase
  sessionId: string | null
  turno: TurnoVista | null
  mensajes: MensajeVista[]
  /** Último envío, conservado para reintentarlo tal cual. */
  pendiente: Pendiente | null
  error: ErrorOrientacion | null
  /** Id de la petición vigente: las respuestas de peticiones anteriores se descartan. */
  peticion: number
  lento: boolean
  /** Elecciones cerradas aceptadas (S3_ambicion, S3_preocupacion, S4_*), solo en memoria, para el perfil (05.2). */
  declaraciones: DeclaracionVista[]
  /** Turnos aceptados: identifica cada pregunta recibida aunque repita el ID (p. ej. `S6_feedback`). */
  turnosRecibidos: number
  /** La etapa de retos (`S3_reto`) ya se presentó en esta sesión (para no repetir el selector bajo resultados). */
  etapaRetos: boolean
  /** S6: `agent_message` real y carreras incorporadas tras el último feedback aceptado que cambió las opciones. */
  novedadS6: NovedadS6 | null
}

export type NovedadS6 = { mensaje: string; nuevas: string[] }

export const ESTADO_INICIAL: EstadoOrientacion = {
  fase: 'inactivo', sessionId: null, turno: null, mensajes: [], pendiente: null, error: null, peticion: 0, lento: false, declaraciones: [], turnosRecibidos: 0, etapaRetos: false, novedadS6: null,
}

export type Accion =
  | { tipo: 'INICIAR'; peticion: number }
  | { tipo: 'RESPONDER'; peticion: number; respuesta: RespuestaVista; mensaje: MensajeVista }
  | { tipo: 'REINTENTAR'; peticion: number }
  | { tipo: 'EXITO'; peticion: number; resultado: ResultadoTurno }
  | { tipo: 'FALLO'; peticion: number; error: ErrorOrientacion }
  | { tipo: 'LENTO'; peticion: number }
  | { tipo: 'VALIDACION_LOCAL' }
  | { tipo: 'REINICIAR' }

export const ocupado = (fase: Fase) => fase === 'iniciando' || fase === 'enviando'

const enS6 = (turno: TurnoVista | null) => turno?.pregunta?.tipo === 'feedback'

/** Solo un feedback aceptado que sigue en S6 y trae carreras que no estaban antes (no basta reordenar). */
function novedadTrasFeedback(anterior: TurnoVista | null, nuevo: TurnoVista, pendiente: Pendiente | null): NovedadS6 | null {
  if (!anterior || pendiente?.tipo !== 'responder' || !enS6(anterior) || !enS6(nuevo)) return null
  const antes = new Set(carrerasDelTurno(anterior).map(c => c.careerId))
  const nuevas = carrerasDelTurno(nuevo).map(c => c.careerId).filter(id => !antes.has(id))
  return nuevas.length > 0 && nuevo.mensajeNexi.trim() ? { mensaje: nuevo.mensajeNexi, nuevas } : null
}

const sinMensaje = (mensajes: MensajeVista[], pendiente: Pendiente | null) =>
  pendiente?.tipo === 'responder' ? mensajes.filter(m => m.id !== pendiente.mensajeId) : mensajes

export function reducer(estado: EstadoOrientacion, accion: Accion): EstadoOrientacion {
  switch (accion.tipo) {
    case 'INICIAR':
      return { ...ESTADO_INICIAL, fase: 'iniciando', pendiente: { tipo: 'iniciar' }, peticion: accion.peticion }
    case 'RESPONDER':
      if (estado.fase !== 'pregunta' && estado.fase !== 'listo') return estado // evita envíos duplicados
      return {
        ...estado, fase: 'enviando', error: null, lento: false, peticion: accion.peticion,
        mensajes: [...estado.mensajes, accion.mensaje],
        pendiente: { tipo: 'responder', respuesta: accion.respuesta, mensajeId: accion.mensaje.id },
      }
    case 'REINTENTAR':
      if (estado.fase !== 'error' || !estado.pendiente) return estado
      // Sin reenvío ciego: un envío incierto o una sesión desincronizada solo admiten empezar de nuevo.
      if (estado.error?.tipo === 'incierto' || estado.error?.tipo === 'pregunta_desfasada') return estado
      // Mismo envío; el mensaje del estudiante ya está en el historial y no se duplica.
      return { ...estado, fase: estado.pendiente.tipo === 'iniciar' ? 'iniciando' : 'enviando', error: null, lento: false, peticion: accion.peticion }
    case 'LENTO':
      return accion.peticion === estado.peticion && ocupado(estado.fase) ? { ...estado, lento: true } : estado
    case 'EXITO': {
      if (accion.peticion !== estado.peticion || !ocupado(estado.fase)) return estado // respuesta obsoleta
      const { sessionId, turno } = accion.resultado
      // Solo cuando el backend acepta la respuesta se registra la elección declarada.
      const aceptada = estado.pendiente?.tipo === 'responder' && estado.turno?.pregunta
        ? declaracionDe(estado.turno.pregunta, estado.pendiente.respuesta) : null
      return {
        ...estado, sessionId, turno, pendiente: null, error: null, lento: false,
        declaraciones: registrarDeclaracion(estado.declaraciones, aceptada),
        turnosRecibidos: estado.turnosRecibidos + 1,
        etapaRetos: estado.etapaRetos || turno.pregunta?.id === PREGUNTA_RETOS,
        novedadS6: novedadTrasFeedback(estado.turno, turno, estado.pendiente),
        fase: turno.status === 'ready' ? 'listo' : 'pregunta',
        mensajes: [...estado.mensajes, { id: `nexi-${accion.peticion}`, emisor: 'nexi', texto: turno.mensajeNexi }],
      }
    }
    case 'FALLO': {
      if (accion.peticion !== estado.peticion || !ocupado(estado.fase)) return estado
      const { error } = accion
      // 409 con turno vigente validado de la misma sesión: se adopta completo (pregunta, etapa, resultados) y se
      // retira la respuesta no aceptada. No se añade historial: ese turno ya se había mostrado antes.
      if (error.tipo === 'pregunta_desfasada' && error.vigente && estado.turno && error.vigente.sessionId === estado.sessionId) {
        const turno = error.vigente.turno
        return {
          ...estado, turno, error: null, lento: false, pendiente: null,
          fase: turno.status === 'ready' ? 'listo' : 'pregunta',
          mensajes: sinMensaje(estado.mensajes, estado.pendiente),
          novedadS6: enS6(turno) ? estado.novedadS6 : null,
          turnosRecibidos: estado.turnosRecibidos + 1,
          etapaRetos: estado.etapaRetos || turno.pregunta?.id === PREGUNTA_RETOS,
        }
      }
      // 409 vía HTTP sin turno: solo hay ID pendiente; no se reconstruye la pregunta ni se sigue respondiendo la desfasada.
      if (error.tipo === 'pregunta_desfasada' && (!error.pendiente || error.vigente)) return { ...estado, fase: 'error', error, lento: false }
      if (error.tipo === 'pregunta_desfasada' && estado.turno) {
        // Sin error visible: se dibuja la pregunta pendiente y se retira la respuesta no aceptada.
        return {
          ...estado, fase: 'pregunta', error: null, lento: false, pendiente: null,
          mensajes: sinMensaje(estado.mensajes, estado.pendiente),
          turno: { ...estado.turno, pregunta: error.pendiente ?? estado.turno.pregunta },
        }
      }
      if (error.tipo === 'validacion' && estado.turno) {
        // Se vuelve a la misma pregunta (conserva la selección) con el mensaje del backend.
        return { ...estado, fase: 'pregunta', error, lento: false, pendiente: null, mensajes: sinMensaje(estado.mensajes, estado.pendiente) }
      }
      return { ...estado, fase: 'error', error, lento: false }
    }
    case 'VALIDACION_LOCAL':
      return { ...estado, error: { tipo: 'validacion', mensaje: 'Revisa tu respuesta antes de enviarla.' } }
    case 'REINICIAR':
      return { ...ESTADO_INICIAL }
  }
}
