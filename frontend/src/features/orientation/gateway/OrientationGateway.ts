import type { Modo } from '@/features/onboarding/routes'
import type { PreguntaVista, RespuestaVista, TurnoVista } from '../model/vista'

/** Errores que la interfaz distingue (orientation.md §9). Los códigos del contrato se traducen en el adaptador (04.4). */
export type ErrorOrientacion =
  | { tipo: 'red' } // sin conexión, tiempo agotado o 5xx
  | { tipo: 'sesion_no_encontrada'; mensaje?: string }
  | { tipo: 'pregunta_desfasada'; pendiente: PreguntaVista | null; mensaje?: string }
  | { tipo: 'validacion'; mensaje?: string }
  | { tipo: 'demasiadas_solicitudes'; mensaje?: string }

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
