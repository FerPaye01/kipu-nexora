import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import OrientationPage from './OrientationPage'
import { RiskNotice } from './ui/RiskNotice'
import { ResultadosPanel } from './ui/ResultadosPanel'
import { integridadResultados, preguntaActiva, type AvisoVista } from './model/resultados'
import { RECOMENDACION_DOCUMENTADA as c27 } from './fixtures/recomendacion.fixture'
import { RESULTADOS_ESPECIALES } from './fixtures/resultados.fixture'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import { useOrientacion } from './model/useOrientacion'
import { respuesta } from './questions/validacion'
import type { TurnoVista } from './model/vista'
import type { OrientationGateway } from './gateway/OrientationGateway'
import { GatewayError } from './gateway/OrientationGateway'

const aviso: AvisoVista = { tipo: 'riesgo', texto: 'Texto de prueba del componente, no oficial.', lineas: [{ nombre: 'Recurso de prueba', descripcion: 'Descripción de prueba' }] }
// Sondas estructurales de unidad: no son carreras, datos profesionales ni fixtures de desarrollo.
const estructuras = ['test-a', 'test-b', 'test-c'].map(id => ({
  id, nombre: 'Prueba de estructura', fuente: 'prueba', razon: 'Prueba de estructura', estadoEconomico: 'publica_o_beca' as const,
}))
const feedback = TURNOS_FIXTURE.feedback.pregunta!
const ready: TurnoVista = { ...TURNOS_FIXTURE.feedback, status: 'ready', recomendaciones: estructuras }
const protocolo: TurnoVista = { ...TURNOS_FIXTURE.opcion_unica, aviso,
  pregunta: { ...TURNOS_FIXTURE.opcion_unica.pregunta!, id: 'R_prueba', texto: 'Pregunta de prueba del protocolo' } }
function gateway(turno: TurnoVista): OrientationGateway {
  return { iniciar: vi.fn(async () => ({ sessionId: 'prueba', turno })),
    responder: vi.fn(async () => ({ sessionId: 'prueba', turno: TURNOS_FIXTURE.texto_corto })) }
}
afterEach(() => { delete document.documentElement.dataset.theme })

describe('Integridad de resultados y prioridad', () => {
  it.each([null, undefined, []].map(items => [items]))('detecta ausencia %s', items => expect(integridadResultados(items)).toBe('ausentes'))
  it.each([[null], [{ id: '' }], [c27, c27, c27], 'incorrecto'].map(items => [items]))('rechaza estructura/identidad inválida', items => expect(integridadResultados(items)).toBe('invalidos'))
  it('no acepta una o dos alternativas, ni tres sin explicación/procedencia', () => {
    expect(integridadResultados([c27])).toBe('incompletos')
    expect(integridadResultados([{ ...c27, familia: 'ilegible' }])).toBe('invalidos')
    expect(integridadResultados([{ ...c27, afinidades: [42] }])).toBe('invalidos')
    expect(integridadResultados(estructuras.slice(0, 2))).toBe('incompletos')
    expect(integridadResultados(estructuras.map(r => ({ ...r, razon: null })))).toBe('incompletos')
    expect(integridadResultados(estructuras.map(r => ({ ...r, fuente: null })))).toBe('incompletos')
    expect(integridadResultados(estructuras.map(r => ({ ...r, estadoEconomico: 'otro' })))).toBe('incompletos')
  })
  it('acepta la estructura mínima y conserva preguntas coexistentes', () => {
    expect(integridadResultados(estructuras)).toBe('validos')
    expect(preguntaActiva(ready)).toBe(feedback)
    const turno = { ...ready, pregunta: TURNOS_FIXTURE.texto_corto.pregunta }
    expect(preguntaActiva(turno)).toBe(turno.pregunta)
    expect(preguntaActiva({ ...ready, recomendaciones: [c27] })).toBeNull()
    expect(preguntaActiva({ ...ready, aviso })).toBeNull()
    expect(preguntaActiva(protocolo)).toBe(protocolo.pregunta)
  })
})
describe('Avisos y recuperación en el controlador existente', () => {
  it('prioriza aviso, foco y pregunta R_; permite continuar solo con códigos recibidos', async () => {
    const g = gateway({ ...protocolo, status: 'ready', recomendaciones: [c27] })
    const user = userEvent.setup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    const heading = await screen.findByRole('heading', { name: 'Podemos hacer una pausa' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.queryByText('Desarrollo de Software')).toBeNull()
    expect(screen.queryByText('No pudimos mostrar todas tus alternativas')).toBeNull()
    await user.click(screen.getByRole('radio', { name: /Entendido/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    await screen.findByRole('heading', { name: /Cuéntame/ })
    expect(g.responder).toHaveBeenCalledOnce()
    expect(screen.queryByText('Podemos hacer una pausa')).toBeNull()
  })
  it('aviso sin pregunta de protocolo oculta feedback y permite salir limpiamente', async () => {
    const onSalir = vi.fn()
    const g = gateway({ ...ready, aviso })
    render(<OrientationPage gateway={g} modo="solo" onSalir={onSalir} />)
    await screen.findByText('Podemos hacer una pausa')
    expect(screen.queryByText(feedback.texto)).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Salir de la experiencia' }))
    expect(onSalir).toHaveBeenCalledOnce()
    expect(g.responder).not.toHaveBeenCalled()
  })
  it('ready insuficiente con feedback no aparenta éxito ni envía automáticamente; reinicio manual', async () => {
    const g = gateway(RESULTADOS_ESPECIALES['ready-feedback']!)
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    const heading = await screen.findByRole('heading', { name: 'No pudimos mostrar todas tus alternativas' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.queryByText(feedback.texto)).toBeNull()
    expect(screen.queryByText('Fin de las preguntas.')).toBeNull()
    expect(g.iniciar).toHaveBeenCalledOnce()
    expect(g.responder).not.toHaveBeenCalled()
    await userEvent.setup().click(screen.getByRole('button', { name: /Empezar de nuevo/ }))
    await waitFor(() => expect(g.iniciar).toHaveBeenCalledTimes(2))
  })
  it('protege el envío directo ante ready inválido y ante aviso con feedback', async () => {
    const g = gateway({ ...ready, recomendaciones: [c27] })
    const { result } = renderHook(() => useOrientacion(g, 'solo'))
    act(() => result.current.iniciar())
    await waitFor(() => expect(result.current.estado.fase).toBe('listo'))
    act(() => result.current.responder(respuesta(feedback, { codigos: ['continuar'] })))
    expect(g.responder).not.toHaveBeenCalled()
  })
  it('feedback coexistente sigue habilitado; Listo, sigamos no envía carrera', async () => {
    const g = gateway(ready)
    const user = userEvent.setup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    await user.click(await screen.findByRole('radio', { name: /Listo, sigamos/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    await waitFor(() => expect(g.responder).toHaveBeenCalledOnce())
    expect(vi.mocked(g.responder).mock.calls[0]![1]).toMatchObject({ codigos: ['continuar'], careerId: null })
  })
  it('feedback: rechaza carrera ajena y acepta la identidad vigente', async () => {
    const g = gateway(ready)
    const { result } = renderHook(() => useOrientacion(g, 'solo'))
    act(() => result.current.iniciar())
    await waitFor(() => expect(result.current.estado.fase).toBe('listo'))
    act(() => result.current.responder(respuesta(feedback, { codigos: ['muy_cara'], careerId: 'ajena' })))
    expect(g.responder).not.toHaveBeenCalled()
    act(() => result.current.responder(respuesta(feedback, { codigos: ['muy_cara'], careerId: 'test-a' })))
    await waitFor(() => expect(g.responder).toHaveBeenCalledOnce())
  })

  it('bloquea motivos sin metadata confirmada tanto en UI como en controlador', async () => {
    const pregunta = { ...feedback, opciones: feedback.opciones.map(({ codigo, etiqueta, descripcion }) => ({ codigo, etiqueta, descripcion })) }
    const turno = { ...ready, pregunta }
    const g = gateway(turno)
    const user = userEvent.setup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    await user.click(await screen.findByRole('radio', { name: /Listo, sigamos/ }))
    expect(await screen.findByText('No podemos enviar este motivo hasta confirmar sus requisitos.')).toBeTruthy()
    expect((screen.getByRole('button', { name: /^Enviar/ }) as HTMLButtonElement).disabled).toBe(true)
    const { result } = renderHook(() => useOrientacion(g, 'solo'))
    act(() => result.current.iniciar())
    await waitFor(() => expect(result.current.estado.fase).toBe('listo'))
    act(() => result.current.responder(respuesta(pregunta, { codigos: ['continuar'] })))
    expect(g.responder).not.toHaveBeenCalled()
  })
  it('questioning no muestra recomendaciones previas y ausencia de pregunta permite reinicio', async () => {
    const g = gateway({ ...TURNOS_FIXTURE.opcion_unica, pregunta: null, recomendaciones: [c27] })
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    const heading = await screen.findByRole('heading', { name: 'No recibimos la siguiente pregunta' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.queryByText('Desarrollo de Software')).toBeNull()
    expect(g.responder).not.toHaveBeenCalled()
  })
  it('un aviso con error reutiliza reintento sin perder el mismo cuerpo', async () => {
    const g = gateway(protocolo)
    vi.mocked(g.responder).mockRejectedValueOnce(new GatewayError({ tipo: 'red' }))
    const user = userEvent.setup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    await user.click(await screen.findByRole('radio', { name: /Entendido/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    const alert = await screen.findByRole('alert')
    await waitFor(() => expect(document.activeElement).toBe(alert))
    expect((screen.getByRole('button', { name: /^Enviar/ }) as HTMLButtonElement).disabled).toBe(true)
    await user.click(screen.getByRole('button', { name: /Reintentar/ }))
    await waitFor(() => expect(g.responder).toHaveBeenCalledTimes(2))
    expect(vi.mocked(g.responder).mock.calls[0]![1]).toEqual(vi.mocked(g.responder).mock.calls[1]![1])
  })
})
describe('Presentación accesible', () => {
  it('renderiza textos recibidos y ausencias sin teléfonos o enlaces añadidos', () => {
    const { rerender, container } = render(<RiskNotice aviso={aviso} />)
    expect(screen.getByText(aviso.texto!)).toBeTruthy()
    expect(screen.getByText('Recurso de prueba')).toBeTruthy()
    expect(container.querySelector('a')).toBeNull()
    rerender(<RiskNotice aviso={{ tipo: 'riesgo', texto: '', lineas: [] }} />)
    expect(screen.getByText('El texto del aviso no está disponible.')).toBeTruthy()
  })
  it.each(['light', 'dark'])('axe: aviso y resultados ausentes en %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<main><h1>Prueba de componentes</h1><RiskNotice aviso={aviso} />
      <ResultadosPanel recomendaciones={[]} onReiniciar={vi.fn()} /></main>)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([])
  })
})
