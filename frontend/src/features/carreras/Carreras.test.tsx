import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import type { RecomendacionVista } from '@/features/orientation/model/recomendacion'
import { RECOMENDACION_DOCUMENTADA } from '@/features/orientation/fixtures/recomendacion.fixture'
import { DetalleCarrera, ComparadorCarreras, RecomendacionesExplorador } from './index'
import { duracion, pensionReferencial } from './model/presentacion'

// La primera es la carrera documentada; las demás son datos sintéticos solo para interacción.
const carreras: RecomendacionVista[] = [RECOMENDACION_DOCUMENTADA,
  { id: 'TEST2', nombre: 'Alternativa sintética dos', pensionMin: 350.75, pensionMax: 800.25 },
  { id: 'TEST3', nombre: 'Alternativa sintética tres', pensionMin: 0, pensionMax: null },
  { id: 'TEST4', nombre: 'Alternativa sintética cuatro' },
]
const primera = carreras[0]!
afterEach(() => { delete document.documentElement.dataset.theme })

describe('presentación fiel de datos', () => {
  it('preserva cero y decimales sin redondear ni calcular costos', () => {
    expect(pensionReferencial({ id: 'x', pensionMin: 0, pensionMax: 0 })).toBe('S/ 0 – S/ 0 al mes')
    expect(pensionReferencial(carreras[1]!)).toBe('S/ 350.75 – S/ 800.25 al mes')
    expect(pensionReferencial(carreras[2]!)).toContain('máxima no disponible')
    expect(pensionReferencial({ id: 'x', pensionMax: 800 })).toBe('Máxima: S/ 800 al mes · mínima no disponible')
  })
  it.each([[900, 0], [-1, NaN], [Infinity, -2]])('no corrige ni inventa importes inválidos %s/%s', (pensionMin, pensionMax) => {
    expect(pensionReferencial({ id: 'x', pensionMin, pensionMax })).toContain('Dato no disponible')
  })
  it('no convierte duración ausente en cero', () => {
    expect(duracion({ id: 'x' })).toBe('Dato no disponible')
    expect(duracion({ id: 'x', duracionAnios: 1 })).toBe('1 año')
  })
})

describe('detalle accesible de carrera', () => {
  it('abre por teclado, expone datos recibidos y restaura el foco con Escape', async () => {
    const user = userEvent.setup()
    render(<DetalleCarrera carrera={primera} />)
    const trigger = screen.getByRole('button', { name: `Ver detalle de ${primera.nombre}` })
    await user.tab()
    expect(document.activeElement).toBe(trigger)
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', { name: primera.nombre! })
    expect(within(dialog).getByText(primera.razon!)).toBeTruthy()
    expect(within(dialog).getByText(primera.familia!.inversion!)).toBeTruthy()
    expect(within(dialog).getByText(primera.familia!.consejo!)).toBeTruthy()
    expect(within(dialog).getByText(/oficial_manantial/)).toBeTruthy()
    expect(within(dialog).getByText(/no garantizan asequibilidad/)).toBeTruthy()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })
  it('declara todos los campos faltantes sin inventar información profesional', async () => {
    const user = userEvent.setup()
    render(<DetalleCarrera carrera={{ id: 'TEST' }} />)
    await user.click(screen.getByRole('button', { name: /Ver detalle/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getAllByText('Dato no disponible').length).toBeGreaterThan(8)
    expect(dialog.textContent).not.toMatch(/universidad|salario|100%|garantizado/i)
    await user.click(within(dialog).getByRole('button', { name: 'Volver a mis opciones' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
  it('mantiene navegación de foco dentro del modal', async () => {
    const user = userEvent.setup()
    render(<DetalleCarrera carrera={primera} />)
    await user.click(screen.getByRole('button', { name: /Ver detalle/ }))
    const dialog = await screen.findByRole('dialog')
    for (let i = 0; i < 5; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })
})

describe('selección y comparación', () => {
  it('selecciona dos y tres carreras, limita a tres y devuelve el foco al quitar', async () => {
    const user = userEvent.setup()
    render(<RecomendacionesExplorador recomendaciones={carreras} />)
    expect(screen.getByText('Selecciona dos o tres alternativas para ver sus diferencias.')).toBeTruthy()
    const checks = screen.getAllByRole('checkbox') as HTMLInputElement[]
    await user.click(checks[0]!)
    expect(screen.queryByRole('table')).toBeNull()
    await user.click(checks[1]!)
    expect(screen.getByRole('table').querySelectorAll('thead th')).toHaveLength(3)
    await user.click(checks[2]!)
    expect(screen.getByRole('table').querySelectorAll('thead th')).toHaveLength(4)
    expect(checks[3]!.disabled).toBe(true)
    await user.click(screen.getByRole('button', { name: `Quitar ${primera.nombre} de la comparación` }))
    expect(checks[0]!.checked).toBe(false)
    expect(document.activeElement).toBe(checks[0])
    expect(checks[3]!.disabled).toBe(false)
    await user.click(screen.getByRole('button', { name: /Quitar Alternativa sintética dos/ }))
    expect(screen.queryByRole('table')).toBeNull()
    expect(document.activeElement).toBe(checks[1])
  })
  it('permite selección por teclado y quitar mediante la casilla', async () => {
    const user = userEvent.setup()
    render(<RecomendacionesExplorador recomendaciones={carreras.slice(0, 3)} />)
    const check = screen.getAllByRole('checkbox')[0] as HTMLInputElement
    check.focus()
    await user.keyboard(' ')
    expect(check.checked).toBe(true)
    await user.keyboard(' ')
    expect(check.checked).toBe(false)
  })
  it('reinicia selección si cambia el conjunto recomendado y utiliza los valores nuevos', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<RecomendacionesExplorador recomendaciones={carreras.slice(0, 3)} />)
    await user.click(screen.getAllByRole('checkbox')[0]!)
    await user.click(screen.getAllByRole('checkbox')[1]!)
    rerender(<RecomendacionesExplorador recomendaciones={[{ ...primera, pensionMax: 123.45 }, carreras[1]!, carreras[2]!]} />)
    expect(within(screen.getByRole('table')).getByText(/S\/ 123.45/)).toBeTruthy()
    rerender(<RecomendacionesExplorador recomendaciones={carreras.slice(1)} />)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText('0 de 3 alternativas seleccionadas.')).toBeTruthy()
  })
  it('respeta disabled sin abrir detalle ni cambiar selección', () => {
    render(<RecomendacionesExplorador recomendaciones={carreras} disabled />)
    expect(screen.getAllByRole('checkbox').every(c => (c as HTMLInputElement).disabled)).toBe(true)
    expect(screen.getAllByRole('button').every(b => (b as HTMLButtonElement).disabled)).toBe(true)
  })
  it('explica ausencia y rechaza carreras repetidas', () => {
    const { rerender } = render(<RecomendacionesExplorador recomendaciones={[]} />)
    expect(screen.getByRole('status').textContent).toContain('Todavía no hay alternativas')
    rerender(<RecomendacionesExplorador recomendaciones={[primera, primera]} />)
    expect(screen.getByRole('status').textContent).toContain('repetidas')
  })
  it('conserva orden, costos y procedencia sin rankings', () => {
    render(<ComparadorCarreras carreras={carreras.slice(0, 3)} onQuitar={vi.fn()} />)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').slice(1).map(h => h.textContent))
      .toEqual(carreras.slice(0, 3).map(c => `${c.nombre}Quitar`))
    expect(within(table).getByText('S/ 350.75 – S/ 800.25 al mes')).toBeTruthy()
    expect(within(table).getByText(/máxima no disponible/)).toBeTruthy()
    expect(table.textContent).not.toMatch(/ganadora|salario|universidad|%/i)
    expect(screen.getByRole('region', { name: 'Tabla comparativa de carreras' }).tabIndex).toBe(0)
  })
  it.each(['light', 'dark'])('sin infracciones estructurales axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const user = userEvent.setup()
    const { container } = render(<RecomendacionesExplorador recomendaciones={carreras.slice(0, 3)} />)
    await user.click(screen.getAllByRole('checkbox')[0]!)
    await user.click(screen.getAllByRole('checkbox')[1]!)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([])
    await user.click(screen.getAllByRole('button', { name: /Ver detalle/ })[0]!)
    const dialog = await screen.findByRole('dialog')
    expect((await axe.run(dialog, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([])
  })
})
