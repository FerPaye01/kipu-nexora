/** 05.2 · Pestañas «Tus opciones» / «Tu perfil» dentro de la orientación (integración en memoria). */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { PERFILES_FIXTURE } from '@/features/perfil/fixtures/perfiles.fixture'
import OrientationPage from './OrientationPage'
import { TURNOS_FIXTURE } from './fixtures/preguntas.fixture'
import type { OrientationGateway } from './gateway/OrientationGateway'
import { ESTADO_INICIAL, reducer } from './model/estado'
import type { TurnoVista } from './model/vista'
import { respuesta } from './questions/validacion'

// Sondas estructurales de prueba (no son carreras); perfil: fixture oficial P01.
const estructuras = ['test-a', 'test-b', 'test-c'].map(id => ({
  id, nombre: `Estructura ${id}`, fuente: 'prueba', razon: 'Prueba de estructura', estadoEconomico: 'publica_o_beca' as const,
}))
const ready: TurnoVista = { ...TURNOS_FIXTURE.feedback, status: 'ready', recomendaciones: estructuras, perfil: PERFILES_FIXTURE.P01 }
const gateway = (inicial: TurnoVista, siguiente: TurnoVista = TURNOS_FIXTURE.texto_corto): OrientationGateway => ({
  iniciar: vi.fn(async () => ({ sessionId: 'prueba', turno: inicial })),
  responder: vi.fn(async () => ({ sessionId: 'prueba', turno: siguiente })),
})
const montar = async (g: OrientationGateway) => {
  const user = userEvent.setup()
  render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
  return user
}
const pestana = (nombre: string) => screen.getByRole('tab', { name: nombre })
/** Espera a que los resultados diferidos estén montados: al llegar un turno, la app enfoca su encabezado (comportamiento previsto). */
const resultadosListos = async () => {
  await screen.findByRole('tablist', { name: 'Resultados de tu orientación' }, { timeout: 5000 })
  await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
  // Vacía los efectos pasivos de montaje (foco de llegada) antes de que la prueba interactúe.
  await act(async () => { await new Promise(r => setTimeout(r, 0)) })
}

// Los paneles son chunks diferidos (desde 05.3 el perfil incluye Recharts). Se precargan para que la primera
// transformación en frío de Vitest no consuma los tiempos de espera de las aserciones; no cambia el comportamiento probado.
beforeAll(async () => {
  await Promise.all([
    import('./ui/ResultadosPanel'),
    import('@/features/perfil/ui/PerfilPanel'),
    import('@/features/perfil/ui/charts/NotasChart'),
    import('@/features/perfil/ui/charts/PresupuestoChart'),
  ])
}, 60_000)

afterEach(() => { vi.restoreAllMocks(); delete document.documentElement.dataset.theme })

describe('Pestañas de resultados', () => {
  it('ARIA y teclado: flechas, Inicio y Fin con foco itinerante', async () => {
    const user = await montar(gateway(ready))
    await resultadosListos()
    expect(pestana('Tus opciones').getAttribute('aria-selected')).toBe('true')
    expect(pestana('Tu perfil').getAttribute('tabindex')).toBe('-1')
    pestana('Tus opciones').focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(pestana('Tu perfil'))
    expect(pestana('Tu perfil').getAttribute('aria-selected')).toBe('true')
    expect(await screen.findByRole('heading', { level: 2, name: 'Tu perfil' }, { timeout: 5000 })).toBeTruthy()
    await user.keyboard('{Home}')
    expect(pestana('Tus opciones').getAttribute('aria-selected')).toBe('true')
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(pestana('Para tu familia'))
    const panel = screen.getByRole('tabpanel')
    expect(panel.getAttribute('aria-labelledby')).toBe(pestana('Para tu familia').id)
  })

  it('cambiar de pestaña conserva recomendaciones, historial y feedback pendiente, sin peticiones ni persistencia', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const g = gateway(ready)
    const user = await montar(g)
    await resultadosListos()
    await user.click(screen.getByRole('radio', { name: /Listo, sigamos/ }))
    const mensajes = screen.getByRole('log').childElementCount

    await user.click(pestana('Tu perfil'))
    await screen.findByRole('heading', { level: 2, name: 'Tu perfil' })
    expect(screen.queryByRole('radio', { name: /Listo, sigamos/ })).toBeNull() // pregunta oculta, no desmontada
    expect(screen.queryByRole('heading', { name: 'Caminos para explorar' })).toBeNull()
    expect(screen.getByText('Te interesa: tecnología, programar y videojuegos.')).toBeTruthy()

    await user.click(pestana('Tus opciones'))
    expect(screen.getAllByRole('heading', { level: 4, name: /^Estructura test-/ })).toHaveLength(3)
    expect((screen.getByRole('radio', { name: /Listo, sigamos/ }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('log').childElementCount).toBe(mensajes)
    await user.click(pestana('Tu perfil'))
    expect(screen.getByRole('heading', { level: 2, name: 'Tu perfil' })).toBeTruthy() // se conserva montado
    expect(g.responder).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
  })

  it('sin perfil del backend, «Tu perfil» muestra el estado ausente', async () => {
    const user = await montar(gateway({ ...ready, perfil: null }))
    await resultadosListos()
    await user.click(pestana('Tu perfil'))
    expect((await screen.findByText('Todavía no tenemos información para tu perfil.')).getAttribute('role')).toBe('status')
  })

  it('las prioridades declaradas en la sesión aparecen en el mapa (dilema aceptado → ready)', async () => {
    const g = gateway(TURNOS_FIXTURE.dilema, ready)
    const user = await montar(g)
    await user.click(await screen.findByRole('radio', { name: 'Algo que me encanta, aunque me cueste' }))
    await user.click(screen.getByRole('button', { name: /^Enviar/ }))
    await resultadosListos()
    await user.click(pestana('Tu perfil'))
    const prioridades = (await screen.findByRole('heading', { level: 4, name: 'Prioridades' })).closest('section')!
    expect(within(prioridades).getByText('Algo que me encanta, aunque me cueste')).toBeTruthy()
  })

  it('aviso de seguridad prioritario: sin pestañas aunque los resultados sean válidos', async () => {
    await montar(gateway({ ...ready, aviso: { tipo: 'riesgo', texto: 'Texto de prueba del componente, no oficial.', lineas: [] } }))
    await screen.findByText('Texto de prueba del componente, no oficial.')
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('resultados insuficientes: sin pestañas', async () => {
    await montar(gateway({ ...ready, recomendaciones: estructuras.slice(0, 2) }))
    await screen.findByRole('heading', { name: /No pudimos mostrar/ }, { timeout: 5000 })
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s (pestaña perfil)', async theme => {
    document.documentElement.dataset.theme = theme
    const user = await montar(gateway(ready))
    await resultadosListos()
    await user.click(pestana('Tu perfil'))
    await screen.findByRole('heading', { level: 2, name: 'Tu perfil' })
    expect((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})

describe('Declaraciones en el controlador', () => {
  it('se registran solo al aceptar la respuesta y se borran al reiniciar', () => {
    const dilema = TURNOS_FIXTURE.dilema.pregunta!
    let s = reducer(reducer(ESTADO_INICIAL, { tipo: 'INICIAR', peticion: 1 }), { tipo: 'EXITO', peticion: 1, resultado: { sessionId: 's', turno: TURNOS_FIXTURE.dilema } })
    s = reducer(s, { tipo: 'RESPONDER', peticion: 2, respuesta: respuesta(dilema, { codigos: ['b'] }), mensaje: { id: 'u', emisor: 'user', texto: 'x' } })
    expect(s.declaraciones).toEqual([])
    const fallo = reducer(s, { tipo: 'FALLO', peticion: 2, error: { tipo: 'validacion' } })
    expect(fallo.declaraciones).toEqual([])
    s = reducer(s, { tipo: 'EXITO', peticion: 2, resultado: { sessionId: 's', turno: ready } })
    expect(s.declaraciones).toEqual([{ preguntaId: 'S4_gusto_vs_facilidad', pregunta: '¿Qué prefieres?', categoria: 'prioridad', etiquetas: ['Algo que me gusta y se me da fácil'] }])
    expect(reducer(s, { tipo: 'REINICIAR' }).declaraciones).toEqual([])
  })
})

describe('Laboratorio de perfil', () => {
  it('#/dev/perfil muestra fixtures oficiales con aviso y sin datos excluidos', async () => {
    window.history.replaceState(null, '', '/#/dev/perfil')
    const { default: App } = await import('@/App')
    render(<App />)
    expect((await screen.findByRole('note')).textContent).toMatch(/perfiles ficticios oficiales P01–P10/)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Tu perfil' })).toBeTruthy())
    expect(document.body.textContent).not.toContain('Lima')
    window.history.replaceState(null, '', '/')
  })
})
