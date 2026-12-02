import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { RecommendationCard } from './ui/RecommendationCard'
import { RECOMENDACION_DOCUMENTADA as fixture } from './fixtures/recomendacion.fixture'
import DevRecommendationsPage from './dev/DevRecommendationsPage'
import type { RecomendacionVista } from './model/recomendacion'

afterEach(() => { delete document.documentElement.dataset.theme; document.documentElement.classList.remove('light', 'dark') })
describe('Tarjeta de recomendaciones aislada', () => {
  it('presenta C27, razones y datos documentados sin puntuaciones', () => {
    render(<RecommendationCard recomendacion={fixture} />)
    expect(screen.getByRole('article', { name: 'Desarrollo de Software' })).toBeTruthy()
    expect(screen.getByText(fixture.razon!)).toBeTruthy()
    expect(screen.getByText('S/ 0')).toBeTruthy()
    expect(screen.getByText('S/ 900')).toBeTruthy()
    expect(screen.getByText('3 años')).toBeTruthy()
    expect(screen.getByText('Fuente: oficial_manantial')).toBeTruthy()
    expect(screen.getByText('Pruebas de software')).toBeTruthy()
    expect(screen.queryByText(/%/)).toBeNull()
  })
  it('declara ausencias sin reconstruir ni completar datos', () => {
    render(<RecommendationCard recomendacion={{ id: 'C27', nombre: ' ', afinidades: [], familia: null }} />)
    expect(screen.getByText('Información incompleta')).toBeTruthy()
    expect(screen.getAllByText('Dato no disponible').length).toBeGreaterThan(5)
    expect(screen.getByText('Estado económico no disponible')).toBeTruthy()
    expect(screen.getByText('Fuente: Dato no disponible')).toBeTruthy()
  })
  it('conserva cero y no completa un extremo ausente', () => {
    render(<RecommendationCard recomendacion={{ ...fixture, pensionMax: null }} />)
    expect(screen.getByText('S/ 0')).toBeTruthy()
    expect(screen.getByText('Máxima').nextElementSibling?.textContent).toContain('Dato no disponible')
  })
  it.each([[-1, Infinity], [NaN, -2]])('rechaza importes inválidos %s / %s', (pensionMin, pensionMax) => {
    render(<RecommendationCard recomendacion={{ ...fixture, pensionMin, pensionMax, duracionAnios: 0 }} />)
    expect(screen.getAllByText('Dato no disponible')).toHaveLength(3)
  })
  it('no invierte un rango inconsistente', () => {
    render(<RecommendationCard recomendacion={{ ...fixture, pensionMin: 900, pensionMax: 0 }} />)
    expect(screen.getByText('Dato no disponible: rango inconsistente.')).toBeTruthy()
    expect(screen.queryByText('S/ 900')).toBeNull()
  })
  it.each([
    ['privada_alcanzable', 'Privada alcanzable'], ['publica_o_beca', 'Pública o beca'], ['sin_ruta_publica', 'Sin ruta pública'],
  ] as const)('presenta el estado %s sin calcularlo', (estadoEconomico, label) => {
    render(<RecommendationCard recomendacion={{ id: 'C27', estadoEconomico }} />)
    expect(screen.getByText(label)).toBeTruthy()
  })
  it('tolera un estado económico desconocido', () => {
    render(<RecommendationCard recomendacion={{ id: 'C27', estadoEconomico: 'desconocido' } as unknown as RecomendacionVista} />)
    expect(screen.getByText('Estado económico no disponible')).toBeTruthy()
  })
  it('permite llegar por teclado al resumen familiar y desplegarlo', async () => {
    const user = userEvent.setup()
    render(<RecommendationCard recomendacion={fixture} />)
    await user.tab()
    const summary = screen.getByText('Información para conversar en familia')
    expect(document.activeElement).toBe(summary)
    // jsdom no implementa la activación de summary mediante Enter; click prueba el control nativo.
    await user.click(summary)
    expect(summary.parentElement?.hasAttribute('open')).toBe(true)
    expect(screen.getByText(fixture.familia!.inversion!)).toBeTruthy()
  })
  it('cambia entre los tres escenarios sin duplicar carreras ni crear ready', async () => {
    const user = userEvent.setup()
    render(<DevRecommendationsPage />)
    expect(screen.getAllByRole('article')).toHaveLength(1)
    const selector = screen.getByRole('combobox', { name: 'Estado de la tarjeta' })
    await user.selectOptions(selector, 'parcial')
    expect(screen.queryByText(fixture.razon!)).toBeNull()
    expect(screen.getByText('S/ 0')).toBeTruthy()
    await user.selectOptions(selector, 'ausente')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Dato no disponible')
    await user.selectOptions(selector, 'documentada')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('note').textContent).toContain('No es una sesión ni un resultado ready')
  })
  it.each(['light', 'dark'])('no presenta infracciones axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<DevRecommendationsPage />)
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations).toEqual([])
  })
})
