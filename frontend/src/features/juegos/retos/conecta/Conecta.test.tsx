import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { ChallengesHub } from '../../ChallengesHub'
import type { ChallengesAdapter } from '../../adaptador'
import { RETOS } from '../../catalogo'
import {
  TABLEROS, adyacentes, caminoInicial, caminosSolucion, conectar, crearTablero, deshacer, disponibles, esVictoria, meta, vecinoEnDireccion,
} from './grafo'
import LogicaConecta from './LogicaConecta'

const t1 = TABLEROS[0]!
const isDisabled = (el: Element) => el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'
const nodoEl = (id: string) => document.querySelector<SVGGElement>(`[data-nodo="${id}"]`)!

describe('Grafo (lógica pura)', () => {
  it.each(TABLEROS.map(t => [t.id, t] as const))('%s es resoluble y tiene caminos alternativos', (_, t) => {
    const soluciones = caminosSolucion(t)
    expect(soluciones.length).toBeGreaterThanOrEqual(2)
    for (const s of soluciones) {
      expect(s[0]).toBe(caminoInicial(t)[0])
      expect(s.at(-1)).toBe(meta(t))
      expect(new Set(s).size).toBe(s.length)
      for (let i = 1; i < s.length; i++) expect(adyacentes(t, s[i - 1]!)).toContain(s[i])
      expect(s.some(id => t.nodos.find(n => n.id === id)!.tipo === 'bloqueado')).toBe(false)
    }
    expect(t.nodos.some(n => n.tipo === 'bloqueado')).toBe(true)
  })

  it('rechaza conexiones inválidas: no adyacente, obstáculo, repetido y tras la meta', () => {
    const c = caminoInicial(t1) // 0-0
    expect(conectar(t1, c, '2-3')).toEqual({ ok: false, motivo: 'no_adyacente' })
    expect(conectar(t1, c, 'nada')).toEqual({ ok: false, motivo: 'desconocido' })
    const c2 = (conectar(t1, c, '0-1') as { camino: string[] }).camino
    expect(conectar(t1, c2, '1-1')).toEqual({ ok: false, motivo: 'bloqueado' })
    expect(conectar(t1, c2, '0-0')).toEqual({ ok: false, motivo: 'repetido' })
    const ganador = caminosSolucion(t1)[0]!
    expect(esVictoria(t1, ganador)).toBe(true)
    expect(conectar(t1, ganador, '0-1').ok).toBe(false)
    expect(disponibles(t1, ganador)).toEqual([])
  })

  it('deshacer no elimina el inicio; aristas quitadas y extra se respetan', () => {
    expect(deshacer(['0-0'])).toEqual(['0-0'])
    expect(deshacer(['0-0', '0-1'])).toEqual(['0-0'])
    const t = crearTablero('x', 'x', ['S.', '.M'], { quitar: [['0-0', '0-1']], extra: [['0-0', '1-1']] })
    expect(adyacentes(t, '0-0').sort()).toEqual(['1-0', '1-1'])
  })

  it('las flechas buscan el nodo más cercano en esa dirección', () => {
    expect(vecinoEnDireccion(t1, '0-0', 'derecha')).toBe('0-1')
    expect(vecinoEnDireccion(t1, '0-0', 'abajo')).toBe('1-0')
    expect(vecinoEnDireccion(t1, '0-0', 'arriba')).toBeNull()
  })
})

describe('Componente', () => {
  const montar = () => {
    const onPaso = vi.fn()
    const onFinish = vi.fn()
    render(<LogicaConecta onPaso={onPaso} onFinish={onFinish} />)
    return { onPaso, onFinish, user: userEvent.setup() }
  }

  it('selección directa: conexiones válidas, inválidas, obstáculos y victoria', async () => {
    const { onPaso, user } = montar()
    expect(nodoEl('0-1').getAttribute('aria-label')).toBe('Nodo fila 1, columna 2, disponible')
    await user.click(nodoEl('2-3')) // no adyacente
    expect(screen.getAllByText(/no están unidos por una línea/).length).toBeGreaterThan(0)
    await user.click(nodoEl('0-1'))
    await user.click(nodoEl('1-1')) // obstáculo
    expect(screen.getAllByText(/está bloqueado/).length).toBeGreaterThan(0)
    expect(onPaso).toHaveBeenCalledTimes(1)
    for (const id of ['0-2', '0-3', '1-3', '2-3']) await user.click(nodoEl(id))
    expect(onPaso).toHaveBeenCalledTimes(5)
    expect(screen.getAllByTestId('tramo')).toHaveLength(5)
    expect(screen.getAllByText(/Conectaste la meta/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Siguiente tablero/ })).toBeTruthy()
  })

  it('deshacer y reiniciar', async () => {
    const { user } = montar()
    const reiniciar = screen.getByRole('button', { name: /Reiniciar/ })
    expect(isDisabled(reiniciar)).toBe(true)
    await user.click(nodoEl('0-1'))
    await user.click(nodoEl('0-2'))
    await user.click(screen.getByRole('button', { name: /Deshacer/ }))
    expect(screen.getAllByTestId('tramo')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: /Reiniciar/ }))
    expect(screen.queryAllByTestId('tramo')).toHaveLength(0)
    expect(screen.getByText('Tablero reiniciado.')).toBeTruthy()
  })

  it('teclado: foco itinerante con flechas, Enter conecta y Retroceso deshace', async () => {
    const { user } = montar()
    expect(nodoEl('0-0').getAttribute('tabindex')).toBe('0')
    expect(nodoEl('0-1').getAttribute('tabindex')).toBe('-1')
    nodoEl('0-0').focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(nodoEl('0-1'))
    expect(nodoEl('0-1').getAttribute('tabindex')).toBe('0')
    await user.keyboard('{Enter}')
    expect(screen.getAllByTestId('tramo')).toHaveLength(1)
    expect(nodoEl('0-1').getAttribute('aria-label')).toMatch(/posición actual/)
    await user.keyboard('{ArrowDown}{Enter}') // 1-1 bloqueado
    expect(screen.getAllByText(/está bloqueado/).length).toBeGreaterThan(0)
    fireEvent.keyDown(nodoEl('1-1'), { key: 'Backspace' })
    expect(screen.queryAllByTestId('tramo')).toHaveLength(0)
  })

  it('recorre los tres tableros y termina el reto', async () => {
    const { onFinish, user } = montar()
    for (const [i, t] of TABLEROS.entries()) {
      expect(screen.getByText(`Tablero ${i + 1} de ${TABLEROS.length} · ${t.titulo}`)).toBeTruthy()
      for (const id of caminosSolucion(t)[0]!.slice(1)) await user.click(nodoEl(id))
      if (i < TABLEROS.length - 1) await user.click(screen.getByRole('button', { name: /Siguiente tablero/ }))
    }
    await user.click(screen.getByRole('button', { name: /Terminar reto/ }))
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<LogicaConecta onPaso={vi.fn()} onFinish={vi.fn()} />)
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations.map(v => v.id)).toEqual([])
  })
})

describe('Integración en el flujo de NEXI Challenges', () => {
  const montarHub = () => {
    const adapter: ChallengesAdapter = { registrar: vi.fn(() => Promise.resolve()) }
    render(<ChallengesHub catalogo={RETOS} adapter={adapter} />)
    return { adapter, user: userEvent.setup() }
  }
  const abrir = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: /Elegir.*Conecta la solución/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await screen.findByText(/Tablero 1 de/)
  }

  it('victoria → reflexión → resumen con pasos y sin puntaje', async () => {
    const { adapter, user } = montarHub()
    await abrir(user)
    for (const id of caminosSolucion(t1)[0]!.slice(1)) await user.click(nodoEl(id))
    await user.click(screen.getByRole('button', { name: /Terminar aquí/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Resolver' }))
    await user.click(screen.getByRole('button', { name: 'Guardar reflexión' }))
    expect(adapter.registrar).toHaveBeenCalledWith({
      retoId: 'logica_conecta', estado: 'completado', pasosRealizados: caminosSolucion(t1)[0]!.length - 1,
      reflexion: { disfrute: null, gustoMas: ['resolver'], repetiria: null },
    })
    expect(screen.getByRole('status').textContent).not.toMatch(/puntaje|%|eres|aptitud/i)
  })

  it('abandono con «Salir del reto»', async () => {
    const { adapter, user } = montarHub()
    await abrir(user)
    await user.click(nodoEl('0-1'))
    await user.click(screen.getByRole('button', { name: /Salir del reto/ }))
    expect(adapter.registrar).toHaveBeenCalledWith({ retoId: 'logica_conecta', estado: 'abandonado', pasosRealizados: 1, reflexion: null })
    expect(screen.getByRole('heading', { level: 2, name: 'Saliste del reto' })).toBeTruthy()
  })
})
