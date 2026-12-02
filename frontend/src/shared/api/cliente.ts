/**
 * Cliente HTTP del contrato v0.2 (04.4.4) con Fetch nativo.
 * - Sin efectos al importar: `crearClienteApi` solo crea funciones; ninguna petición ocurre hasta llamarlas.
 * - Un único intento por operación: NO hay reintentos (los POST no son idempotentes según lo acordado hasta hoy).
 * - Timeout centralizado (`TIEMPO_LIMITE_MS`) y cancelación externa con AbortSignal; temporizador y listeners
 *   se limpian siempre en `finally`.
 * - Toda respuesta se valida en tiempo de ejecución antes de entregarse (`validacion.ts`).
 */
import type { components } from './tipos'
import { construirUrl } from './config'
import { ApiError, mensajeHttp, type DatosErrorApi } from './errores'
import { vErrorRespuesta, vPerfiles, vSalud, vTurnoRespuesta, type Validador } from './validacion'

type Contrato = components['schemas']

/**
 * 30 s: mismo límite que el controlador de orientación (`TIEMPOS.limiteMs`, orientation.md §9). El proveedor
 * actual (reglas) responde en milisegundos; el margen cubre proveedores de IA futuros y redes móviles lentas.
 */
export const TIEMPO_LIMITE_MS = 30_000

export const RUTAS = {
  salud: '/api/v1/health',
  perfiles: '/api/v1/profiles',
  turno: '/api/v1/orientation/turn',
  retomar: '/api/v1/orientation/resume',
} as const

type OpcionesCliente = { origen: string; fetch?: typeof fetch; tiempoLimiteMs?: number }
type Llamada = { signal?: AbortSignal }

export function crearClienteApi({ origen, fetch: fetchImpl = globalThis.fetch.bind(globalThis), tiempoLimiteMs = TIEMPO_LIMITE_MS }: OpcionesCliente) {
  async function solicitar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, validador: Validador<T>, { signal }: Llamada = {}): Promise<T> {
    const error = (datos: Omit<DatosErrorApi, 'metodo' | 'ruta' | 'procesamientoIncierto'> & { procesamientoIncierto?: boolean }) =>
      new ApiError({ metodo, ruta, procesamientoIncierto: false, ...datos })

    if (signal?.aborted) throw error({ tipo: 'cancelada', mensaje: 'Solicitud cancelada antes de enviarse.' })

    const controlador = new AbortController()
    let motivo: 'timeout' | 'cancelada' | null = null
    const alCancelar = () => { motivo ??= 'cancelada'; controlador.abort() }
    const temporizador = setTimeout(() => { motivo ??= 'timeout'; controlador.abort() }, tiempoLimiteMs)
    signal?.addEventListener('abort', alCancelar, { once: true })
    // Tras enviar un POST, un fallo no prueba que el backend no lo haya procesado.
    const incierto = metodo === 'POST'

    try {
      let respuesta: Response
      try {
        respuesta = await fetchImpl(construirUrl(origen, ruta), {
          method: metodo,
          headers: cuerpo === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
          signal: controlador.signal,
          credentials: 'omit',
          cache: 'no-store',
        })
      } catch {
        throw falloDeTransporte()
      }

      let texto: string
      try { texto = await respuesta.text() } catch { throw falloDeTransporte() }

      let json: unknown = undefined
      let jsonValido = texto.trim() !== ''
      if (jsonValido) { try { json = JSON.parse(texto) } catch { jsonValido = false } }

      if (!respuesta.ok) {
        const contractual = jsonValido ? vErrorRespuesta(json, 'error') : null
        throw error({
          tipo: 'http', status: respuesta.status, procesamientoIncierto: false,
          codigo: contractual?.ok ? contractual.valor.codigo : null,
          mensaje: contractual?.ok ? contractual.valor.mensaje : mensajeHttp(respuesta.status),
          detalle: contractual?.ok ? contractual.valor.detalle : {},
        })
      }
      if (!jsonValido) {
        throw error({ tipo: 'respuesta_invalida', mensaje: texto.trim() === '' ? 'Respuesta vacía.' : 'La respuesta no es JSON válido.', procesamientoIncierto: incierto })
      }
      const validado = validador(json, 'respuesta')
      if (!validado.ok) {
        throw error({ tipo: 'respuesta_invalida', mensaje: 'La respuesta no cumple el contrato.', campoInvalido: `${validado.ruta}: ${validado.motivo}`, procesamientoIncierto: incierto })
      }
      return validado.valor
    } finally {
      clearTimeout(temporizador)
      signal?.removeEventListener('abort', alCancelar)
    }

    function falloDeTransporte() {
      if (motivo === 'timeout') return error({ tipo: 'timeout', mensaje: 'Se agotó el tiempo de espera.', procesamientoIncierto: incierto })
      if (motivo === 'cancelada') return error({ tipo: 'cancelada', mensaje: 'Solicitud cancelada.', procesamientoIncierto: incierto })
      return error({ tipo: 'red', mensaje: 'No pudimos conectar con el servidor.', procesamientoIncierto: incierto })
    }
  }

  return {
    salud: (llamada?: Llamada) => solicitar('GET', RUTAS.salud, undefined, vSalud, llamada),
    perfiles: (llamada?: Llamada) => solicitar('GET', RUTAS.perfiles, undefined, vPerfiles, llamada),
    turno: (solicitud: Contrato['TurnoSolicitud'], llamada?: Llamada) => solicitar('POST', RUTAS.turno, solicitud, vTurnoRespuesta, llamada),
    retomar: (solicitud: Contrato['RetomarSolicitud'], llamada?: Llamada) => solicitar('POST', RUTAS.retomar, solicitud, vTurnoRespuesta, llamada),
  }
}

export type ClienteApi = ReturnType<typeof crearClienteApi>
