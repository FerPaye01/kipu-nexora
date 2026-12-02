import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import App from '@/App'
import { OnboardingPage } from './OnboardingPage'
import { resolveStep, stepHash } from './routes'

const go = (hash: string) => act(() => { window.history.replaceState(null, '', '/' + hash); window.dispatchEvent(new HashChangeEvent('hashchange')) })
const h1 = () => screen.getByRole('heading', { level: 1 })

beforeEach(() => { window.history.replaceState(null, '', '/'); window.sessionStorage.clear() })

describe('Rutas y guardas del onboarding', () => {
  const none = { privacidadVista: false, modo: null }
  it.each([
    ['#/onboarding/xyz', none, 'bienvenida'],
    ['#/onboarding', none, 'bienvenida'],
    ['#/onboarding/privacidad', none, 'privacidad'],
    ['#/onboarding/experiencia', none, 'privacidad'],
    ['#/onboarding/comenzar', none, 'privacidad'],
    ['#/onboarding/comenzar', { privacidadVista: true, modo: null }, 'experiencia'],
    ['#/onboarding/comenzar', { privacidadVista: true, modo: 'solo' }, 'comenzar'],
  ] as const)('%s → %s', (hash, state, expected) => {
    expect(resolveStep(hash, state)).toBe(expected)
  })
})

describe('Onboarding', () => {
  it('la Landing habilita ambos CTA hacia la bienvenida', async () => {
    const user = userEvent.setup()
    render(<App />)
    const ctas = screen.getAllByRole('button', { name: /Empezar a explorar/ })
    expect(ctas).toHaveLength(2)
    for (const cta of ctas) expect(cta.hasAttribute('disabled')).toBe(false)
    await user.click(ctas[0]!)
    expect(window.location.hash).toBe(stepHash('bienvenida'))
    expect(h1().textContent).toBe('Te damos la bienvenida a NEXORA')
  })

  it('recorre los cuatro pasos con foco, título, progreso y solo «Solo yo» disponible', async () => {
    const user = userEvent.setup()
    go(stepHash('bienvenida'))
    render(<OnboardingPage />)
    expect(document.activeElement).toBe(h1())
    expect(document.title).toMatch(/^Paso 1 de 4/)
    expect(screen.getByText('Paso 1 de 4')).toBeTruthy()
    expect(document.querySelector('input[type="text"], textarea')).toBeNull()

    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    expect(h1().textContent).toBe('Privacidad y autonomía')
    expect(screen.getByText(/aviso formal de privacidad/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))

    expect(window.location.hash).toBe(stepHash('experiencia'))
    const next = screen.getByRole('button', { name: /Continuar/ })
    expect(next.hasAttribute('disabled') || next.getAttribute('aria-disabled') === 'true').toBe(true)
    // Los modos familiares no disponibles ya no se muestran; se explica que la familia acompaña después.
    expect(screen.getAllByRole('radio')).toHaveLength(1)
    expect(screen.queryByRole('radio', { name: /familia/ })).toBeNull()
    expect(screen.getByText(/Tu familia puede acompañarte después/)).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: /Solo yo/ }))
    await user.click(screen.getByRole('button', { name: /Continuar/ }))

    expect(h1().textContent).toBe('Todo listo para comenzar')
    expect(document.activeElement).toBe(h1())
    expect(document.title).toMatch(/^Paso 4 de 4/)
    expect(screen.getByText('Solo yo')).toBeTruthy()
    const start = screen.getByRole('button', { name: /Comenzar orientación/ })
    expect(start.hasAttribute('disabled') || start.getAttribute('aria-disabled') === 'true').toBe(true)
    expect(document.getElementById(start.getAttribute('aria-describedby')!)?.textContent).toMatch(/próxima fase/)
  })

  it('«Atrás» usa el historial sin bucles y las guardas corrigen rutas con replace', async () => {
    const user = userEvent.setup()
    go(stepHash('bienvenida'))
    render(<OnboardingPage />)
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    const back = vi.spyOn(window.history, 'back')
    await user.click(screen.getByRole('button', { name: /Atrás/ }))
    expect(back).toHaveBeenCalledOnce()
    back.mockRestore()

    go(stepHash('comenzar'))
    expect(window.location.hash).toBe(stepHash('privacidad'))
    go('#/onboarding/desconocido')
    expect(window.location.hash).toBe(stepHash('bienvenida'))
  })

  it('entrega el modo a onComplete cuando existe', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    go(stepHash('bienvenida'))
    render(<OnboardingPage onComplete={onComplete} />)
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))
    await user.click(screen.getByRole('radio', { name: /Solo yo/ }))
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    await user.click(screen.getByRole('button', { name: /Comenzar orientación/ }))
    expect(onComplete).toHaveBeenCalledWith({ modo: 'solo' })
  })

  it('«Salir» vuelve a la Landing', async () => {
    const user = userEvent.setup()
    go(stepHash('bienvenida'))
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Salir/ }))
    expect(window.location.hash).toBe('#inicio')
    expect(h1().textContent).toBe('Tu futuro no se adivina. Se explora.')
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s (paso experiencia)', async theme => {
    document.documentElement.dataset.theme = theme
    const user = userEvent.setup()
    go(stepHash('bienvenida'))
    const { container } = render(<OnboardingPage />)
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    await user.click(screen.getByRole('button', { name: /Entendido, continuar/ }))
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations.map(v => v.id)).toEqual([])
  })
})
