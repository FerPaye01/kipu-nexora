import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { Button } from '@heroui/react'
import App from '@/App'
import { RETOS } from './catalogo'
import { ChallengesHub } from './ChallengesHub'
import { devolucionNexi, ESTADO_RETOS, flujoRetos } from './flujo'
import type { ChallengesAdapter } from './adaptador'
import type { RetoMeta, RetoProps } from './tipos'

const isDisabled = (el: HTMLElement) => el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'

/** SOLO PRUEBAS: reto mínimo para ejercitar el flujo. No existe en la aplicación ni se simula en la interfaz real. */
function RetoDePrueba({ onPaso, onFinish }: RetoProps) {
  return <div><Button onPress={onPaso}>Paso de prueba</Button><Button onPress={onFinish}>Terminar prueba</Button></div>
}
const retoPrueba: RetoMeta = { ...RETOS[0]!, estado: 'disponible', cargar: () => Promise.resolve({ default: RetoDePrueba }) }
/** SOLO PRUEBAS: variante pendiente para verificar que un reto sin implementar no se simula. */
const retoPendiente: RetoMeta = { ...RETOS[2]!, estado: 'pendiente', cargar: undefined }

describe('Catálogo', () => {
  it('tres retos tipados, los tres disponibles con carga diferida', () => {
    expect(RETOS.map(r => r.titulo)).toEqual(['Conecta la solución', 'Diseña tu espacio', 'Tu primer emprendimiento'])
    expect(new Set(RETOS.map(r => r.id)).size).toBe(3)
    for (const r of RETOS) {
      expect(r.estado).toBe('disponible')
      expect(typeof r.cargar).toBe('function')
    }
    for (const r of RETOS) {
      expect(r.instrucciones.length).toBeGreaterThan(0)
      expect(r.duracionMin).toBeGreaterThan(0)
    }
    expect(RETOS.map(r => r.subfase)).toEqual(['04.6.2', '04.6.3', '04.6.4'])
  })
})

describe('Flujo', () => {
  it('un reto pendiente puede verse pero no iniciarse', () => {
    const inicio = flujoRetos(ESTADO_RETOS, { tipo: 'ELEGIR', reto: retoPendiente })
    expect(inicio.actual.fase).toBe('inicio')
    expect(flujoRetos(inicio, { tipo: 'EMPEZAR', reto: retoPendiente })).toBe(inicio)
  })
  it('finalización con reflexión y abandono producen resultados tipados sin puntaje', () => {
    let s = flujoRetos(ESTADO_RETOS, { tipo: 'ELEGIR', reto: retoPrueba })
    s = flujoRetos(s, { tipo: 'EMPEZAR', reto: retoPrueba })
    expect(flujoRetos(s, { tipo: 'VOLVER' })).toBe(s) // no se sale de «jugando» sin abandonar
    s = flujoRetos(flujoRetos(s, { tipo: 'PASO' }), { tipo: 'PASO' })
    s = flujoRetos(s, { tipo: 'FINALIZAR' })
    expect(s.actual.fase).toBe('reflexion')
    s = flujoRetos(s, { tipo: 'REFLEXIONAR', reflexion: { disfrute: 4, gustoMas: ['decidir'], repetiria: 'si' } })
    expect(s.resultados[0]).toEqual({ retoId: 'logica_conecta', estado: 'completado', pasosRealizados: 2, reflexion: { disfrute: 4, gustoMas: ['decidir'], repetiria: 'si' } })
    s = flujoRetos(s, { tipo: 'VOLVER' })
    s = flujoRetos(flujoRetos(s, { tipo: 'ELEGIR', reto: retoPrueba }), { tipo: 'EMPEZAR', reto: retoPrueba })
    s = flujoRetos(s, { tipo: 'ABANDONAR' })
    expect(s.resultados[1]).toEqual({ retoId: 'logica_conecta', estado: 'abandonado', pasosRealizados: 0, reflexion: null })
    expect(Object.keys(s.resultados[0]!).sort()).toEqual(['estado', 'pasosRealizados', 'reflexion', 'retoId'])
  })
  it('la devolución de NEXI repite lo declarado sin interpretar ni sugerir carreras', () => {
    const texto = devolucionNexi({ retoId: 'emprende_primer', estado: 'completado', pasosRealizados: 3, reflexion: { disfrute: 5, gustoMas: ['decidir', 'crear'], repetiria: 'si' } },
      { decidir: 'Decidir', crear: 'Crear' })
    expect(texto).toBe('Te gustó decidir y crear en este reto. Puedes tenerlo en cuenta al revisar tus opciones.')
    expect(texto).not.toMatch(/eres|perfil|carrera|%|puntaje|aptitud/i)
  })
})

describe('Selector (catálogo real)', () => {
  it('marca como pendientes los retos no implementados y no permite empezarlos', async () => {
    const user = userEvent.setup()
    render(<ChallengesHub catalogo={[RETOS[0]!, RETOS[1]!, retoPendiente]} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Elige un minireto' })).toBeTruthy()
    expect(screen.getByText(/no cambia tus opciones/)).toBeTruthy()
    expect(screen.getAllByText(/^Pendiente · 04\.6\.4$/)).toHaveLength(1)
    for (const r of RETOS) expect(screen.getByTestId(`arte-${r.id}`)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Ver detalles.*Tu primer emprendimiento/ }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Tu primer emprendimiento' }))
    const empezar = screen.getByRole('button', { name: /Empezar/ })
    expect(isDisabled(empezar)).toBe(true)
    expect(document.getElementById(empezar.getAttribute('aria-describedby')!)?.textContent).toMatch(/en desarrollo \(04\.6\.4\)/)
    expect(screen.queryByRole('button', { name: /Salir del reto/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Volver a los retos/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Elige un minireto' })).toBeTruthy()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s (selector y detalle)', async theme => {
    document.documentElement.dataset.theme = theme
    const user = userEvent.setup()
    const { container } = render(<ChallengesHub />)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
    await user.click(screen.getByRole('button', { name: /Elegir.*Conecta la solución/ }))
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})

describe('Flujo en la interfaz (reto de prueba)', () => {
  const montar = () => {
    const adapter: ChallengesAdapter = { registrar: vi.fn(() => Promise.resolve()) }
    render(<ChallengesHub catalogo={[retoPrueba]} adapter={adapter} />)
    return { adapter, user: userEvent.setup() }
  }

  it('inicio → juego diferido → finalización → reflexión → resumen', async () => {
    const { adapter, user } = montar()
    await user.click(screen.getByRole('button', { name: /Elegir/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: 'Paso de prueba' }))
    await user.click(screen.getByRole('button', { name: 'Paso de prueba' }))
    await user.click(screen.getByRole('button', { name: 'Terminar prueba' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: /Cómo te fue/ }))
    await user.click(screen.getByRole('radio', { name: 'Bastante' }))
    await user.click(screen.getByRole('checkbox', { name: 'Resolver' }))
    await user.click(screen.getByRole('button', { name: 'Guardar reflexión' }))
    expect(screen.getByRole('status').textContent).toMatch(/Te gustó resolver en este reto/)
    expect(adapter.registrar).toHaveBeenCalledWith({ retoId: 'logica_conecta', estado: 'completado', pasosRealizados: 2, reflexion: { disfrute: 4, gustoMas: ['resolver'], repetiria: null } })
    await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    expect(screen.getByText('Retos probados en esta sesión: 1.')).toBeTruthy()
  })

  it('«Salir del reto» abandona sin confirmación; la reflexión se puede omitir', async () => {
    const { adapter, user } = montar()
    await user.click(screen.getByRole('button', { name: /Elegir/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await screen.findByRole('button', { name: 'Paso de prueba' })
    await user.click(screen.getByRole('button', { name: /Salir del reto/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Saliste del reto' })).toBeTruthy()
    expect(adapter.registrar).toHaveBeenLastCalledWith(expect.objectContaining({ estado: 'abandonado', reflexion: null }))

    await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    await user.click(screen.getByRole('button', { name: /Elegir/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: 'Terminar prueba' }))
    await user.click(screen.getByRole('button', { name: 'Omitir' }))
    expect(adapter.registrar).toHaveBeenLastCalledWith(expect.objectContaining({ estado: 'completado', reflexion: null }))
  })
})

describe('Ruta de desarrollo', () => {
  it('#/dev/retos muestra el aviso de propuesta y el selector', async () => {
    window.history.replaceState(null, '', '/#/dev/retos')
    render(<App />)
    const nota = await screen.findByRole('note')
    expect(nota.textContent).toMatch(/propuesta pendiente de backend/)
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 2, name: 'Elige un minireto' })).toBeTruthy()
    window.history.replaceState(null, '', '/')
  })
})
