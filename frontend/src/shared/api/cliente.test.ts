/** 04.4.4 · Cliente HTTP: configuración, transporte, validación runtime, errores, timeout, cancelación y limpieza. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import aviso from '../../../contracts/d301f24/examples/turno-aviso-riesgo.json'
import cierre from '../../../contracts/d301f24/examples/turno-cierre.json'
import retorno from '../../../contracts/d301f24/examples/turno-codigo-retorno.json'
import familia from '../../../contracts/d301f24/examples/turno-familia.json'
import pregunta from '../../../contracts/d301f24/examples/turno-pregunta.json'
import recomendaciones from '../../../contracts/d301f24/examples/turno-recomendaciones.json'
import error409 from '../../../contracts/6f275ba/examples/error-409.json'
import { crearClienteApi, RUTAS, TIEMPO_LIMITE_MS } from './cliente'
import { construirUrl, normalizarBaseUrl } from './config'
import { ApiError } from './errores'
import { vTurnoRespuesta } from './validacion'

const EJEMPLOS = { aviso, cierre, retorno, familia, pregunta, recomendaciones }
const ORIGEN = 'http://127.0.0.1:8000'
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })
const texto = (cuerpo: string, status = 200) => new Response(cuerpo, { status })
const clonar = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

function cliente(respuesta: () => Promise<Response> | Response, tiempoLimiteMs?: number) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(respuesta()))
  return { api: crearClienteApi({ origen: ORIGEN, fetch: fetchMock, tiempoLimiteMs }), fetchMock }
}
async function capturar(p: Promise<unknown>): Promise<ApiError> {
  try { await p } catch (e) { if (e instanceof ApiError) return e; throw e }
  throw new Error('Se esperaba ApiError')
}
/** fetch que solo termina cuando se aborta su señal (simula un servidor que no responde). */
const fetchColgado = vi.fn((_url: string | URL | Request, init?: RequestInit) => new Promise<Response>((_, reject) => {
  init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
}))

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); fetchColgado.mockClear() })

describe('Configuración y URL', () => {
  it.each([
    ['http://localhost:8000/api/v1', 'http://localhost:8000'],
    ['http://localhost:8000/api/v1/', 'http://localhost:8000'],
    ['http://localhost:8000', 'http://localhost:8000'],
    ['  https://api.ejemplo.pe/  ', 'https://api.ejemplo.pe'],
    ['https://ejemplo.pe/proxy/api/v1', 'https://ejemplo.pe/proxy'],
  ])('normaliza %s sin duplicar /api/v1', (entrada, origen) => {
    expect(normalizarBaseUrl(entrada)).toEqual({ ok: true, origen })
    const r = normalizarBaseUrl(entrada)
    if (r.ok) expect(construirUrl(r.origen, RUTAS.salud)).toBe(`${origen}/api/v1/health`)
  })
  it.each([undefined, '', '   ', 'localhost:8000', '/api/v1', 'ftp://x.pe/api/v1', 'http://u:p@x.pe/api/v1', 'http://x.pe/api/v1?a=1', 'http://x.pe/#f'])(
    'rechaza configuración inválida: %s', entrada => {
      expect(normalizarBaseUrl(entrada).ok).toBe(false)
    })
  it('rechaza rutas fuera del contrato', () => {
    expect(() => construirUrl(ORIGEN, '/health')).toThrow()
  })
  it('importar el cliente no hace peticiones', async () => {
    const espia = vi.spyOn(globalThis, 'fetch')
    await import('./cliente')
    await import('./config')
    expect(espia).not.toHaveBeenCalled()
  })
})

describe('GET y POST', () => {
  it('GET /health: un solo fetch, sin cuerpo ni Content-Type, sin credenciales', async () => {
    const { api, fetchMock } = cliente(() => json({ estado: 'ok', contrato: '0.2', carreras: 40, banco: '1.0', proveedor_ia: 'reglas' }))
    await expect(api.salud()).resolves.toEqual({ estado: 'ok', contrato: '0.2', carreras: 40, banco: '1.0', proveedor_ia: 'reglas' })
    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${ORIGEN}/api/v1/health`)
    expect(init).toMatchObject({ method: 'GET', headers: { Accept: 'application/json' }, body: undefined, credentials: 'omit' })
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('GET /profiles: valida cada perfil y descarta campos no contractuales', async () => {
    const perfil = { id: 'P01', edad: 16, grado: '5.° de secundaria', ciudad: 'Lima', intereses: ['tecnología'], fortalezas: ['lógica'], notas: { Matemática: 'AD' }, presupuesto_mensual_soles: 800, preferencia: 'x', preocupacion: 'y' }
    const { api } = cliente(() => json([{ ...perfil, extra: 'no contractual' }]))
    const [p] = await api.perfiles()
    expect(p).toEqual(perfil)
    expect(p).not.toHaveProperty('extra')
  })

  it('POST /orientation/turn: serializa exactamente la solicitud contractual', async () => {
    const { api, fetchMock } = cliente(() => json(pregunta))
    const solicitud = { session_id: null, modo: 'solo' as const }
    await api.turno(solicitud)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${ORIGEN}/api/v1/orientation/turn`)
    expect(init).toMatchObject({ method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' } })
    expect(JSON.parse(String(init?.body))).toEqual(solicitud)
  })

  it('POST /orientation/resume: envía el código y valida la respuesta', async () => {
    const { api, fetchMock } = cliente(() => json(retorno))
    await expect(api.retomar({ codigo_retorno: 'K7M2QX' })).resolves.toMatchObject({ session_id: retorno.session_id })
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({ codigo_retorno: 'K7M2QX' })
    expect(fetchMock.mock.calls[0]![0]).toBe(`${ORIGEN}/api/v1/orientation/resume`)
  })
})

describe('Validación runtime de TurnoRespuesta', () => {
  it.each(Object.entries(EJEMPLOS))('el ejemplo oficial «%s» es válido y se conserva', (_, ejemplo) => {
    const r = vTurnoRespuesta(clonar(ejemplo), 'respuesta')
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.valor).toEqual(ejemplo)
  })

  it('presupuesto 0 y null son válidos; negativo, decimal y fuera de rango no', () => {
    const base = clonar(recomendaciones)
    for (const valor of [0, null, 10000]) expect(vTurnoRespuesta({ ...base, updated_profile: { ...base.updated_profile, presupuesto_mensual_soles: valor } }, 'r').ok).toBe(true)
    for (const valor of [-1, 800.5, 10001, '800']) {
      const r = vTurnoRespuesta({ ...base, updated_profile: { ...base.updated_profile, presupuesto_mensual_soles: valor } }, 'r')
      expect(r).toMatchObject({ ok: false, ruta: 'r.updated_profile.presupuesto_mensual_soles' })
    }
  })

  it.each([
    ['status fuera de la enumeración', (t: Record<string, unknown>) => ({ ...t, status: 'done' }), 'r.status'],
    ['estado inexistente', (t: Record<string, unknown>) => ({ ...t, estado: 'S9' }), 'r.estado'],
    ['session_id no UUID v4', (t: Record<string, unknown>) => ({ ...t, session_id: '123' }), 'r.session_id'],
    ['falta campo obligatorio', (t: Record<string, unknown>) => { const copia = { ...t }; delete copia.agent_message; return copia }, 'r.agent_message'],
    ['pregunta sin null explícito', (t: Record<string, unknown>) => ({ ...t, pregunta: undefined }), 'r.pregunta'],
    ['completitud fuera de rango', (t: Record<string, unknown>) => ({ ...t, profile_completeness: 101 }), 'r.profile_completeness'],
    ['propiedad no contractual en Perfil', (t: Record<string, unknown>) => ({ ...t, updated_profile: { dni: '1' } }), 'r.updated_profile.dni'],
  ])('rechaza: %s', (_, mutar, ruta) => {
    const r = vTurnoRespuesta(mutar(clonar(pregunta) as unknown as Record<string, unknown>), 'r')
    expect(r).toMatchObject({ ok: false, ruta })
  })

  it('descarta propiedades desconocidas fuera de Perfil (no las entrega)', () => {
    const r = vTurnoRespuesta({ ...clonar(pregunta), extra: { secreto: 1 } }, 'r')
    expect(r.ok && Object.hasOwn(r.valor, 'extra')).toBe(false)
  })

  it('respuesta 200 inválida: error tipado sin exponer valores', async () => {
    const { api } = cliente(() => json({ ...clonar(pregunta), session_id: 'dato-sensible' }))
    const e = await capturar(api.turno({ session_id: null }))
    expect(e.datos).toMatchObject({ tipo: 'respuesta_invalida', procesamientoIncierto: true })
    expect(e.datos.campoInvalido).toBe('respuesta.session_id: formato no válido')
    expect(JSON.stringify(e.datos)).not.toContain('dato-sensible')
  })

  it.each([['JSON inválido', '{no-json', 'La respuesta no es JSON válido.'], ['cuerpo vacío', '', 'Respuesta vacía.']])('200 con %s', async (_, cuerpo, mensaje) => {
    const { api } = cliente(() => texto(cuerpo))
    expect((await capturar(api.salud())).datos).toMatchObject({ tipo: 'respuesta_invalida', mensaje, procesamientoIncierto: false })
  })
})

describe('Errores HTTP contractuales', () => {
  const cuerpoError = (codigo: string, detalle: unknown = {}) => ({ error: { codigo, mensaje: `Mensaje ${codigo}`, detalle } })

  it.each([[400, 'error_http'], [404, 'sesion_no_encontrada'], [413, 'cuerpo_muy_grande'], [429, 'demasiadas_solicitudes'], [500, 'interno'], [503, 'error_http']])(
    'HTTP %i conserva status, código y mensaje del backend', async (status, codigo) => {
      const { api, fetchMock } = cliente(() => json(cuerpoError(codigo), status))
      const e = await capturar(api.turno({ session_id: null }))
      expect(e.datos).toMatchObject({ tipo: 'http', status, codigo, mensaje: `Mensaje ${codigo}`, procesamientoIncierto: false })
      expect(fetchMock).toHaveBeenCalledOnce() // sin reintentos automáticos
    })

  it('HTTP 409: conserva solo el ID de la pregunta pendiente, sin reconstruir la pregunta', async () => {
    const { api } = cliente(() => json(cuerpoError('pregunta_desfasada', { pregunta_pendiente: 'S2_dificultad', otro: 'x' }), 409))
    const e = await capturar(api.turno({ session_id: null }))
    expect(e.datos).toMatchObject({ tipo: 'http', status: 409, codigo: 'pregunta_desfasada' })
    expect(e.preguntaPendiente).toBe('S2_dificultad')
    expect(e.datos.detalle).toEqual({ preguntaPendiente: 'S2_dificultad' })
  })

  it('HTTP 409 (ejemplo oficial 6f275ba): conserva el turno vigente íntegramente validado (extensión explícita)', async () => {
    const { api } = cliente(() => json(error409, 409))
    const e = await capturar(api.turno({ session_id: null }))
    expect(e.preguntaPendiente).toBe('S2_dificultad')
    expect(e.turnoVigente).toEqual(error409.error.detalle.turno)
  })

  it.each([
    ['pregunta distinta de la pendiente', (t: Record<string, unknown>) => ({ ...t, pregunta: { ...(t.pregunta as object), id: 'S3_notas' } })],
    ['turno fuera de contrato', (t: Record<string, unknown>) => ({ ...t, status: 'otro' })],
    ['sin pregunta', (t: Record<string, unknown>) => ({ ...t, pregunta: null })],
  ])('HTTP 409 con turno no confiable (%s): se descarta el turno y se conserva solo el ID', async (_, mutar) => {
    const cuerpo = JSON.parse(JSON.stringify(error409)) as typeof error409
    const detalle = { ...cuerpo.error.detalle, turno: mutar(cuerpo.error.detalle.turno as unknown as Record<string, unknown>) }
    const { api } = cliente(() => json({ error: { ...cuerpo.error, detalle } }, 409))
    const e = await capturar(api.turno({ session_id: null }))
    expect(e.preguntaPendiente).toBe('S2_dificultad')
    expect(e.turnoVigente).toBeNull()
  })

  it('otro código con `turno` en el detalle: no se conserva', async () => {
    const { api } = cliente(() => json(cuerpoError('validacion', { pregunta_pendiente: 'S2_dificultad', turno: error409.error.detalle.turno }), 422))
    expect((await capturar(api.turno({ session_id: null }))).turnoVigente).toBeNull()
  })

  it('HTTP 409 con ID no contractual: no se conserva', async () => {
    const { api } = cliente(() => json(cuerpoError('pregunta_desfasada', { pregunta_pendiente: '<script>' }), 409))
    expect((await capturar(api.turno({ session_id: null }))).preguntaPendiente).toBeNull()
  })

  it('HTTP 422: conserva campo y motivo, nunca otros datos', async () => {
    const { api } = cliente(() => json(cuerpoError('validacion', { campos: [{ campo: 'respuesta.codigos', motivo: 'inválido', valor: 'secreto' }] }), 422))
    const e = await capturar(api.turno({ session_id: null }))
    expect(e.datos.detalle).toEqual({ campos: [{ campo: 'respuesta.codigos', motivo: 'inválido' }] })
    expect(JSON.stringify(e.datos)).not.toContain('secreto')
  })

  it('5xx con cuerpo no contractual o vacío: mensaje propio y código nulo', async () => {
    for (const r of [texto('<html>Bad gateway</html>', 502), texto('', 500)]) {
      const { api } = cliente(() => r)
      const e = await capturar(api.salud())
      expect(e.datos).toMatchObject({ tipo: 'http', codigo: null, detalle: {} })
      expect(e.datos.mensaje).not.toContain('html')
    }
  })
})

describe('Red, timeout, cancelación, reintentos y limpieza', () => {
  it('fallo de red: tipo red, un único intento y procesamiento incierto en POST', async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
    const api = crearClienteApi({ origen: ORIGEN, fetch: fetchMock })
    expect((await capturar(api.turno({ session_id: null }))).datos).toMatchObject({ tipo: 'red', procesamientoIncierto: true })
    expect((await capturar(api.salud())).datos).toMatchObject({ tipo: 'red', procesamientoIncierto: false })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('timeout centralizado: aborta la petición y lo distingue de una cancelación', async () => {
    expect(TIEMPO_LIMITE_MS).toBe(30_000)
    vi.useFakeTimers()
    const api = crearClienteApi({ origen: ORIGEN, fetch: fetchColgado })
    const p = capturar(api.turno({ session_id: null }))
    await vi.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS)
    expect((await p).datos).toMatchObject({ tipo: 'timeout', procesamientoIncierto: true })
    expect(fetchColgado).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancelación externa con AbortSignal: tipo cancelada y procesamiento incierto en POST', async () => {
    const api = crearClienteApi({ origen: ORIGEN, fetch: fetchColgado })
    const control = new AbortController()
    const p = capturar(api.turno({ session_id: null }, { signal: control.signal }))
    control.abort()
    expect((await p).datos).toMatchObject({ tipo: 'cancelada', procesamientoIncierto: true })
  })

  it('señal ya cancelada: no se envía la petición', async () => {
    const { api, fetchMock } = cliente(() => json({}))
    const control = new AbortController()
    control.abort()
    expect((await capturar(api.turno({ session_id: null }, { signal: control.signal }))).datos).toMatchObject({ tipo: 'cancelada', procesamientoIncierto: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('limpia temporizador y listener al terminar (éxito y error)', async () => {
    vi.useFakeTimers()
    const control = new AbortController()
    const quitar = vi.spyOn(control.signal, 'removeEventListener')
    const ok = cliente(() => json({ estado: 'ok', contrato: '0.2', carreras: 40, banco: '1.0', proveedor_ia: 'reglas' }))
    await ok.api.salud({ signal: control.signal })
    expect(vi.getTimerCount()).toBe(0)
    expect(quitar).toHaveBeenCalledWith('abort', expect.any(Function))
    const falla = cliente(() => json({ error: { codigo: 'interno', mensaje: 'x' } }, 500))
    await capturar(falla.api.salud({ signal: control.signal }))
    expect(vi.getTimerCount()).toBe(0)
    expect(quitar).toHaveBeenCalledTimes(2)
  })
})
