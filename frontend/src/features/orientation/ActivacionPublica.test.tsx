/** Activación pública: Landing → Onboarding → Orientación real con `VITE_API_BASE_URL` (HTTP simulado en el límite fetch). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import pregunta from '../../../contracts/d301f24/examples/turno-pregunta.json'
import retorno from '../../../contracts/d301f24/examples/turno-codigo-retorno.json'
import { HttpGateway } from './gateway/httpGateway'

const json = (cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json' } })

/** App calcula el gateway al importarse: se reimporta tras fijar la variable de entorno. */
async function cargarApp(base: string) {
  vi.stubEnv('VITE_API_BASE_URL', base)
  vi.resetModules()
  return (await import('@/App')).default
}

async function recorrerOnboarding(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole('button', { name: /Empezar a explorar/ })[0]!)
  await user.click(screen.getByRole('button', { name: /Continuar/ }))
  await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))
  await user.click(screen.getByRole('radio', { name: /Solo yo/ }))
  await user.click(screen.getByRole('button', { name: /Continuar/ }))
  await user.click(screen.getByRole('button', { name: /Comenzar orientación/ }))
}

beforeEach(() => { window.history.replaceState(null, '', '/'); window.sessionStorage.clear() })
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

describe('Gateway de producción', () => {
  it('sin VITE_API_BASE_URL (o inválida) no hay gateway; con ella, el HttpGateway real', async () => {
    const { gatewayProduccion } = await import('./gateway/produccion')
    vi.stubEnv('VITE_API_BASE_URL', '')
    expect(gatewayProduccion()).toBeNull()
    vi.stubEnv('VITE_API_BASE_URL', 'http://usuario:clave@ejemplo.test/api/v1')
    expect(gatewayProduccion()).toBeNull()
    vi.stubEnv('VITE_API_BASE_URL', 'http://127.0.0.1:8000/api/v1')
    expect(gatewayProduccion()).toBeInstanceOf(HttpGateway)
  })
})

describe('Recorrido público', { timeout: 30_000 }, () => {
  it('Landing → Onboarding → primer turno real anónimo (session_id null y modo elegido)', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(pregunta))
    const App = await cargarApp('http://127.0.0.1:8000/api/v1')
    const user = userEvent.setup()
    render(<App />)
    await recorrerOnboarding(user)
    expect(window.location.hash).toBe('#/orientacion')
    await screen.findByRole('heading', { level: 2, name: /complica/ }, { timeout: 5000 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('http://127.0.0.1:8000/api/v1/orientation/turn')
    expect(JSON.parse(String(init?.body))).toEqual({ session_id: null, modo: 'solo' })
  })

  it('backend caído: mensaje comprensible, sin datos de ejemplo ni fixtures', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const App = await cargarApp('http://127.0.0.1:8000')
    const user = userEvent.setup()
    render(<App />)
    await recorrerOnboarding(user)
    const alerta = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alerta.textContent).toMatch(/No pudimos conectar/)
    expect(within(alerta).getByRole('button', { name: /Reintentar/ })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2, name: /complica/ })).toBeNull()
    expect(document.body.textContent).not.toMatch(/fixture|simulad/i)
  })

  it('en público no se ofrece el código de retorno (retomar no está habilitado)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(retorno))
    const App = await cargarApp('http://127.0.0.1:8000')
    const user = userEvent.setup()
    render(<App />)
    await recorrerOnboarding(user)
    await screen.findByRole('heading', { name: /Retomar más tarde aún no está disponible/ }, { timeout: 5000 })
    expect(screen.queryByLabelText('Código de retorno')).toBeNull()
    // El backend también lo incluye en `agent_message`: se retira de ese texto.
    expect(retorno.agent_message).toContain(retorno.codigo_retorno!)
    expect(document.body.textContent).not.toContain(retorno.codigo_retorno!)
    expect(screen.getAllByText(/no disponible en esta versión/).length).toBeGreaterThan(0)
  })

  it('sin sesión en memoria (recarga en #/orientacion): no inventa recuperación', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    const App = await cargarApp('http://127.0.0.1:8000')
    act(() => { window.history.replaceState(null, '', '/#/orientacion') })
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'No hay una sesión activa' })).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
