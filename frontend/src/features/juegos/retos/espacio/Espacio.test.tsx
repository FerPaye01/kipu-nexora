import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { ChallengesHub } from '../../ChallengesHub'
import type { ChallengesAdapter } from '../../adaptador'
import { RETOS } from '../../catalogo'
import {
  HABITACIONES, celdasDe, colocar, completa, contarSoluciones, dimensiones, retirar, rotar, validar, type Distribucion, type Habitacion,
} from './habitacion'
import EspacialDisena from './EspacialDisena'

const h1: Habitacion = HABITACIONES[0]!
const ok = (r: ReturnType<typeof validar>) => { if (!r.ok) throw new Error(r.motivo); return r.distribucion }

/** Una distribución completa y válida de «Tu cuarto» (fila, col, rotado). */
const SOLUCION_H1: [string, number, number, boolean][] = [
  ['cama', 0, 0, false], ['escritorio', 0, 4, false], ['estante', 2, 5, false], ['silla', 1, 4, false], ['planta', 4, 5, false],
]

describe('Habitación (lógica pura)', () => {
  it.each(HABITACIONES.map(h => [h.id, h] as const))('%s tiene múltiples distribuciones válidas', (_, h) => {
    expect(contarSoluciones(h, 3)).toBeGreaterThanOrEqual(2)
  })

  it('límites: rechaza piezas fuera de la habitación', () => {
    expect(validar(h1, {}, { muebleId: 'cama', fila: 3, col: 0, rotado: false })).toMatchObject({ ok: false, motivo: 'fuera' })
    expect(validar(h1, {}, { muebleId: 'escritorio', fila: 0, col: 5, rotado: false })).toMatchObject({ ok: false, motivo: 'fuera' })
    expect(validar(h1, {}, { muebleId: 'silla', fila: -1, col: 0, rotado: false })).toMatchObject({ ok: false, motivo: 'fuera' })
  })

  it('colisiones: detecta superposición e informa el mueble en conflicto; mover el mismo mueble no choca consigo', () => {
    const d = ok(colocar(h1, {}, { muebleId: 'cama', fila: 0, col: 0, rotado: false }))
    expect(validar(h1, d, { muebleId: 'silla', fila: 2, col: 1, rotado: false })).toEqual({ ok: false, motivo: 'superpone', conflicto: 'Cama' })
    expect(validar(h1, d, { muebleId: 'cama', fila: 1, col: 0, rotado: false }).ok).toBe(true)
  })

  it('entrada despejada', () => {
    expect(validar(h1, {}, { muebleId: 'silla', fila: 3, col: 2, rotado: false })).toMatchObject({ ok: false, motivo: 'entrada' })
    expect(validar(h1, {}, { muebleId: 'escritorio', fila: 4, col: 1, rotado: false })).toMatchObject({ ok: false, motivo: 'entrada' })
  })

  it('rotación de 90°: cambia dimensiones y se valida', () => {
    const cama = h1.muebles[0]!
    expect(dimensiones(cama, true)).toEqual({ ancho: 3, alto: 2 })
    expect(celdasDe(cama, { fila: 0, col: 0, rotado: true })).toHaveLength(6)
    const d = ok(colocar(h1, {}, { muebleId: 'cama', fila: 0, col: 0, rotado: false }))
    expect(ok(rotar(h1, d, 'cama')).cama!.rotado).toBe(true)
    const pegada = ok(colocar(h1, {}, { muebleId: 'cama', fila: 0, col: 4, rotado: false }))
    expect(rotar(h1, pegada, 'cama')).toMatchObject({ ok: false, motivo: 'fuera' })
    expect(rotar(h1, {}, 'cama')).toMatchObject({ ok: false, motivo: 'desconocido' })
  })

  it('retirar y completar', () => {
    let d: Distribucion = {}
    for (const [id, fila, col, rotado] of SOLUCION_H1) d = ok(colocar(h1, d, { muebleId: id, fila, col, rotado }))
    expect(completa(h1, d)).toBe(true)
    expect(completa(h1, retirar(d, 'planta'))).toBe(false)
  })
})

describe('Componente', () => {
  const montar = () => {
    const onPaso = vi.fn()
    const onFinish = vi.fn()
    render(<EspacialDisena onPaso={onPaso} onFinish={onFinish} />)
    return { onPaso, onFinish, user: userEvent.setup() }
  }
  const boton = (nombre: RegExp) => screen.getByRole('button', { name: nombre })
  const celda = (f: number, c: number) => document.querySelector(`[data-celda="${f}-${c}"]`)!
  const habitacion = () => screen.getByRole('group', { name: /^Tu cuarto/ })

  it('selección + toque en celda coloca; previsualización indica si cabe', async () => {
    const { onPaso, user } = montar()
    await user.click(boton(/^Cama/))
    expect(document.activeElement).toBe(habitacion())
    fireEvent.pointerEnter(celda(3, 0))
    expect(screen.getByTestId('previa').getAttribute('data-valida')).toBe('false')
    expect(screen.getByText(/Cama: No cabe: se sale de la habitación/)).toBeTruthy()
    fireEvent.pointerEnter(celda(0, 0))
    expect(screen.getByTestId('previa').getAttribute('data-valida')).toBe('true')
    await user.click(celda(0, 0))
    expect(document.querySelector('[data-mueble="cama"]')).not.toBeNull()
    expect(onPaso).toHaveBeenCalledTimes(1)
    expect(boton(/^Cama/).textContent).toMatch(/colocado/)
  })

  it('teclado completo: flechas, R para girar, Enter coloca, colisión rechazada, Suprimir retira', async () => {
    const { user } = montar()
    await user.click(boton(/^Cama/))
    await user.keyboard('{Enter}')
    expect(document.querySelector('[data-mueble="cama"]')).not.toBeNull()
    await user.click(boton(/^Silla/))
    await user.keyboard('{Enter}') // (0,0) ocupado por la cama
    expect(screen.getAllByText(/Choca con: Cama/).length).toBeGreaterThan(0)
    expect(document.querySelector('[data-mueble="silla"]')).toBeNull()
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    expect(screen.getByText(/Fila 1, columna 4\. Se puede colocar/)).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(document.querySelector('[data-mueble="silla"]')).not.toBeNull()
    await user.click(boton(/^Escritorio/))
    await user.keyboard('r')
    expect(screen.getByText(/Escritorio girado 90°/)).toBeTruthy()
    await user.click(boton(/^Silla/))
    await user.keyboard('{Delete}')
    expect(document.querySelector('[data-mueble="silla"]')).toBeNull()
  })

  it('arrastre (puntero): mueve un mueble colocado a otra celda; un toque solo lo selecciona', async () => {
    const { user } = montar()
    await user.click(boton(/^Silla/))
    await user.keyboard('{Enter}') // (0,0)
    const silla = document.querySelector('[data-mueble="silla"]')!
    fireEvent.pointerDown(silla, { pointerId: 1 })
    fireEvent.pointerUp(habitacion(), { pointerId: 1 })
    expect(screen.getByText(/Silla: se puede colocar aquí/)).toBeTruthy()
    fireEvent.pointerDown(silla, { pointerId: 2 })
    fireEvent.pointerEnter(celda(0, 0))
    fireEvent.pointerEnter(celda(2, 4))
    fireEvent.pointerUp(habitacion(), { pointerId: 2 })
    expect(screen.getAllByText(/Silla colocado en fila 3, columna 5/).length).toBeGreaterThan(0)
  })

  it('reinicio, completar y avanzar hasta terminar', async () => {
    const { onFinish, user } = montar()
    await user.click(boton(/^Planta/))
    await user.keyboard('{Enter}')
    await user.click(boton(/^Reiniciar/))
    expect(document.querySelector('[data-mueble]')).toBeNull()
    for (const [id, fila, col, rotado] of SOLUCION_H1) {
      await user.click(boton(new RegExp(`^${h1.muebles.find(m => m.id === id)!.nombre}`)))
      if (rotado) await user.keyboard('r')
      await user.click(celda(fila, col))
    }
    expect(screen.getAllByText(/Todo en su lugar/).length).toBeGreaterThan(0)
    await user.click(boton(/Siguiente habitación/))
    expect(screen.getByText(/Habitación 2 de 2 · Sala de estudio compartida/)).toBeTruthy()
    await user.click(boton(/^Lámpara/))
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{Enter}')
    await user.click(boton(/Terminar así/))
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<EspacialDisena onPaso={vi.fn()} onFinish={vi.fn()} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /^Cama/ }))
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(result.violations.map(v => v.id)).toEqual([])
  })
})

describe('Integración en el flujo de NEXI Challenges', () => {
  it('terminar → reflexión → resultado; y abandono', async () => {
    const adapter: ChallengesAdapter = { registrar: vi.fn(() => Promise.resolve()) }
    const user = userEvent.setup()
    render(<ChallengesHub catalogo={RETOS} adapter={adapter} />)
    await user.click(screen.getByRole('button', { name: /Elegir.*Diseña tu espacio/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: /^Silla/ }))
    await user.keyboard('{Enter}')
    await user.click(screen.getByRole('button', { name: /Terminar así/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Crear' }))
    await user.click(screen.getByRole('button', { name: 'Guardar reflexión' }))
    expect(adapter.registrar).toHaveBeenCalledWith({
      retoId: 'espacial_disena', estado: 'completado', pasosRealizados: 1,
      reflexion: { disfrute: null, gustoMas: ['crear'], repetiria: null },
    })
    expect(screen.getByRole('status').textContent).toMatch(/Te gustó crear/)

    await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    await user.click(screen.getByRole('button', { name: /Elegir.*Diseña tu espacio/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: /Salir del reto/ }))
    expect(adapter.registrar).toHaveBeenLastCalledWith({ retoId: 'espacial_disena', estado: 'abandonado', pasosRealizados: 0, reflexion: null })
  })
})
