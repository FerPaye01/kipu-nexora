/** S6 · Explicación real de NEXI y carreras incorporadas dentro de la tarjeta de feedback (fix/s6-feedback-ux). */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OrientationPage from './OrientationPage'
import { QuestionRenderer } from './questions/QuestionRenderer'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import { GatewayError, type ErrorOrientacion, type OrientationGateway, type ResultadoTurno } from './gateway/OrientationGateway'
import { ESTADO_INICIAL, reducer, type Accion, type EstadoOrientacion } from './model/estado'
import type { TurnoVista } from './model/vista'

// Sondas estructurales de prueba: no son carreras ni datos profesionales.
const estructura = (id: string) => ({
  id, nombre: `Estructura ${id}`, fuente: 'prueba', razon: 'Prueba de estructura', estadoEconomico: 'publica_o_beca' as const,
})
const s6 = (ids: string[], mensajeNexi = 'Mensaje inicial de prueba.'): TurnoVista =>
  ({ ...TURNOS_FIXTURE.feedback, status: 'ready', mensajeNexi, recomendaciones: ids.map(estructura) })
const inicial = s6(['test-a', 'test-b', 'test-c'])
const MENSAJE_REEMPLAZO = 'Mensaje de prueba del backend: cambié una opción por tu motivo.'
const reemplazo = s6(['test-a', 'test-d', 'test-c'], MENSAJE_REEMPLAZO)
const rechazo = { preguntaId: 'S6_feedback', codigos: ['muy_cara'], valor: null, careerId: 'test-b', message: null, omitida: false }

/** Estado tras iniciar en S6 y enviar un feedback (petición 2 pendiente). */
function enS6Enviando(): EstadoOrientacion {
  const pasos: Accion[] = [
    { tipo: 'INICIAR', peticion: 1 },
    { tipo: 'EXITO', peticion: 1, resultado: { sessionId: 's', turno: inicial } },
    { tipo: 'RESPONDER', peticion: 2, respuesta: rechazo, mensaje: { id: 'est-2', emisor: 'user', texto: 'Muy cara' } },
  ]
  return pasos.reduce(reducer, ESTADO_INICIAL)
}
const exito = (e: EstadoOrientacion, turno: TurnoVista) => reducer(e, { tipo: 'EXITO', peticion: e.peticion, resultado: { sessionId: 's', turno } })
const fallo = (e: EstadoOrientacion, error: ErrorOrientacion) => reducer(e, { tipo: 'FALLO', peticion: e.peticion, error })
const responderOtraVez = (e: EstadoOrientacion, peticion: number) =>
  reducer(e, { tipo: 'RESPONDER', peticion, respuesta: rechazo, mensaje: { id: `est-${peticion}`, emisor: 'user', texto: 'Muy cara' } })

describe('Novedad de S6 en el reducer', () => {
  it('la primera carga no marca carreras nuevas', () => {
    const e = reducer(reducer(ESTADO_INICIAL, { tipo: 'INICIAR', peticion: 1 }), { tipo: 'EXITO', peticion: 1, resultado: { sessionId: 's', turno: inicial } })
    expect(e.novedadS6).toBeNull()
  })

  it('feedback aceptado con reemplazo: guarda el agent_message real y solo la carrera incorporada', () => {
    const e = exito(enS6Enviando(), reemplazo)
    expect(e.novedadS6).toEqual({ mensaje: MENSAJE_REEMPLAZO, nuevas: ['test-d'] })
    // El mensaje sigue también en el historial conversacional.
    expect(e.mensajes.at(-1)).toMatchObject({ emisor: 'nexi', texto: MENSAJE_REEMPLAZO })
  })

  it('un reordenamiento no produce falsos positivos', () => {
    expect(exito(enS6Enviando(), s6(['test-c', 'test-a', 'test-b'], 'Reordené.')).novedadS6).toBeNull()
  })

  it('feedback sin cambios: no hay aviso y se retiran las etiquetas anteriores', () => {
    const conNovedad = exito(enS6Enviando(), reemplazo)
    const sinCambios = exito(responderOtraVez(conNovedad, 3), s6(['test-a', 'test-d', 'test-c'], 'Sin cambios.'))
    expect(sinCambios.novedadS6).toBeNull()
  })

  it.each<ErrorOrientacion>([{ tipo: 'red' }, { tipo: 'validacion', mensaje: 'Revisa tu respuesta.' }, { tipo: 'incierto' }])(
    'un error ($tipo) no crea ni modifica el aviso', error => {
      expect(fallo(enS6Enviando(), error).novedadS6).toBeNull()
      const conNovedad = exito(enS6Enviando(), reemplazo)
      expect(fallo(responderOtraVez(conNovedad, 3), error).novedadS6).toEqual(conNovedad.novedadS6)
    })

  it('409 con turno vigente: conserva la recuperación y no inventa novedades', () => {
    const e = fallo(enS6Enviando(), { tipo: 'pregunta_desfasada', pendiente: null, vigente: { sessionId: 's', turno: reemplazo } })
    expect(e.turno).toBe(reemplazo)
    expect(e.novedadS6).toBeNull()
  })

  it('salir de S6 retira el aviso y las etiquetas', () => {
    const conNovedad = exito(enS6Enviando(), reemplazo)
    expect(exito(responderOtraVez(conNovedad, 3), TURNOS_FIXTURE.texto_corto).novedadS6).toBeNull()
  })
})

describe('Tarjeta S6 en la orientación', () => {
  afterEach(() => { vi.restoreAllMocks() })

  const montar = async (responder: OrientationGateway['responder']) => {
    const g: OrientationGateway = {
      iniciar: vi.fn(async (): Promise<ResultadoTurno> => ({ sessionId: 'prueba', turno: inicial })),
      responder: vi.fn(responder),
    }
    const user = userEvent.setup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
    return { g, user }
  }
  const tarjetaS6 = () => screen.getByRole('heading', { level: 2, name: /Qué te parecen estas opciones/ }).closest('section')!
  const rechazar = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('radio', { name: 'Estructura test-b' }))
    await user.click(screen.getByRole('radio', { name: 'Muy cara' }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
  }

  it('sin etiquetas ni aviso en la primera carga', async () => {
    await montar(async () => ({ sessionId: 'prueba', turno: reemplazo }))
    expect(within(tarjetaS6()).queryByText('Nueva')).toBeNull()
    expect(within(tarjetaS6()).queryByText('NEXI actualizó tus opciones')).toBeNull()
  })

  it('tras un reemplazo muestra el agent_message real dentro de la tarjeta y «Nueva» solo en la carrera incorporada', async () => {
    const { g, user } = await montar(async () => ({ sessionId: 'prueba', turno: reemplazo }))
    await rechazar(user)
    await waitFor(() => expect(within(tarjetaS6()).getByText(MENSAJE_REEMPLAZO)).toBeTruthy())
    expect(g.responder).toHaveBeenCalledOnce()
    expect(vi.mocked(g.responder).mock.calls[0]![1]).toMatchObject({ codigos: ['muy_cara'], careerId: 'test-b' })
    const s6 = within(tarjetaS6())
    expect(s6.getByRole('status').textContent).toContain(MENSAJE_REEMPLAZO)
    expect(s6.getAllByText('Nueva')).toHaveLength(1)
    expect(s6.getByRole('radio', { name: /Estructura test-d/ }).closest('label')!.textContent).toContain('Nueva')
    expect(s6.getByRole('radio', { name: /Estructura test-a/ }).closest('label')!.textContent).not.toContain('Nueva')
    // El mensaje no se retira del historial y el foco queda en la tarjeta S6, no en el chat.
    expect(within(screen.getByRole('log')).getByText(MENSAJE_REEMPLAZO)).toBeTruthy()
    await waitFor(() => expect(tarjetaS6().contains(document.activeElement)).toBe(true))
  })

  it('un error HTTP no muestra aviso ni etiquetas', async () => {
    const { user } = await montar(async () => { throw new GatewayError({ tipo: 'validacion', mensaje: 'Respuesta no válida de prueba.' }) })
    await rechazar(user)
    await screen.findByText('Respuesta no válida de prueba.')
    expect(within(tarjetaS6()).queryByText('Nueva')).toBeNull()
    expect(within(tarjetaS6()).queryByText('NEXI actualizó tus opciones')).toBeNull()
  })

  it('«Listo, sigamos» es una acción aparte de los motivos y envía una sola vez', async () => {
    const { g, user } = await montar(() => new Promise(() => {}))
    expect(screen.queryByRole('radio', { name: /Listo, sigamos/ })).toBeNull()
    const continuar = screen.getByRole('button', { name: /Listo, sigamos/ })
    expect(continuar.closest('fieldset')).toBeNull()
    await user.dblClick(continuar)
    await user.click(continuar)
    await waitFor(() => expect(g.responder).toHaveBeenCalledOnce())
    expect(vi.mocked(g.responder).mock.calls[0]![1]).toMatchObject({ preguntaId: 'S6_feedback', codigos: ['continuar'], careerId: null, message: null })
  })

  it('el rechazo tampoco se envía dos veces', async () => {
    const { g, user } = await montar(() => new Promise(() => {}))
    await user.click(screen.getByRole('radio', { name: 'Estructura test-b' }))
    await user.click(screen.getByRole('radio', { name: 'Muy cara' }))
    await user.dblClick(screen.getByRole('button', { name: /^Enviar/ }))
    await waitFor(() => expect(g.responder).toHaveBeenCalledOnce())
  })
})

describe('«Listo, sigamos» conserva el comentario opcional (regresión)', () => {
  const conTexto = { ...TURNOS_FIXTURE.feedback.pregunta!, permiteTexto: true }
  const montarRenderer = () => {
    const onAnswer = vi.fn()
    render(<QuestionRenderer pregunta={conTexto} onAnswer={onAnswer} carrerasFeedback={[{ careerId: 'C27', nombre: 'Desarrollo de Software' }]} />)
    return { onAnswer, user: userEvent.setup() }
  }

  it('con comentario: lo envía en `message`, como antes de la mejora', async () => {
    const { onAnswer, user } = montarRenderer()
    await user.type(screen.getByRole('textbox', { name: /Quieres agregar algo/ }), 'Quiero opciones cerca de casa')
    await user.click(screen.getByRole('button', { name: /Listo, sigamos/ }))
    expect(onAnswer).toHaveBeenCalledOnce()
    expect(onAnswer.mock.calls[0]![0]).toEqual({
      preguntaId: 'S6_feedback', codigos: ['continuar'], valor: null, careerId: null, message: 'Quiero opciones cerca de casa', omitida: false,
    })
  })

  it('sin comentario: `message` nulo', async () => {
    const { onAnswer, user } = montarRenderer()
    await user.click(screen.getByRole('button', { name: /Listo, sigamos/ }))
    expect(onAnswer.mock.calls[0]![0]).toEqual({
      preguntaId: 'S6_feedback', codigos: ['continuar'], valor: null, careerId: null, message: null, omitida: false,
    })
  })
})
