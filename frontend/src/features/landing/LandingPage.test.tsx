import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { LandingPage } from './LandingPage'
import { buildNexiManifest } from '@/shared/assets/nexi/nexi-assets'

describe('Landing Page', () => {
  it('muestra un único h1 con el mensaje principal y las secciones requeridas', () => {
    render(<LandingPage />)
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1).toHaveLength(1)
    expect(h1[0]?.textContent).toBe('Tu futuro no se adivina. Se explora.')
    for (const name of ['Tres pasos, a tu ritmo', 'Claridad para elegir, sin presión', 'Una conversación en casa, no un veredicto', 'Tus datos y tu decisión te pertenecen', 'Tu camino empieza explorando'])
      expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
    for (const step of ['Conócete', 'Explora', 'Proyecta']) expect(screen.getByRole('heading', { level: 3, name: step })).toBeTruthy()
    expect(screen.getByRole('contentinfo').textContent).toContain('KIPU LABS')
  })

  it('no tiene enlaces internos rotos', () => {
    const { container } = render(<LandingPage />)
    const anchors = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map(a => a.getAttribute('href')!)
    expect(anchors.length).toBeGreaterThan(0)
    for (const href of anchors.filter(h => h !== '#catalogo')) expect(container.querySelector(href), href).not.toBeNull()
  })

  it('deshabilita el CTA sin onboarding y lo explica; lo habilita cuando existe', async () => {
    const { unmount } = render(<LandingPage />)
    const disabled = screen.getAllByRole('button', { name: /Empezar a explorar/ })
    expect(disabled).toHaveLength(2)
    for (const button of disabled) {
      expect(button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true').toBe(true)
      expect(document.getElementById(button.getAttribute('aria-describedby')!)?.textContent).toMatch(/próxima fase/)
    }
    unmount()
    const onStart = vi.fn()
    render(<LandingPage onStart={onStart} />)
    await userEvent.setup().click(screen.getAllByRole('button', { name: /Empezar a explorar/ })[0]!)
    expect(onStart).toHaveBeenCalledOnce()
    expect(screen.queryByText(/próxima fase/)).toBeNull()
  })

  it('NEXI del Hero: fallback sin asset, imagen decorativa con asset y fallback ante error', () => {
    const { container, unmount } = render(<LandingPage manifest={buildNexiManifest({})} />)
    expect(screen.getByTestId('hero-nexi-fallback')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
    unmount()
    render(<LandingPage manifest={buildNexiManifest({ './hero.webp': '/hero.webp' })} />)
    const img = screen.getByTestId('hero-nexi').querySelector('img')!
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('width')).toBe('1024')
    fireEvent.error(img)
    expect(screen.getByTestId('hero-nexi-fallback')).toBeTruthy()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<LandingPage />)
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations.map(v => v.id)).toEqual([])
  })
})
