import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { resolverImagenCarrera, type ImagenCarrera } from '@/shared/assets/carreras/carrera-assets'
import { CarreraImagen } from './ui/CarreraImagen'
import { RecommendationCard } from './ui/RecommendationCard'
import { GaleriaCarreras } from './dev/GaleriaCarreras'
import { RECOMENDACION_DOCUMENTADA } from './fixtures/recomendacion.fixture'

const cabecera = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-imagen-estado]')!

describe('CarreraImagen', () => {
  it('disponible: imagen diferida 16:9 con dimensiones reservadas, object-cover y decorativa', () => {
    const { container } = render(<CarreraImagen careerId="C27" />)
    const img = container.querySelector('img')!
    expect(cabecera(container).dataset.imagenEstado).toBe('disponible')
    expect(cabecera(container).className).toMatch(/aspect-video/)
    expect(cabecera(container).getAttribute('aria-hidden')).toBe('true')
    expect(img.getAttribute('src')).toBe((resolverImagenCarrera('C27') as { src: string }).src)
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('decoding')).toBe('async')
    expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['640', '360'])
    expect(img.getAttribute('alt')).toBe('')
    expect(img.className).toMatch(/object-cover/)
  })

  it('pendiente: fallback por área, sin imagen', () => {
    const { container } = render(<CarreraImagen careerId="C16" />)
    expect(cabecera(container).dataset).toMatchObject({ imagenEstado: 'pendiente', area: 'Negocios' })
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('desconocida: fallback genérico, sin adivinar imagen ni área', () => {
    const { container } = render(<CarreraImagen careerId="C99" />)
    expect(cabecera(container).dataset.imagenEstado).toBe('desconocida')
    expect(cabecera(container).dataset.area).toBeUndefined()
    expect(container.querySelector('img')).toBeNull()
  })

  it('error de carga: pasa al fallback genérico; con otra carrera (key) se reinicia', () => {
    const resolver = (id: string): ImagenCarrera => ({ estado: 'disponible', careerId: 'C27', src: `/x-${id}.webp`, area: 'Tecnología' })
    const { container, rerender } = render(<CarreraImagen key="C27" careerId="C27" resolver={resolver} />)
    fireEvent.error(container.querySelector('img')!)
    expect(cabecera(container).dataset.imagenEstado).toBe('error')
    expect(container.querySelector('img')).toBeNull()
    rerender(<CarreraImagen key="C28" careerId="C28" resolver={resolver} />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/x-C28.webp')
  })
})

describe('RecommendationCard con cabecera visual (regresión)', () => {
  it('mantiene la jerarquía: imagen decorativa antes del encabezado y el nombre como h2', () => {
    const { container } = render(<RecommendationCard recomendacion={RECOMENDACION_DOCUMENTADA} />)
    const h2 = screen.getByRole('heading', { level: 2, name: 'Desarrollo de Software' })
    const imagen = cabecera(container)
    expect(imagen.dataset.imagenEstado).toBe('disponible')
    expect(imagen.compareDocumentPosition(h2) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull() // decorativa: no aparece en el árbol accesible
    expect(screen.getByText(/Fuente:/)).toBeTruthy()
  })

  it('id sin imagen mantiene la tarjeta con fallback', () => {
    const { container } = render(<RecommendationCard recomendacion={{ id: 'C16' }} />)
    expect(cabecera(container).dataset.imagenEstado).toBe('pendiente')
    expect(screen.getAllByText('Dato no disponible').length).toBeGreaterThan(0)
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<RecommendationCard recomendacion={RECOMENDACION_DOCUMENTADA} />)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})

describe('Laboratorio: galería de recursos visuales', () => {
  it('muestra las 40 carreras oficiales, el recuento real y ambos fallbacks genéricos', () => {
    const { container } = render(<GaleriaCarreras />)
    expect(screen.getByText('21 de 40 ilustraciones disponibles; el resto usa el fallback por área.')).toBeTruthy()
    const estados = [...container.querySelectorAll<HTMLElement>('[data-imagen-estado]')].map(e => e.dataset.imagenEstado)
    expect(estados.filter(e => e === 'disponible')).toHaveLength(22) // 21 reales + el caso de error antes de fallar
    expect(estados.filter(e => e === 'pendiente')).toHaveLength(19)
    expect(estados.filter(e => e === 'desconocida')).toHaveLength(1)
  })
})
