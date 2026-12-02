import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { nexiManifest, NEXI_STATES } from './nexi-assets'
import { ComponentCatalog } from '@/shared/catalog/ComponentCatalog'
import { LandingPage } from '@/features/landing/LandingPage'

describe('Integración de los assets reales de NEXI', () => {
  it('el manifiesto detecta los ocho WebP (seis expresiones, hero y hero móvil)', () => {
    for (const key of [...NEXI_STATES, 'hero', 'heroMobile'] as const) expect(nexiManifest[key].src, key).toMatch(/\.webp/)
  })
  it('el catálogo muestra las seis expresiones como imágenes decorativas', () => {
    const { container } = render(<ComponentCatalog />)
    const images = [...container.querySelectorAll('figure img')]
    expect(images).toHaveLength(6)
    const sources = images.map(img => img.getAttribute('src'))
    expect(new Set(sources).size).toBe(6)
    for (const img of images) expect(img.getAttribute('alt')).toBe('')
  })
  it('la Landing usa hero.webp sin fallback', () => {
    const { getByTestId, queryByTestId } = render(<LandingPage />)
    const img = getByTestId('hero-nexi').querySelector('img')
    expect(img?.getAttribute('src')).toBe(nexiManifest.hero.src)
    expect(img?.getAttribute('srcset')).toBe(`${nexiManifest.heroMobile.src} 640w, ${nexiManifest.hero.src} 1024w`)
    expect(img?.getAttribute('sizes')).toBeTruthy()
    expect(queryByTestId('hero-nexi-fallback')).toBeNull()
  })
})
