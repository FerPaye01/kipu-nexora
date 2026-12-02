/** 05.3 · Visualizaciones con Recharts: datos, tablas equivalentes, respaldo y privacidad. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { RECOMENDACION_DOCUMENTADA } from '@/features/orientation/fixtures/recomendacion.fixture'
import { PERFILES_FIXTURE } from './fixtures/perfiles.fixture'
import { notasParaGrafico, rangosPension } from './model/graficos'
import { ChartFrame } from './ui/ChartFrame'
import NotasChart from './ui/charts/NotasChart'
import PresupuestoChart from './ui/charts/PresupuestoChart'
import PerfilPanel from './ui/PerfilPanel'

// jsdom no tiene layout: ResponsiveContainer mide 0. SOLO en pruebas se sustituye por un tamaño fijo.
vi.mock('recharts', async importOriginal => {
  const original = await importOriginal<typeof import('recharts')>()
  const { cloneElement } = await import('react')
  return {
    ...original,
    ResponsiveContainer: ({ children }: { children: React.ReactElement<{ width?: number; height?: number }> }) => cloneElement(children, { width: 640, height: 320 }),
  }
})

afterEach(() => { vi.restoreAllMocks(); delete document.documentElement.dataset.theme })
const P01 = PERFILES_FIXTURE.P01

describe('Datos de los gráficos (puros)', () => {
  it('V1: solo letras, en el orden de cursos; las no compartidas se listan aparte', () => {
    const { puntos, noCompartidas } = notasParaGrafico({ matematica: 'AD', ingles: 'B' })
    expect(puntos).toEqual([{ curso: 'Matemática', letra: 'AD' }, { curso: 'Inglés', letra: 'B' }])
    expect(noCompartidas).toHaveLength(5)
    for (const p of notasParaGrafico(P01.notas).puntos) expect(typeof p.letra).toBe('string')
  })
  it('V2: solo rangos válidos; ausentes e inconsistentes como no disponibles; conserva el origen', () => {
    const { validos, noDisponibles } = rangosPension([
      RECOMENDACION_DOCUMENTADA,
      { id: 'x', nombre: 'Sin rango', pensionMin: null, pensionMax: 900 },
      { id: 'y', nombre: 'Invertido', pensionMin: 900, pensionMax: 100 },
      { id: 'z', nombre: 'No finito', pensionMin: Number.NaN, pensionMax: 10 },
    ])
    expect(validos).toEqual([{ careerId: 'C27', nombre: 'Desarrollo de Software', min: 0, max: 900, fuente: 'oficial_manantial' }])
    expect(noDisponibles).toEqual([
      { careerId: 'x', nombre: 'Sin rango', motivo: 'ausente' },
      { careerId: 'y', nombre: 'Invertido', motivo: 'inconsistente' },
      { careerId: 'z', nombre: 'No finito', motivo: 'ausente' },
    ])
  })
})

describe('Gráficos Recharts (renderizado)', () => {
  it('V1: eje con letras C, B, A y AD en orden, un punto por nota, sin números visibles', () => {
    const { container } = render(<NotasChart puntos={notasParaGrafico(P01.notas).puntos} />)
    const textos = [...container.querySelectorAll('text')].map(t => t.textContent)
    expect(textos.slice(0, 4)).toEqual(['C', 'B', 'A', 'AD'])
    expect(textos.join(' ')).not.toMatch(/\d/)
    expect(container.querySelectorAll('.recharts-symbols')).toHaveLength(7)
    expect(screen.getByTestId('grafico-notas').getAttribute('aria-hidden')).toBe('true')
  })
  it('V2: barra de rango por alternativa y línea con el presupuesto', () => {
    const { container } = render(<PresupuestoChart rangos={rangosPension([RECOMENDACION_DOCUMENTADA]).validos} presupuesto={800} />)
    const textos = [...container.querySelectorAll('text')].map(t => t.textContent)
    expect(textos).toContain('Tu presupuesto: S/ 800')
    expect(textos).toContain('Desarrollo de Software')
    expect(container.querySelectorAll('.recharts-bar-rectangle')).toHaveLength(1)
  })
})

describe('ChartFrame', () => {
  it('conmutador gráfico/tabla accesible', async () => {
    const user = userEvent.setup()
    render(<ChartFrame titulo="Título" descripcion="Descripción" grafico={<p>GRÁFICO</p>} tabla={<table><caption>T</caption><tbody><tr><td>fila</td></tr></tbody></table>} />)
    expect(screen.getByRole('figure', { name: 'Título' })).toBeTruthy()
    expect(screen.getByText('GRÁFICO')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Ver tabla/ }))
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Ver gráfico/ }).getAttribute('aria-pressed')).toBe('true')
  })
  it('si el gráfico falla al cargar, muestra la tabla equivalente', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Falla = () => { throw new Error('chunk no disponible') }
    render(<ChartFrame titulo="T" descripcion="D" grafico={<Falla />} tabla={<table><caption>Tabla</caption><tbody><tr><td>dato</td></tr></tbody></table>} />)
    expect(screen.getByTestId('tabla-respaldo')).toBeTruthy()
    expect(screen.getByRole('table', { name: 'Tabla' })).toBeTruthy()
  })
})

describe('PerfilPanel con visualizaciones (P01 + C27)', () => {
  it('V1 y V2 con tablas equivalentes, origen y sin inferir asequibilidad', async () => {
    const user = userEvent.setup()
    render(<PerfilPanel perfil={P01} declaraciones={[]} recomendaciones={[RECOMENDACION_DOCUMENTADA]} />)
    const v2 = screen.getByRole('figure', { name: 'Presupuesto y pensiones referenciales' })
    expect(within(v2).getByText(/no indica si puedes pagarla/)).toBeTruthy()
    expect(within(v2).getByText('Origen: oficial_manantial.')).toBeTruthy()
    expect(v2.textContent).not.toMatch(/asequible|alcanzable|puedes pagar(?!la)|recomendad/i)
    await user.click(within(v2).getByRole('button', { name: /Ver tabla/ }))
    const fila = within(v2).getByRole('row', { name: /Desarrollo de Software/ })
    expect(within(fila).getAllByRole('cell').map(c => c.textContent)).toEqual(['S/ 0', 'S/ 900', 'oficial_manantial'])

    const v1 = screen.getByRole('figure', { name: 'Notas que declaraste' })
    await user.click(within(v1).getByRole('button', { name: /Ver tabla/ }))
    expect(within(v1).getAllByRole('row')).toHaveLength(8)
    expect(within(v1).getByRole('table').textContent).not.toMatch(/\d/)
  })
  it('sin recomendaciones o sin presupuesto no se dibuja V2', () => {
    const { unmount } = render(<PerfilPanel perfil={P01} declaraciones={[]} />)
    expect(screen.queryByRole('figure', { name: /Presupuesto/ })).toBeNull()
    unmount()
    render(<PerfilPanel perfil={{ ...P01, presupuestoMensual: null }} declaraciones={[]} recomendaciones={[RECOMENDACION_DOCUMENTADA]} />)
    expect(screen.queryByRole('figure', { name: /Presupuesto/ })).toBeNull()
  })
  it('rango no disponible: se indica y no se dibuja', async () => {
    render(<PerfilPanel perfil={P01} declaraciones={[]} recomendaciones={[{ ...RECOMENDACION_DOCUMENTADA, pensionMax: null }]} />)
    const v2 = screen.getByRole('figure', { name: 'Presupuesto y pensiones referenciales' })
    expect(within(v2).getByText('No hay rangos de pensión disponibles para comparar.')).toBeTruthy()
    expect(within(v2).getByText('Dato no disponible: Desarrollo de Software.')).toBeTruthy()
  })
  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<PerfilPanel perfil={P01} declaraciones={[]} recomendaciones={[RECOMENDACION_DOCUMENTADA]} />)
    await screen.findByTestId('grafico-presupuesto')
    await screen.findByTestId('grafico-notas')
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})
