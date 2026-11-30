import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { ComponentCatalog } from './ComponentCatalog'
import { OptionCard } from '@/shared/ui/OptionCard'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { ContentState } from '@/shared/ui/ContentState'

describe('Componentes compartidos', () => {
  it('selecciona una tarjeta con teclado y mantiene deshabilitada la otra', async () => {
    const user = userEvent.setup()
    render(<ComponentCatalog />)
    const option = screen.getByRole('checkbox', { name: /Opción de muestra/ })
    option.focus()
    await user.keyboard(' ')
    expect((option as HTMLInputElement).checked).toBe(true)
    await user.keyboard(' ')
    expect((option as HTMLInputElement).checked).toBe(false)
    expect((screen.getByRole('checkbox', { name: /Opción no disponible/ }) as HTMLInputElement).disabled).toBe(true)
  })
  it('asocia etiquetas, errores y controles HeroUI; permite selección por teclado', async () => {
    const user = userEvent.setup()
    render(<ComponentCatalog />)
    const input = screen.getByRole('textbox', { name: 'Texto de prueba' })
    await user.type(input, 'Ejemplo')
    expect((input as HTMLInputElement).value).toBe('Ejemplo')
    const invalid = screen.getByRole('textbox', { name: 'Campo con error' })
    expect(invalid.getAttribute('aria-invalid')).toBe('true')
    expect(invalid.getAttribute('aria-describedby')).toBeTruthy()
    const compact = screen.getByRole('radio', { name: 'Compacta' })
    compact.focus()
    await user.keyboard('{ArrowDown}')
    expect((screen.getByRole('radio', { name: 'Amplia' }) as HTMLInputElement).checked).toBe(true)
  })
  it('ejecuta reintento local y actualiza el progreso accesible', async () => {
    const user = userEvent.setup()
    render(<ComponentCatalog />)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(screen.getByText('Reintento demostrado')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Avanzar muestra' }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
  })
  it('impide reintentos duplicados y admite visual reemplazable para NEXI', async () => {
    const retry = vi.fn()
    const user = userEvent.setup()
    render(<><ContentState kind="error" title="Error de muestra" onRetry={retry} isRetrying /><NexiAvatar state="análisis" visual={<span>Visual de prueba</span>} /></>)
    await user.click(screen.getByRole('button', { name: 'Reintentando…' }))
    expect(retry).not.toHaveBeenCalled()
    expect(screen.getByText('Visual de prueba')).toBeTruthy()
    expect(screen.getByText('NEXI · análisis')).toBeTruthy()
  })
  it('la descripción de opción es accesible y una opción disabled no invoca cambios', async () => {
    const change = vi.fn()
    render(<OptionCard value="demo" label="Deshabilitada" description="Ayuda de muestra" checked={false} disabled onChange={change} />)
    const checkbox = screen.getByRole('checkbox')
    expect(document.getElementById(checkbox.getAttribute('aria-describedby')!)?.textContent).toBe('Ayuda de muestra')
    await userEvent.setup().click(checkbox)
    expect(change).not.toHaveBeenCalled()
  })
  for (const theme of ['light', 'dark']) {
    it('sin infracciones axe de estructura en tema ' + theme, async () => {
      document.documentElement.dataset.theme = theme
      const { container } = render(<main><ComponentCatalog /></main>)
      const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
      expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) }))).toEqual([])
    })
  }
})
