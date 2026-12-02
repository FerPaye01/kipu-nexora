/** 04.5.5 · NEXI Challenges bajo resultados válidos, dentro de la orientación (integración en memoria). */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import OrientationPage from './OrientationPage'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import { RECOMENDACION_DOCUMENTADA } from './fixtures/recomendacion.fixture'
import type { OrientationGateway, ResultadoTurno } from './gateway/OrientationGateway'
import type { AvisoVista } from './model/resultados'
import type { TurnoVista } from './model/vista'

// Sondas estructurales de prueba (como en ResultadosEspeciales.test): no son carreras ni datos profesionales.
const estructuras = ['test-a', 'test-b', 'test-c'].map(id => ({
  id, nombre: `Estructura ${id}`, fuente: 'prueba', razon: 'Prueba de estructura', estadoEconomico: 'publica_o_beca' as const,
}))
const ready: TurnoVista = { ...TURNOS_FIXTURE.feedback, status: 'ready', recomendaciones: estructuras }
const aviso: AvisoVista = { tipo: 'riesgo', texto: 'Texto de prueba del componente, no oficial.', lineas: [] }

function gateway(turno: TurnoVista, responder?: OrientationGateway['responder']): OrientationGateway {
  return { iniciar: vi.fn(async (): Promise<ResultadoTurno> => ({ sessionId: 'prueba', turno })), responder: vi.fn(responder ?? (async () => ({ sessionId: 'prueba', turno: TURNOS_FIXTURE.texto_corto }))) }
}
const montar = async (turno: TurnoVista, responder?: OrientationGateway['responder']) => {
  const g = gateway(turno, responder)
  const user = userEvent.setup()
  render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
  // El panel de resultados es un chunk diferido: la primera carga en frío puede superar 1 s en jsdom.
  await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
  return { g, user }
}
const verRetos = () => screen.findByRole('button', { name: /Ver retos/ })

afterEach(() => { vi.restoreAllMocks(); delete document.documentElement.dataset.theme })

describe('Selector bajo resultados válidos', () => {
  it('aparece debajo de las recomendaciones, es opcional y aclara que no las modifica', async () => {
    await montar(ready)
    const boton = await verRetos()
    const titulo = screen.getByRole('heading', { level: 3, name: /NEXI Challenges/ })
    expect(screen.getByText(/jugar no modifica tus recomendaciones/)).toBeTruthy()
    const ultimaTarjeta = screen.getByRole('heading', { level: 4, name: 'Estructura test-c' })
    expect(ultimaTarjeta.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Retos disponibles' })).getAllByRole('listitem').map(li => li.textContent?.trim()))
      .toEqual(['Conecta la solución', 'Diseña tu espacio', 'Tu primer emprendimiento'])
    expect(boton.getAttribute('aria-haspopup')).toBe('dialog')
  })

  it('jugar conserva recomendaciones, historial y feedback pendiente, sin peticiones ni persistencia; al cerrar restaura el foco', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const { g, user } = await montar(ready)
    await user.click(screen.getByRole('radio', { name: /Listo, sigamos/ }))
    const mensajes = screen.getByRole('log').childElementCount

    await user.click(await verRetos())
    await user.click(await screen.findByRole('button', { name: /Elegir.*Tu primer emprendimiento/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.type(await screen.findByRole('textbox', { name: 'Cantidad de Galletas' }), '5')
    await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    await user.click(screen.getByRole('button', { name: /Terminar aquí/ }))
    await user.click(screen.getByRole('button', { name: 'Omitir' }))
    expect(screen.getByRole('heading', { level: 2, name: /Terminaste/ })).toBeTruthy()

    // Repetición: otro reto y abandono, dentro del mismo panel.
    await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    await user.click(screen.getByRole('button', { name: /Elegir.*Conecta la solución/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: /Salir del reto/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Saliste del reto' })).toBeTruthy()

    expect(screen.getByRole('dialog')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Volver a mis opciones/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /Ver retos/ })))
    expect(screen.getAllByRole('heading', { level: 4, name: /^Estructura test-/ })).toHaveLength(3)
    expect((screen.getByRole('radio', { name: /Listo, sigamos/ }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('log').childElementCount).toBe(mensajes)
    expect(g.iniciar).toHaveBeenCalledTimes(1)
    expect(g.responder).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()

    // Reabrir empieza desde el selector.
    await user.click(screen.getByRole('button', { name: /Ver retos/ }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Elige un minireto' })).toBeTruthy()
  })

  it('el feedback sigue funcionando tras jugar (mismo turno y misma pregunta)', async () => {
    const { g, user } = await montar(ready)
    await user.click(await verRetos())
    await screen.findByRole('heading', { level: 2, name: 'Elige un minireto' })
    await user.click(screen.getByRole('button', { name: /Volver a mis opciones/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.click(screen.getByRole('radio', { name: /Listo, sigamos/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    await waitFor(() => expect(g.responder).toHaveBeenCalledTimes(1))
    expect((g.responder as ReturnType<typeof vi.fn>).mock.calls[0]![1]).toMatchObject({ preguntaId: 'S6_feedback', codigos: ['continuar'], careerId: null })
  })

  it('mientras se espera la respuesta del feedback, no se pueden abrir retos', async () => {
    const { user } = await montar(ready, () => new Promise(() => {}))
    await user.click(screen.getByRole('radio', { name: /Listo, sigamos/ }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    await waitFor(() => {
      const boton = screen.getByRole('button', { name: /Ver retos/ })
      expect(boton.hasAttribute('disabled') || boton.getAttribute('aria-disabled') === 'true').toBe(true)
    })
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s (selector abierto)', async theme => {
    document.documentElement.dataset.theme = theme
    const { user } = await montar(ready)
    await user.click(await verRetos())
    await screen.findByRole('heading', { level: 2, name: 'Elige un minireto' })
    const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations.map(v => v.id)).toEqual([])
  })
})

describe('Sin selector cuando no corresponde', () => {
  const sinSelector = async (turno: TurnoVista, titulo: RegExp) => {
    render(<OrientationPage gateway={gateway(turno)} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: titulo }, { timeout: 5000 })
    expect(screen.queryByText(/NEXI Challenges/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Ver retos/ })).toBeNull()
  }
  it('resultados ausentes', () => sinSelector({ ...ready, recomendaciones: [] }, /No pudimos mostrar/))
  it('resultados insuficientes (solo el ejemplo C27)', () => sinSelector({ ...ready, recomendaciones: [RECOMENDACION_DOCUMENTADA] }, /No pudimos mostrar/))
  it('resultados inválidos (identidad duplicada)', () => sinSelector({ ...ready, recomendaciones: [estructuras[0]!, estructuras[0]!, estructuras[1]!] }, /No pudimos mostrar/))
  it('aviso de seguridad prioritario, aunque los resultados sean válidos', async () => {
    render(<OrientationPage gateway={gateway({ ...ready, aviso })} modo="solo" onSalir={vi.fn()} />)
    await screen.findByText('Texto de prueba del componente, no oficial.')
    expect(screen.queryByText(/NEXI Challenges/)).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Caminos para explorar' })).toBeNull()
  })
})
