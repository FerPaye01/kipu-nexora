import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import { FixtureGateway, FIN_SIMULADO, GUION_FIXTURE, SESION_SIMULADA } from './fixtures/fixtureGateway'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import { GatewayError, type OrientationGateway, type ResultadoTurno } from './gateway/OrientationGateway'
import { ESTADO_INICIAL, reducer } from './model/estado'
import { useOrientacion } from './model/useOrientacion'
import type { RespuestaVista } from './model/vista'
import { respuesta } from './questions/validacion'
import OrientationPage from './OrientationPage'

const aviso = TURNOS_FIXTURE.opcion_unica.pregunta!
const textoCorto = TURNOS_FIXTURE.texto_corto.pregunta!
const okAviso: RespuestaVista = respuesta(aviso, { codigos: ['entendido'] })
const resultado = (tipo: keyof typeof TURNOS_FIXTURE): ResultadoTurno => ({ sessionId: SESION_SIMULADA, turno: TURNOS_FIXTURE[tipo] })

function diferido<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const userBubbles = () => within(screen.getByRole('log')).queryAllByText(/Entendido, empecemos/)

async function montar(gateway = new FixtureGateway({ demoraMs: 0 }), tiempos?: { lentoMs: number; limiteMs: number }) {
  const onSalir = vi.fn()
  const user = userEvent.setup()
  render(<OrientationPage gateway={gateway} modo="solo" onSalir={onSalir} tiempos={tiempos} />)
  await screen.findByRole('heading', { level: 2, name: /Antes de empezar/ })
  const responderAviso = async () => {
    await user.click(screen.getByRole('radio', { name: /Entendido, empecemos/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
  }
  return { gateway, onSalir, user, responderAviso }
}

beforeEach(() => { window.history.replaceState(null, '', '/') })

describe('Reducer', () => {
  const enviando = reducer(reducer(reducer(ESTADO_INICIAL, { tipo: 'INICIAR', peticion: 1 }), { tipo: 'EXITO', peticion: 1, resultado: resultado('opcion_unica') }),
    { tipo: 'RESPONDER', peticion: 2, respuesta: okAviso, mensaje: { id: 'user-2', emisor: 'user', texto: 'Entendido' } })

  it('descarta respuestas obsoletas y envíos duplicados', () => {
    expect(reducer(enviando, { tipo: 'EXITO', peticion: 1, resultado: resultado('texto_corto') })).toBe(enviando)
    expect(reducer(enviando, { tipo: 'RESPONDER', peticion: 3, respuesta: okAviso, mensaje: { id: 'x', emisor: 'user', texto: 'x' } })).toBe(enviando)
  })
  it('un éxito actualiza turno, etapa, sesión e historial', () => {
    const s = reducer(enviando, { tipo: 'EXITO', peticion: 2, resultado: resultado('texto_corto') })
    expect(s.fase).toBe('pregunta')
    expect(s.turno?.etapa).toBe('S1')
    expect(s.sessionId).toBe(SESION_SIMULADA)
    expect(s.mensajes.map(m => m.emisor)).toEqual(['nexi', 'user', 'nexi'])
  })
  it('el reintento conserva el envío y no duplica el mensaje', () => {
    const fallo = reducer(enviando, { tipo: 'FALLO', peticion: 2, error: { tipo: 'red' } })
    const otra = reducer(fallo, { tipo: 'REINTENTAR', peticion: 3 })
    expect(otra.fase).toBe('enviando')
    expect(otra.pendiente).toEqual(enviando.pendiente)
    expect(otra.mensajes).toEqual(enviando.mensajes)
  })
  it('ready pasa a «listo»', () => {
    expect(reducer(enviando, { tipo: 'EXITO', peticion: 2, resultado: { sessionId: SESION_SIMULADA, turno: FIN_SIMULADO } }).fase).toBe('listo')
  })
})

describe('FixtureGateway (recorrido simulado)', () => {
  it('recorre el guion en orden fijo y termina sin recomendaciones', async () => {
    const g = new FixtureGateway({ demoraMs: 0 })
    const signal = new AbortController().signal
    let { turno } = await g.iniciar('solo', signal)
    for (const tipo of GUION_FIXTURE) {
      expect(turno.pregunta?.tipo).toBe(tipo)
      turno = (await g.responder(SESION_SIMULADA, respuesta(turno.pregunta!), signal)).turno
    }
    expect(turno).toBe(FIN_SIMULADO)
    expect(turno.__fixture).toBe(true)
  })
  it('responde 409 con la pregunta pendiente y 404 con otra sesión', async () => {
    const g = new FixtureGateway({ demoraMs: 0 })
    const signal = new AbortController().signal
    await g.iniciar('solo', signal)
    await expect(g.responder(SESION_SIMULADA, respuesta(textoCorto), signal)).rejects.toMatchObject({ detalle: { tipo: 'pregunta_desfasada', pendiente: aviso } })
    await expect(g.responder('otra', okAviso, signal)).rejects.toMatchObject({ detalle: { tipo: 'sesion_no_encontrada' } })
  })
})

describe('Controlador en la interfaz', () => {
  it('inicia, responde, actualiza etapa e historial', async () => {
    const { responderAviso } = await montar()
    expect(screen.getByText('Inicio').getAttribute('aria-current')).toBe('step')
    await responderAviso()
    await screen.findByRole('heading', { level: 2, name: /Cuéntame/ })
    expect(screen.getByText('Contexto').getAttribute('aria-current')).toBe('step')
    expect(userBubbles()).toHaveLength(1)
  })

  it('error de red y reintento del mismo envío sin duplicar el mensaje', async () => {
    const { gateway, user, responderAviso } = await montar()
    const spy = vi.spyOn(gateway, 'responder')
    gateway.programarFallo({ tipo: 'red' })
    await responderAviso()
    expect((await screen.findByRole('alert')).textContent).toMatch(/No pudimos conectar/)
    await user.click(screen.getByRole('button', { name: /Reintentar/ }))
    await screen.findByRole('heading', { level: 2, name: /Cuéntame/ })
    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy.mock.calls[1]![1]).toEqual(spy.mock.calls[0]![1])
    expect(userBubbles()).toHaveLength(1)
  })

  it('404: «Empezar de nuevo» crea otra sesión desde el inicio', async () => {
    const { gateway, user, responderAviso } = await montar()
    gateway.programarFallo({ tipo: 'sesion_no_encontrada' })
    await responderAviso()
    await user.click(await screen.findByRole('button', { name: /Empezar de nuevo/ }))
    await screen.findByRole('heading', { level: 2, name: /Antes de empezar/ })
    expect(userBubbles()).toHaveLength(0)
  })

  it('409: muestra la pregunta pendiente sin error y retira la respuesta no aceptada', async () => {
    const { gateway, responderAviso } = await montar()
    gateway.programarFallo({ tipo: 'pregunta_desfasada', pendiente: textoCorto })
    await responderAviso()
    await screen.findByRole('heading', { level: 2, name: /Cuéntame/ })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(userBubbles()).toHaveLength(0)
  })

  it('422: mantiene la pregunta con el mensaje del backend', async () => {
    const { gateway, responderAviso } = await montar()
    gateway.programarFallo({ tipo: 'validacion', mensaje: 'Código inválido.' })
    await responderAviso()
    expect((await screen.findByRole('alert')).textContent).toBe('Código inválido.')
    expect(screen.getByRole('heading', { level: 2, name: /Antes de empezar/ })).toBeTruthy()
    expect((screen.getByRole('radio', { name: /Entendido/ }) as HTMLInputElement).checked).toBe(true)
    expect(userBubbles()).toHaveLength(0)
  })

  it('429: mensaje y reintento', async () => {
    const { gateway, user, responderAviso } = await montar()
    gateway.programarFallo({ tipo: 'demasiadas_solicitudes' })
    await responderAviso()
    expect((await screen.findByRole('alert')).textContent).toMatch(/Vamos muy rápido/)
    await user.click(screen.getByRole('button', { name: /Reintentar/ }))
    await screen.findByRole('heading', { level: 2, name: /Cuéntame/ })
  })

  it('espera lenta y tiempo agotado → error de red reintentable', async () => {
    const lento: OrientationGateway = {
      iniciar: () => Promise.resolve(resultado('opcion_unica')),
      responder: (_s, _r, signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('x', 'AbortError')))),
    }
    const { responderAviso } = await montar(lento as FixtureGateway, { lentoMs: 20, limiteMs: 80 })
    await responderAviso()
    expect(await screen.findByText('NEXI sigue pensando…')).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toMatch(/No pudimos conectar/)
  })

  it('«Salir» pide confirmación y limpia la sesión', async () => {
    const { user, onSalir } = await montar()
    await user.click(screen.getByRole('button', { name: /^Salir/ }))
    await user.click(screen.getByRole('button', { name: 'Seguir aquí' }))
    expect(onSalir).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /^Salir/ }))
    await user.click(within(screen.getByRole('group', { name: 'Confirmar salida' })).getByRole('button', { name: 'Salir' }))
    expect(onSalir).toHaveBeenCalledOnce()
  })
})

describe('Concurrencia y limpieza (hook)', () => {
  it('bloquea envíos duplicados y valida antes de enviar', async () => {
    const pendiente = diferido<ResultadoTurno>()
    const gateway: OrientationGateway = { iniciar: () => Promise.resolve(resultado('opcion_unica')), responder: vi.fn(() => pendiente.promise) }
    const { result } = renderHook(() => useOrientacion(gateway, 'solo'))
    act(() => result.current.iniciar())
    await waitFor(() => expect(result.current.estado.fase).toBe('pregunta'))

    act(() => result.current.responder(respuesta(aviso, { codigos: ['inventado'] })))
    expect(gateway.responder).not.toHaveBeenCalled()
    expect(result.current.estado.error?.tipo).toBe('validacion')

    act(() => { result.current.responder(okAviso); result.current.responder(okAviso) })
    act(() => result.current.responder(okAviso))
    expect(gateway.responder).toHaveBeenCalledTimes(1)
    expect(result.current.estado.mensajes.filter(m => m.emisor === 'user')).toHaveLength(1)
    await act(async () => { pendiente.resolve(resultado('texto_corto')) })
    expect(result.current.estado.turno?.pregunta?.id).toBe('S1_descripcion')
  })

  it('descarta la respuesta tardía de una sesión reiniciada', async () => {
    const primera = diferido<ResultadoTurno>()
    const segunda = diferido<ResultadoTurno>()
    const llamadas = [primera, segunda]
    // Este gateway ignora la cancelación para simular una respuesta que llega tarde.
    const gateway: OrientationGateway = { iniciar: () => llamadas.shift()!.promise, responder: vi.fn() }
    const { result } = renderHook(() => useOrientacion(gateway, 'solo'))
    act(() => result.current.iniciar())
    act(() => result.current.reiniciar())
    await act(async () => { segunda.resolve(resultado('opcion_unica')) })
    await act(async () => { primera.resolve(resultado('dilema')) })
    expect(result.current.estado.turno?.pregunta?.id).toBe('S0_aviso')
    expect(result.current.estado.mensajes).toHaveLength(1)
  })

  it('limpiar borra la sesión de memoria y descarta lo pendiente', async () => {
    const pendiente = diferido<ResultadoTurno>()
    const gateway: OrientationGateway = { iniciar: () => pendiente.promise, responder: vi.fn() }
    const { result } = renderHook(() => useOrientacion(gateway, 'solo'))
    act(() => result.current.iniciar())
    act(() => result.current.limpiar())
    await act(async () => { pendiente.resolve(resultado('opcion_unica')) })
    expect(result.current.estado).toEqual(ESTADO_INICIAL)
  })

  it('un GatewayError desconocido o excepción cuenta como error de red', async () => {
    const gateway: OrientationGateway = { iniciar: () => Promise.reject(new Error('boom')), responder: vi.fn() }
    const { result } = renderHook(() => useOrientacion(gateway, 'solo'))
    act(() => result.current.iniciar())
    await waitFor(() => expect(result.current.estado.error).toEqual({ tipo: 'red' }))
    expect(new GatewayError({ tipo: 'red' }).detalle.tipo).toBe('red')
  })
})

describe('Rutas de producción', () => {
  it('#/orientacion sin sesión no finge recuperación y lleva al onboarding', async () => {
    window.history.replaceState(null, '', '/#/orientacion')
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'No hay una sesión activa' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Empezar de nuevo/ }))
    expect(window.location.hash).toBe('#/onboarding/bienvenida')
  })
})
