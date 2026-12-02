import type { Modo } from '@/features/onboarding/routes'
import type { PreguntaVista, RespuestaVista, TurnoVista } from '../model/vista'

/** Errores que la interfaz distingue (orientation.md §9). Los códigos del contrato se traducen en el adaptador (04.4). */
export type ErrorOrientacion =
  | { tipo: 'red' } // sin conexión, tiempo agotado o 5xx
  | { tipo: 'sesion_no_encontrada'; mensaje?: string }
  /**
   * 409. `vigente`: turno actual completo entregado por el backend (extensión validada de 6f275ba) para
   * resincronizar sin reconstruir nada. Sin `vigente` ni `pendiente`, la sesión queda bloqueada (empezar de nuevo).
   */
  | { tipo: 'pregunta_desfasada'; pendiente: PreguntaVista | null; preguntaPendienteId?: string | null; mensaje?: string; vigente?: ResultadoTurno }
  | { tipo: 'validacion'; mensaje?: string }
  | { tipo: 'demasiadas_solicitudes'; mensaje?: string }
  /**
   * POST de respuesta enviado sin confirmación (red, tiempo agotado, 5xx o respuesta ilegible): el backend pudo
   * haberlo procesado. No se reintenta ni se reenvía; la recuperación corresponde a 04.4.6.
   */
  | { tipo: 'incierto'; mensaje?: string }
  /** `resume` 404 `codigo_no_encontrado`: el backend no distingue «inexistente» de «vencido». */
  | { tipo: 'codigo_no_encontrado'; mensaje?: string }
  /**
   * `resume` sin confirmación (red, tiempo agotado, 409 por conflicto de versión, 5xx o respuesta ilegible).
   * Reanudar no es de solo lectura, pero no duplica respuestas: se admite un reintento MANUAL con el mismo código.
   */
  | { tipo: 'reanudacion_incierta'; mensaje?: string }

export class GatewayError extends Error {
  readonly detalle: ErrorOrientacion
  constructor(detalle: ErrorOrientacion) {
    super(detalle.tipo)
    this.detalle = detalle
  }
}

export type ResultadoTurno = { sessionId: string; turno: TurnoVista }

/** Transporte de la orientación. Producción: HttpGateway (04.4). Desarrollo y pruebas: FixtureGateway. */
export interface OrientationGateway {
  /** Primer turno: `session_id: null` y `modo` (el backend omite `S0_modo`). */
  iniciar(modo: Modo, signal: AbortSignal): Promise<ResultadoTurno>
  responder(sessionId: string, respuesta: RespuestaVista, signal: AbortSignal): Promise<ResultadoTurno>
}
