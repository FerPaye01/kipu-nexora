/** 04.4.5 · Gateway vocacional real: contrato, continuidad, errores, procesamiento incierto e integración con el controlador. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import aviso from '../../../contracts/d301f24/examples/turno-aviso-riesgo.json'
import pregunta from '../../../contracts/d301f24/examples/turno-pregunta.json'
import recomendaciones from '../../../contracts/d301f24/examples/turno-recomendaciones.json'
import fuenteGateway from './gateway/httpGateway.ts?raw'
import { HttpGateway, MARGEN_CLIENTE_MS } from './gateway/httpGateway'
import { GatewayError } from './gateway/OrientationGateway'
import { TIEMPOS } from './model/useOrientacion'
import { turnoDesdeTransporte } from './model/adaptador'
import { vTurnoRespuesta } from '@/shared/api/validacion'
import { respuesta } from './questions/validacion'
import OrientationPage from './OrientationPage'

const ORIGEN = 'http://127.0.0.1:8000'
const SESION = pregunta.session_id
const clonar = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })
/** 409 con turno vigente (forma de `6f275ba:docs/ejemplos/error-409.json`) construido desde un ejemplo oficial de turno. */
const conflictoConTurno = (turno: { session_id: string; pregunta: { id: string } | null }) =>
  json({ error: { codigo: 'pregunta_desfasada', mensaje: 'Esa pregunta ya no es la pendiente. Sigamos con la actual.', detalle: { pregunta_pendiente: turno.pregunta!.id, turno } } }, 409)
const errorHttp = (status: number, codigo: string, detalle: unknown = {}) => json({ error: { codigo, mensaje: `Mensaje ${codigo}`, detalle } }, status)
const P01 = { id: 'P01', edad: 16, grado: '5.° de secundaria', ciudad: 'Lima', intereses: ['tecnología'], fortalezas: ['lógica'], notas: { Matemática: 'AD' as const }, presupuesto_mensual_soles: 800, preferencia: 'x', preocupacion: 'y' }

/** fetch simulado con una cola de respuestas; registra cada cuerpo enviado. */
function servidor(...respuestas: (Response | Error | (() => Promise<Response>))[]) {
  const cola = [...respuestas]
  const fetchMock = vi.fn<typeof fetch>(() => {
    const r = cola.shift()
    if (!r) return Promise.reject(new Error('Sin respuesta programada'))
    if (r instanceof Error) return Promise.reject(r)
    return typeof r === 'function' ? r() : Promise.resolve(r)
  })
  const cuerpos = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>)
  return { fetchMock, cuerpos }
}
const señal = () => new AbortController().signal
async function errorDe(p: Promise<unknown>) {
  try { await p } catch (e) { if (e instanceof GatewayError) return e.detalle; throw e }
  throw new Error('Se esperaba GatewayError')
}
/** El JSON importado se tipa pasando por el validador runtime real (sin conversiones). */
function preguntaDificultad() {
  const r = vTurnoRespuesta(clonar(pregunta), 'ejemplo')
  if (!r.ok) throw new Error(`Ejemplo inválido: ${r.ruta}`)
  return turnoDesdeTransporte(r.valor).turno.pregunta!
}
const respuestaDificultad = () => respuesta(preguntaDificultad(), { codigos: ['no_se_que_me_gusta'] })

beforeAll(async () => {
  await Promise.all([import('./ui/ResultadosPanel'), import('@/features/perfil/ui/PerfilPanel')])
}, 60_000)
afterEach(() => { vi.restoreAllMocks() })

describe('Gateway: contrato y continuidad', () => {
  it('iniciar envía exactamente { session_id: null, modo } y entrega sesión y pregunta reales', async () => {
    const { fetchMock, cuerpos } = servidor(json(pregunta))
    const g = HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock })
    const r = await g.iniciar('solo', señal())
    expect(cuerpos()).toEqual([{ session_id: null, modo: 'solo' }])
    expect(fetchMock.mock.calls[0]![0]).toBe(`${ORIGEN}/api/v1/orientation/turn`)
    expect(r.sessionId).toBe(SESION)
    expect(r.turno.pregunta).toMatchObject({ id: 'S2_dificultad', tipo: 'opcion_multiple', maxSelecciones: 2 })
  })

  it('responder conserva session_id y envía una Respuesta contractual de la pregunta vigente', async () => {
    const { fetchMock, cuerpos } = servidor(json(pregunta), json(recomendaciones))
    const g = HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock })
    const { sessionId } = await g.iniciar('solo', señal())
    const r = await g.responder(sessionId, respuestaDificultad(), señal())
    expect(cuerpos()[1]).toEqual({ session_id: SESION, respuesta: { pregunta_id: 'S2_dificultad', codigos: ['no_se_que_me_gusta'] } })
    expect(r.turno.status).toBe('ready')
    expect(r.turno.recomendaciones).toHaveLength(3)
    expect(r.turno.perfil?.presupuestoMensual).toBe(800)
  })

  it('no envía respuestas a una pregunta distinta de la vigente', async () => {
    const { fetchMock } = servidor(json(pregunta))
    const g = HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock })
    await g.iniciar('solo', señal())
    const otra = { ...respuestaDificultad(), preguntaId: 'S3_notas' }
    expect(await errorDe(g.responder(SESION, otra, señal()))).toMatchObject({ tipo: 'validacion' })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('perfil demo P01: current_profile sin id ni ciudad, sin modo', async () => {
    const { fetchMock, cuerpos } = servidor(json(recomendaciones))
    const g = HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock, inicioDemo: { perfil: P01 } })
    await g.iniciar('solo', señal())
    const [cuerpo] = cuerpos()
    expect(cuerpo).toEqual({ session_id: null, current_profile: { edad: 16, grado: '5.° de secundaria', intereses: ['tecnología'], fortalezas: ['lógica'], notas: { Matemática: 'AD' }, presupuesto_mensual_soles: 800, preferencia: 'x', preocupacion: 'y' } })
    expect(cuerpo).not.toHaveProperty('modo')
  })

  it('tiempo: el controlador manda y el cliente solo actúa como red de seguridad posterior', () => {
    expect(TIEMPOS.limiteMs + MARGEN_CLIENTE_MS).toBeGreaterThan(TIEMPOS.limiteMs)
    expect(MARGEN_CLIENTE_MS).toBeGreaterThan(0)
  })

  it('sin fixtures ni respaldo: el gateway no importa fixtures y un fallo nunca produce un turno local', async () => {
    expect(fuenteGateway).not.toMatch(/from\s+['"][^'"]*fixture/i) // ninguna importación de fixtures
    const { fetchMock } = servidor(new TypeError('Failed to fetch'))
    expect(await errorDe(HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock }).iniciar('solo', señal()))).toEqual({ tipo: 'red' })
  })
})

describe('Gateway: errores y procesamiento incierto', () => {
  const iniciado = async (...siguientes: Parameters<typeof servidor>) => {
    const s = servidor(json(pregunta), ...siguientes)
    const g = HttpGateway.desdeOrigen(ORIGEN, { fetch: s.fetchMock })
    await g.iniciar('solo', señal())
    return { g, ...s }
  }

  it('409: conserva el ID pendiente, no reconstruye la pregunta y bloquea nuevos envíos hasta iniciar otra sesión', async () => {
    const { g, fetchMock } = await iniciado(errorHttp(409, 'pregunta_desfasada', { pregunta_pendiente: 'S3_notas' }), json(pregunta))
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toEqual({ tipo: 'pregunta_desfasada', pendiente: null, preguntaPendienteId: 'S3_notas' })
    expect(g.metadatos().preguntaPendienteId).toBe('S3_notas')
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toMatchObject({ tipo: 'pregunta_desfasada', preguntaPendienteId: 'S3_notas' })
    expect(fetchMock).toHaveBeenCalledTimes(2) // el segundo intento no llegó a la red
    await g.iniciar('solo', señal())
    expect(g.metadatos().preguntaPendienteId).toBeNull()
  })

  it('409 con turno vigente de la misma sesión: lo adopta, no reintenta y admite responder la pregunta vigente', async () => {
    const vigente = { ...clonar(recomendaciones), session_id: SESION }
    const { g, fetchMock, cuerpos } = await iniciado(conflictoConTurno(vigente), json(vigente))
    const error = await errorDe(g.responder(SESION, respuestaDificultad(), señal()))
    expect(error).toMatchObject({ tipo: 'pregunta_desfasada', preguntaPendienteId: 'S6_feedback', pendiente: { id: 'S6_feedback' } })
    expect(error.tipo === 'pregunta_desfasada' && error.vigente?.turno.recomendaciones?.length).toBe(3)
    expect(fetchMock).toHaveBeenCalledTimes(2) // sin reintento automático
    // La pregunta desfasada ya no se admite; la vigente sí.
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toMatchObject({ tipo: 'validacion' })
    const feedback = error.tipo === 'pregunta_desfasada' ? error.vigente!.turno.pregunta! : null
    await g.responder(SESION, respuesta(feedback!, { codigos: ['continuar'] }), señal())
    expect(cuerpos()[2]).toMatchObject({ session_id: SESION, respuesta: { pregunta_id: 'S6_feedback', codigos: ['continuar'] } })
  })

  it('409 con turno de OTRA sesión: no se adopta y la sesión queda bloqueada como antes', async () => {
    const { g, fetchMock } = await iniciado(conflictoConTurno(clonar(recomendaciones)))
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toEqual({ tipo: 'pregunta_desfasada', pendiente: null, preguntaPendienteId: 'S6_feedback' })
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toMatchObject({ tipo: 'pregunta_desfasada', pendiente: null })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['fallo de red', new TypeError('Failed to fetch')],
    ['HTTP 500', errorHttp(500, 'interno')],
    ['HTTP 503 sin cuerpo', new Response('', { status: 503 })],
    ['200 fuera de contrato', json({ ...clonar(recomendaciones), status: 'otro' })],
  ])('POST de respuesta sin confirmación (%s): incierto, sin reintento y con datos para recuperar', async (_, fallo) => {
    const { g, fetchMock } = await iniciado(fallo)
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toEqual({ tipo: 'incierto' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(g.metadatos().envioIncierto).toEqual({ sessionId: SESION, preguntaId: 'S2_dificultad' })
  })

  it.each([
    [422, 'validacion', { tipo: 'validacion', mensaje: 'Mensaje validacion' }],
    [404, 'sesion_no_encontrada', { tipo: 'sesion_no_encontrada', mensaje: 'Mensaje sesion_no_encontrada' }],
    [429, 'demasiadas_solicitudes', { tipo: 'demasiadas_solicitudes', mensaje: 'Mensaje demasiadas_solicitudes' }],
  ])('HTTP %i → %s', async (status, codigo, esperado) => {
    const { g } = await iniciado(errorHttp(status, codigo))
    expect(await errorDe(g.responder(SESION, respuestaDificultad(), señal()))).toEqual(esperado)
  })
})

describe('Integración con el controlador existente (OrientationPage + gateway HTTP)', () => {
  const montar = async (...respuestas: Parameters<typeof servidor>) => {
    const s = servidor(...respuestas)
    const user = userEvent.setup()
    render(<OrientationPage gateway={HttpGateway.desdeOrigen(ORIGEN, { fetch: s.fetchMock })} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: /complica/ }, { timeout: 5000 })
    await act(async () => { await new Promise(r => setTimeout(r, 0)) })
    return { user, ...s }
  }
  const responderDificultad = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('checkbox', { name: /No sé qué me gusta/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
  }

  it('doble envío: un único POST de respuesta y continuidad de session_id', async () => {
    let liberar!: (r: Response) => void
    const { user, fetchMock, cuerpos } = await montar(json(pregunta), () => new Promise<Response>(r => { liberar = r }))
    await user.click(screen.getByRole('checkbox', { name: /No sé qué me gusta/ }))
    const enviar = screen.getByRole('button', { name: /^Enviar/ })
    await user.click(enviar)
    await user.click(enviar)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(cuerpos()[1]).toMatchObject({ session_id: SESION })
    await act(async () => { liberar(json(recomendaciones)) })
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
  })

  it('feedback con el mismo ID: limpia la selección anterior y actualiza las recomendaciones', async () => {
    const segunda = clonar(recomendaciones)
    segunda.recommendations[0]!.nombre = 'Nombre actualizado por el backend'
    const { user, cuerpos } = await montar(json(pregunta), json(recomendaciones), json(segunda))
    await responderDificultad(user)
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
    const primera = recomendaciones.recommendations[0]!
    await user.click(screen.getByRole('radio', { name: primera.nombre }))
    await user.click(screen.getByRole('radio', { name: 'Me interesa' }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    // Continuidad: se envía el session_id del último turno aceptado (los ejemplos oficiales provienen de sesiones distintas).
    expect(cuerpos()[2]).toEqual({ session_id: recomendaciones.session_id, respuesta: { pregunta_id: 'S6_feedback', codigos: ['me_interesa'], career_id: primera.career_id } })
    await screen.findByRole('heading', { level: 4, name: 'Nombre actualizado por el backend' })
    await waitFor(() => expect((screen.getByRole('radio', { name: 'Me interesa' }) as HTMLInputElement).checked).toBe(false))
  })

  it('409: estado de desincronización seguro, sin reintento ni envío a la pregunta desfasada', async () => {
    const { user, fetchMock } = await montar(json(pregunta), errorHttp(409, 'pregunta_desfasada', { pregunta_pendiente: 'S3_notas' }))
    await responderDificultad(user)
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/se desincronizó/)
    expect(within(alerta).queryByRole('button', { name: /Reintentar/ })).toBeNull()
    expect(within(alerta).getByRole('button', { name: /Empezar de nuevo/ })).toBeTruthy()
    const enviar = screen.getByRole('button', { name: /^Enviar/ })
    expect(enviar.hasAttribute('disabled') || enviar.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('409 con turno vigente: se resincroniza sin error, retira la respuesta rechazada y no inventa historial', async () => {
    const vigente = { ...clonar(recomendaciones), session_id: SESION }
    const { user, fetchMock } = await montar(json(pregunta), conflictoConTurno(vigente))
    const mensajes = screen.getByRole('log').childElementCount
    await responderDificultad(user)
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(within(screen.getByRole('log')).queryByText(/No sé qué me gusta/)).toBeNull()
    expect(screen.getByRole('log').childElementCount).toBe(mensajes)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('procesamiento incierto: no afirma que se descartó, no ofrece reintento y conserva la respuesta en el historial', async () => {
    const { user, fetchMock } = await montar(json(pregunta), new TypeError('Failed to fetch'))
    await responderDificultad(user)
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toMatch(/No sabemos si tu última respuesta llegó/)
    expect(alerta.textContent).not.toMatch(/no se envió|descart/i)
    expect(within(alerta).queryByRole('button', { name: /Reintentar/ })).toBeNull()
    expect(within(screen.getByRole('log')).getByText(/No sé qué me gusta/)).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('aviso de seguridad real: prioridad del aviso y solo la pregunta del protocolo', async () => {
    const s = servidor(json(aviso))
    render(<OrientationPage gateway={HttpGateway.desdeOrigen(ORIGEN, { fetch: s.fetchMock })} modo="solo" onSalir={vi.fn()} />)
    await screen.findByText(aviso.aviso!.texto)
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: aviso.pregunta!.texto })).toBeTruthy()
  })

  it('error real de conexión al iniciar: se muestra y no aparece ningún contenido local', async () => {
    const s = servidor(new TypeError('Failed to fetch'))
    render(<OrientationPage gateway={HttpGateway.desdeOrigen(ORIGEN, { fetch: s.fetchMock })} modo="solo" onSalir={vi.fn()} />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/No pudimos conectar/)
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })
})
