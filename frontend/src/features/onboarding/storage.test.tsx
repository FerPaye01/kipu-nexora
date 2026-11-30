import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import { OnboardingPage } from './OnboardingPage'
import { stepHash } from './routes'
import { INITIAL_STATE, STORAGE_KEY, loadState, parseStored } from './storage'

const go = (hash: string) => act(() => { window.history.replaceState(null, '', '/' + hash); window.dispatchEvent(new HashChangeEvent('hashchange')) })
const stored = () => window.sessionStorage.getItem(STORAGE_KEY)
const put = (value: unknown) => window.sessionStorage.setItem(STORAGE_KEY, typeof value === 'string' ? value : JSON.stringify(value))
const h1 = () => screen.getByRole('heading', { level: 1 }).textContent

beforeEach(() => { window.history.replaceState(null, '', '/'); window.sessionStorage.clear() })
afterEach(() => { vi.restoreAllMocks() })

describe('Validación del estado guardado', () => {
  it.each([
    ['JSON corrupto', '{no-json'],
    ['no es objeto', '42'],
    ['versión incompatible', { v: 2, privacidadVista: true, modo: 'solo' }],
    ['sin versión', { privacidadVista: true, modo: 'solo' }],
    ['tipo inválido', { v: 1, privacidadVista: 'sí', modo: 'solo' }],
    ['modo no textual', { v: 1, privacidadVista: true, modo: 3 }],
  ])('descarta y limpia: %s', (_, value) => {
    put(value)
    expect(loadState()).toEqual(INITIAL_STATE)
    expect(stored()).toBeNull()
  })
  it('descarta modos no disponibles o desconocidos y conserva el avance', () => {
    expect(parseStored(JSON.stringify({ v: 1, privacidadVista: true, modo: 'familia_vivo' }))).toEqual({ privacidadVista: true, modo: null })
    expect(parseStored(JSON.stringify({ v: 1, privacidadVista: true, modo: 'otro' }))).toEqual({ privacidadVista: true, modo: null })
  })
  it('ignora campos extra al guardar (solo v, privacidadVista y modo)', async () => {
    put({ v: 1, privacidadVista: true, modo: 'solo', nombre: 'X' })
    go(stepHash('comenzar'))
    render(<OnboardingPage />)
    expect(JSON.parse(stored()!)).toEqual({ v: 1, privacidadVista: true, modo: 'solo' })
  })
})

describe('Persistencia y restauración', () => {
  it('guarda el avance y lo restaura al recargar', async () => {
    const user = userEvent.setup()
    go(stepHash('bienvenida'))
    const first = render(<OnboardingPage />)
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))
    await user.click(screen.getByRole('radio', { name: /Solo yo/ }))
    expect(JSON.parse(stored()!)).toEqual({ v: 1, privacidadVista: true, modo: 'solo' })
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    first.unmount()

    render(<OnboardingPage />) // recarga en el paso 4
    expect(window.location.hash).toBe(stepHash('comenzar'))
    expect(h1()).toBe('Todo listo para comenzar')
    expect(screen.getByText('Solo yo')).toBeTruthy()
  })

  it('con modo no disponible guardado, la guarda lleva a experiencia sin bucles', () => {
    put({ v: 1, privacidadVista: true, modo: 'familia_diferida' })
    go(stepHash('comenzar'))
    const replace = vi.spyOn(window.history, 'replaceState')
    const push = vi.spyOn(window.history, 'pushState')
    render(<OnboardingPage />)
    expect(window.location.hash).toBe(stepHash('experiencia'))
    expect(replace).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
    expect((screen.getByRole('radio', { name: /Solo yo/ }) as HTMLInputElement).checked).toBe(false)
  })

  it('funciona en memoria con almacenamiento bloqueado', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado') })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('bloqueado') })
    const user = userEvent.setup()
    go(stepHash('experiencia'))
    render(<OnboardingPage />)
    expect(h1()).toBe('Privacidad y autonomía')
    await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))
    await user.click(screen.getByRole('radio', { name: /Solo yo/ }))
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    expect(h1()).toBe('Todo listo para comenzar')
    await user.click(screen.getByRole('button', { name: /Salir/ }))
    expect(window.location.hash).toBe('#inicio')
  })
})

describe('Limpieza', () => {
  const saved = { v: 1, privacidadVista: true, modo: 'solo' }
  it('«Salir» borra el estado', async () => {
    put(saved)
    go(stepHash('comenzar'))
    render(<App />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Salir/ }))
    expect(stored()).toBeNull()
  })
  it('la marca NEXORA AI del onboarding borra el estado', async () => {
    put(saved)
    go(stepHash('comenzar'))
    render(<App />)
    await userEvent.setup().click(screen.getByRole('link', { name: /NEXORA AI/ }))
    expect(stored()).toBeNull()
  })
  it('volver a la Landing con el navegador conserva el avance; el CTA reinicia', async () => {
    put(saved)
    render(<App />) // Landing
    expect(stored()).not.toBeNull()
    await userEvent.setup().click(screen.getAllByRole('button', { name: /Empezar a explorar/ })[0]!)
    expect(h1()).toBe('Te damos la bienvenida a NEXORA')
    expect(JSON.parse(stored()!)).toEqual({ v: 1, privacidadVista: false, modo: null })
  })
  it('completar entrega { modo } tipado y borra el estado', async () => {
    put(saved)
    go(stepHash('comenzar'))
    const onComplete = vi.fn()
    render(<OnboardingPage onComplete={onComplete} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Comenzar orientación/ }))
    expect(onComplete).toHaveBeenCalledWith({ modo: 'solo' })
    expect(stored()).toBeNull()
  })
})
