import { describe, expect, it } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { NexiAvatar } from './NexiAvatar'
import { buildNexiManifest, NEXI_FILES, NEXI_STATES } from '@/shared/assets/nexi/nexi-assets'

const withImage = buildNexiManifest({ './analisis.webp': '/a.webp' })

describe('Manifiesto y avatar de NEXI', () => {
  it('cubre seis estados y hero, admitiendo assets ausentes', () => {
    const manifest = buildNexiManifest({})
    expect(Object.keys(NEXI_FILES).sort()).toEqual([...NEXI_STATES, 'hero', 'heroMobile'].sort())
    for (const key of [...NEXI_STATES, 'hero', 'heroMobile'] as const) expect(manifest[key].src).toBeUndefined()
    expect(withImage.análisis.src).toBe('/a.webp')
    expect(withImage.hero.src).toBeUndefined()
  })
  it('prioriza visual > imagen > icono', () => {
    const { container, rerender } = render(<NexiAvatar state="análisis" manifest={withImage} visual={<span data-testid="v" />} />)
    expect(container.querySelector('[data-testid="v"]')).not.toBeNull()
    expect(container.querySelector('img')).toBeNull()
    rerender(<NexiAvatar state="análisis" manifest={withImage} />)
    const img = container.querySelector('img')
    expect(img?.getAttribute('src')).toBe('/a.webp')
    expect(img?.getAttribute('alt')).toBe('')
    rerender(<NexiAvatar state="bienvenida" manifest={withImage} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).not.toBeNull()
  })
  it('vuelve al icono si la imagen falla al cargar', () => {
    const { container } = render(<NexiAvatar state="análisis" manifest={withImage} />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('svg')).not.toBeNull()
  })
})
