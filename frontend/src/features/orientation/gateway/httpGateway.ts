/**
 * Gateway vocacional real (04.4.5): cliente HTTP + adaptadores puros + tipos generados. Sin fixtures ni respaldos.
 *
 * - Conserva la última pregunta recibida del backend: solo admite respuestas a ESA pregunta y construye la
 *   solicitud con `solicitudDesdeRespuesta` (contrato v0.2). No reconstruye preguntas ni decide el flujo.
 * - 409: si el backend entrega el turno vigente (extensión validada, 6f275ba) de ESTA sesión, se adopta tal cual y
 *   se sigue con su pregunta. Si no, guarda el ID pendiente y bloquea nuevos envíos hasta iniciar otra sesión.
 * - POST de respuesta sin confirmación (red, tiempo agotado, cancelación por tiempo, 5xx o respuesta ilegible):
 *   error `incierto`; no se reintenta. La recuperación y reanudación corresponden a 04.4.6.
 * - Tiempo: manda el controlador (`TIEMPOS.limiteMs`); el cliente usa un margen mayor solo como red de seguridad.
 */
import type { Modo } from '@/features/onboarding/routes'
import { crearClienteApi, type ClienteApi } from '@/shared/api/cliente'
import { ApiError } from '@/shared/api/errores'
import type { components } from '@/shared/api/tipos'
import { solicitudDesdeRespuesta, turnoDesdeTransporte } from '../model/adaptador'
import { TIEMPOS } from '../model/useOrientacion'
import type { PreguntaVista, RespuestaVista } from '../model/vista'
import { GatewayError, type ErrorOrientacion, type OrientationGateway, type ResultadoTurno } from './OrientationGateway'

type Contrato = components['schemas']

/** El controlador corta a los 30 s; el cliente, 5 s después, solo si nadie más lo hizo. */
export const MARGEN_CLIENTE_MS = 5_000

/** Inicio alternativo autorizado por el contrato para la demo: `current_profile` (sin `id` ni `ciudad`). */
export type InicioDemo = { perfil: Contrato['PerfilDemo'] }
/**
 * Inicio por reanudación (04.4.6.1): `POST /orientation/resume`. NO es de solo lectura (el backend prepara el
 * retorno y guarda la sesión). El código no se registra en URLs, logs ni mensajes de error.
 */
export type InicioRetomar = { codigo: Contrato['RetomarSolicitud']['codigo_retorno'] }
export const PATRON_CODIGO_RETORNO = /^[A-HJ-NP-Z2-9]{6}$/

export const perfilDesdeDemo = (p: Contrato['PerfilDemo']): Contrato['Perfil'] => ({
  edad: p.edad, grado: p.grado === '4.° de secundaria' || p.grado === '5.° de secundaria' ? p.grado : null,
  intereses: [...p.intereses], fortalezas: [...p.fortalezas], notas: { ...p.notas },
  presupuesto_mensual_soles: p.presupuesto_mensual_soles, preferencia: p.preferencia, preocupacion: p.preocupacion,
})

/** Metadatos fuera del turno visible y último envío sin confirmación; su consumo corresponde a 04.4.6–7. */
export type MetadatosSesion = {
  notaFamilia: string | null
  codigoRetorno: string | null
  preguntaPendienteId: string | null
  envioIncierto: { sessionId: string; preguntaId: string } | null
}

export type OpcionesGateway = {
  inicioDemo?: InicioDemo
  inicioRetomar?: InicioRetomar
  /**
   * Recorrido público: retomar con código no está habilitado. El backend incluye el código también dentro de
   * `agent_message`; se retira de ese texto (sin reescribir el resto) y la interfaz explica que no está disponible.
   */
  ocultarCodigoRetorno?: boolean
}

export const TEXTO_CODIGO_OCULTO = '(no disponible en esta versión)'

export class HttpGateway implements OrientationGateway {
  private pregunta: PreguntaVista | null = null
  private desincronizada = false
  private meta: MetadatosSesion = { notaFamilia: null, codigoRetorno: null, preguntaPendienteId: null, envioIncierto: null }
  private readonly api: ClienteApi
  private readonly inicioDemo: InicioDemo | null
  private readonly inicioRetomar: InicioRetomar | null
  private readonly ocultarCodigoRetorno: boolean

  constructor(api: ClienteApi, opciones: OpcionesGateway = {}) {
    this.api = api
    this.inicioDemo = opciones.inicioDemo ?? null
    this.inicioRetomar = opciones.inicioRetomar ?? null
    this.ocultarCodigoRetorno = opciones.ocultarCodigoRetorno ?? false
  }

  /** Crea el gateway desde un origen ya normalizado (`config.ts`), coordinando el timeout con el controlador. */
  static desdeOrigen(origen: string, opciones: OpcionesGateway & { fetch?: typeof fetch } = {}) {
    return new HttpGateway(crearClienteApi({ origen, fetch: opciones.fetch, tiempoLimiteMs: TIEMPOS.limiteMs + MARGEN_CLIENTE_MS }), opciones)
  }

  metadatos(): Readonly<MetadatosSesion> { return this.meta }

  async iniciar(modo: Modo, signal: AbortSignal): Promise<ResultadoTurno> {
    this.pregunta = null
    this.desincronizada = false
    this.meta = { notaFamilia: null, codigoRetorno: null, preguntaPendienteId: null, envioIncierto: null }
    if (this.inicioRetomar) {
      // Sin reintento automático; un código fuera del patrón no se envía.
      if (!PATRON_CODIGO_RETORNO.test(this.inicioRetomar.codigo)) throw new GatewayError({ tipo: 'validacion', mensaje: 'El código de retorno no tiene un formato válido.' })
      try {
        return this.aceptar(await this.api.retomar({ codigo_retorno: this.inicioRetomar.codigo }, { signal }))
      } catch (e) {
        throw new GatewayError(this.traducirRetomar(e))
      }
    }
    const solicitud: Contrato['TurnoSolicitud'] = this.inicioDemo
      ? { session_id: null, current_profile: perfilDesdeDemo(this.inicioDemo.perfil) }
      : { session_id: null, modo }
    try {
      return this.aceptar(await this.api.turno(solicitud, { signal }))
    } catch (e) {
      throw new GatewayError(this.traducir(e, 'iniciar'))
    }
  }

  async responder(sessionId: string, respuesta: RespuestaVista, signal: AbortSignal): Promise<ResultadoTurno> {
    if (this.desincronizada) {
      throw new GatewayError({ tipo: 'pregunta_desfasada', pendiente: null, preguntaPendienteId: this.meta.preguntaPendienteId })
    }
    const pregunta = this.pregunta
    if (!pregunta || respuesta.preguntaId !== pregunta.id) {
      throw new GatewayError({ tipo: 'validacion', mensaje: 'La respuesta no corresponde a la pregunta vigente.' })
    }
    let solicitud: Contrato['TurnoSolicitud']
    try {
      solicitud = solicitudDesdeRespuesta(sessionId, pregunta, respuesta)
    } catch (e) {
      // Error local: no se envió nada.
      throw new GatewayError({ tipo: 'validacion', mensaje: e instanceof Error ? e.message : 'Respuesta no válida.' })
    }
    try {
      return this.aceptar(await this.api.turno(solicitud, { signal }))
    } catch (e) {
      const error = this.traducir(e, 'responder', sessionId)
      if (error.tipo === 'incierto') this.meta = { ...this.meta, envioIncierto: { sessionId, preguntaId: pregunta.id } }
      throw new GatewayError(error)
    }
  }

  private aceptar(respuesta: Contrato['TurnoRespuesta']): ResultadoTurno {
    const { sessionId, turno, notaFamilia, codigoRetorno } = turnoDesdeTransporte(respuesta)
    this.pregunta = turno.pregunta
    this.meta = { ...this.meta, notaFamilia, codigoRetorno, envioIncierto: null }
    // El código de retorno solo se presenta si el backend lo entrega (04.4.6.1).
    const mensajeNexi = this.ocultarCodigoRetorno && codigoRetorno ? turno.mensajeNexi.split(codigoRetorno).join(TEXTO_CODIGO_OCULTO) : turno.mensajeNexi
    return { sessionId, turno: { ...turno, mensajeNexi, codigoRetorno, notaFamilia } }
  }

  /** Errores de `resume`: 404 no distingue inexistente de vencido; el resto no confirma si se reanudó. */
  private traducirRetomar(e: unknown): ErrorOrientacion {
    if (e instanceof ApiError && e.datos.tipo === 'http') {
      const { status, codigo, mensaje } = e.datos
      if (status === 404 && codigo === 'codigo_no_encontrado') return { tipo: 'codigo_no_encontrado' }
      if (status === 429) return { tipo: 'demasiadas_solicitudes', mensaje }
      if (status === 422 || status === 400) return { tipo: 'validacion', mensaje: 'El código de retorno no tiene un formato válido.' }
    }
    return { tipo: 'reanudacion_incierta' }
  }

  private traducir(e: unknown, operacion: 'iniciar' | 'responder', sessionId?: string): ErrorOrientacion {
    if (!(e instanceof ApiError)) return operacion === 'responder' ? { tipo: 'incierto' } : { tipo: 'red' }
    const { tipo, status, codigo, mensaje } = e.datos
    if (tipo === 'http') {
      if (status === 409 && codigo === 'pregunta_desfasada') {
        const turno = e.turnoVigente
        if (operacion === 'responder' && turno && turno.session_id === sessionId) {
          // Resincronización: el turno vigente pasa a ser la única pregunta admitida. No se reintenta el envío.
          const vigente = this.aceptar(turno)
          this.meta = { ...this.meta, preguntaPendienteId: e.preguntaPendiente }
          return { tipo: 'pregunta_desfasada', pendiente: vigente.turno.pregunta, preguntaPendienteId: e.preguntaPendiente, vigente }
        }
        this.desincronizada = true
        this.meta = { ...this.meta, preguntaPendienteId: e.preguntaPendiente }
        // El mensaje del backend sugiere continuar; aquí no hay continuación posible: se usa el texto de la interfaz.
        return { tipo: 'pregunta_desfasada', pendiente: null, preguntaPendienteId: e.preguntaPendiente }
      }
      if (status === 404 && codigo === 'sesion_no_encontrada') return { tipo: 'sesion_no_encontrada', mensaje }
      if (status === 429) return { tipo: 'demasiadas_solicitudes', mensaje }
      if (status === 422 || status === 400 || status === 413) return { tipo: 'validacion', mensaje }
      // 5xx u otros: el servidor respondió con error; tras un POST de respuesta su efecto es desconocido.
      return operacion === 'responder' ? { tipo: 'incierto' } : { tipo: 'red' }
    }
    // red, timeout, cancelación por tiempo o respuesta ilegible.
    return operacion === 'responder' && e.datos.procesamientoIncierto ? { tipo: 'incierto' } : { tipo: 'red' }
  }
}
