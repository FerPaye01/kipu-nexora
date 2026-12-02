import type { DetalleSeguro } from './validacion'

/**
 * Errores del cliente HTTP (04.4.4), discriminados por `tipo`. La traducción a `ErrorOrientacion`
 * corresponde al gateway (04.4.5); aquí no se decide recuperación ni se reconstruyen preguntas.
 *
 * `procesamientoIncierto`: en POST, un fallo de red, timeout o cancelación tras enviar NO garantiza que el
 * backend no haya procesado el turno (no hay idempotencia acordada). El consumidor no debe reintentar a ciegas.
 */
export type TipoErrorApi = 'http' | 'red' | 'timeout' | 'cancelada' | 'respuesta_invalida' | 'configuracion'

export type DatosErrorApi = {
  tipo: TipoErrorApi
  metodo: 'GET' | 'POST'
  ruta: string
  /** Solo en `http`. */
  status?: number
  /** Código contractual (`pregunta_desfasada`, `validacion`…) si el cuerpo de error es válido; si no, null. */
  codigo?: string | null
  mensaje: string
  detalle?: DetalleSeguro
  /** En `respuesta_invalida`: ruta del campo que no cumple el contrato (nunca su valor). */
  campoInvalido?: string
  procesamientoIncierto: boolean
}

export class ApiError extends Error {
  readonly datos: DatosErrorApi
  constructor(datos: DatosErrorApi) {
    super(datos.mensaje)
    this.name = 'ApiError'
    this.datos = datos
  }
  get tipo() { return this.datos.tipo }
  /** HTTP 409 `pregunta_desfasada`: ID de la pregunta pendiente tal como lo entrega el backend, o null. */
  get preguntaPendiente(): string | null { return this.datos.detalle?.preguntaPendiente ?? null }
  /** HTTP 409 `pregunta_desfasada`: turno vigente íntegramente validado (extensión 6f275ba), o null. */
  get turnoVigente() { return this.datos.detalle?.turno ?? null }
}

export const esApiError = (e: unknown): e is ApiError => e instanceof ApiError

/** Mensajes propios cuando el cuerpo de error no es contractual (no se muestra contenido no verificado). */
export const MENSAJES_HTTP: Record<number, string> = {
  400: 'La solicitud no es válida.',
  404: 'No encontramos lo solicitado.',
  409: 'La pregunta ya no es la pendiente.',
  413: 'La solicitud es demasiado grande.',
  422: 'Revisa los datos enviados.',
  429: 'Demasiadas solicitudes; espera un momento.',
  500: 'Algo falló en el servidor.',
}
export const mensajeHttp = (status: number) =>
  MENSAJES_HTTP[status] ?? (status >= 500 ? 'El servidor no está disponible en este momento.' : 'La solicitud no se pudo completar.')
