import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { ChallengesHub } from '../../ChallengesHub'
import type { ChallengesAdapter } from '../../adaptador'
import { RETOS } from '../../catalogo'
import {
  ESCENARIOS, MAX_UNIDADES, disponible, inversion, leerCantidad, maximoComprable, relato, simular, validarPedido, type Escenario, type Pedido,
} from './negocio'
import EmprendePrimer from './EmprendePrimer'

const feria: Escenario = ESCENARIOS[0]!

describe('Negocio (lógica pura)', () => {
  it('calcula inversión, ingresos, saldo, sobrantes y demanda no atendida', () => {
    const pedido: Pedido = { jugo: 20, galletas: 10, fruta: 0, pulseras: 2 }
    expect(inversion(feria, pedido)).toBe(20 * 2 + 10 * 1 + 2 * 4) // 58
    expect(disponible(feria, pedido)).toBe(42)
    const r = simular(feria, pedido)
    const jugo = r.lineas.find(l => l.productoId === 'jugo')!
    expect(jugo).toEqual({ productoId: 'jugo', comprados: 20, vendidos: 15, sobrantes: 5, sinAtender: 0, inversion: 40, ingresos: 60 })
    const galletas = r.lineas.find(l => l.productoId === 'galletas')!
    expect(galletas).toMatchObject({ vendidos: 10, sobrantes: 0, sinAtender: 20, ingresos: 20 })
    expect(r.lineas.find(l => l.productoId === 'fruta')).toMatchObject({ comprados: 0, vendidos: 0, sinAtender: 10, ingresos: 0 })
    expect(r.inversion).toBe(58)
    expect(r.ingresos).toBe(60 + 20 + 16)
    expect(r.saldoFinal).toBe(100 - 58 + 96)
    expect(r.diferencia).toBe(96 - 58)
  })

  it('es determinista', () => {
    const pedido: Pedido = { jugo: 7, galletas: 30, fruta: 5, pulseras: 1 }
    expect(simular(feria, pedido)).toEqual(simular(feria, { ...pedido }))
  })

  it('valida presupuesto, enteros, negativos, máximo y productos desconocidos', () => {
    expect(validarPedido(feria, { pulseras: 26 })).toEqual([{ tipo: 'excede_presupuesto', exceso: 4 }])
    expect(validarPedido(feria, { pulseras: 25 })).toEqual([])
    expect(validarPedido(feria, { jugo: 1.5 })).toContainEqual({ tipo: 'no_entero', productoId: 'jugo' })
    expect(validarPedido(feria, { jugo: -1 })).toContainEqual({ tipo: 'negativo', productoId: 'jugo' })
    expect(validarPedido(feria, { galletas: MAX_UNIDADES + 1 })).toContainEqual({ tipo: 'excede_unidades', productoId: 'galletas' })
    expect(validarPedido(feria, { cohete: 1 })).toContainEqual({ tipo: 'desconocido', productoId: 'cohete' })
    expect(() => simular(feria, { pulseras: 26 })).toThrow()
  })

  it('lee cantidades: solo enteros entre 0 y el máximo', () => {
    expect(leerCantidad('')).toEqual({ ok: true, valor: 0 })
    expect(leerCantidad(' 12 ')).toEqual({ ok: true, valor: 12 })
    expect(leerCantidad('2.5')).toEqual({ ok: false, motivo: 'no_entero' })
    expect(leerCantidad('abc')).toEqual({ ok: false, motivo: 'no_entero' })
    expect(leerCantidad('-3')).toEqual({ ok: false, motivo: 'negativo' })
    expect(leerCantidad('100')).toEqual({ ok: false, motivo: 'excede_unidades' })
  })

  it('máximo comprable según el presupuesto restante', () => {
    expect(maximoComprable(feria, {}, 'pulseras')).toBe(25)
    expect(maximoComprable(feria, { jugo: 30 }, 'pulseras')).toBe(10)
    expect(maximoComprable(feria, { pulseras: 3 }, 'pulseras')).toBe(25) // excluye su propia cantidad
  })

  it.each(ESCENARIOS.map(e => [e.id, e] as const))('%s obliga a elegir y admite estrategias distintas', (_, e) => {
    const todaLaDemanda = Object.fromEntries(e.productos.map(p => [p.id, p.demanda]))
    expect(inversion(e, todaLaDemanda)).toBeGreaterThan(e.presupuesto)
    // Dos estrategias válidas distintas: concentrar en el producto más barato o en el de mayor precio.
    const barato = [...e.productos].sort((a, b) => a.costo - b.costo)[0]!
    const caro = [...e.productos].sort((a, b) => b.precio - a.precio)[0]!
    const a = { [barato.id]: Math.min(barato.demanda, maximoComprable(e, {}, barato.id)) }
    const b = { [caro.id]: Math.min(caro.demanda, maximoComprable(e, {}, caro.id)) }
    expect(validarPedido(e, a)).toEqual([])
    expect(validarPedido(e, b)).toEqual([])
    expect(simular(e, a)).not.toEqual(simular(e, b))
  })

  it('el relato describe hechos sin calificar', () => {
    const texto = relato(feria, simular(feria, { jugo: 20, galletas: 10 }))
    expect(texto).toMatch(/Se acabó: faltaron 20 unidades de galletas\./)
    expect(texto).toMatch(/Sobraron 5 unidades de jugo natural\./)
    expect(texto).not.toMatch(/bien|mal|mejor|peor|eres|aptitud|puntaje|%/i)
  })
})

describe('Componente', () => {
  const montar = () => {
    const onPaso = vi.fn()
    const onFinish = vi.fn()
    render(<EmprendePrimer onPaso={onPaso} onFinish={onFinish} />)
    return { onPaso, onFinish, user: userEvent.setup() }
  }
  const campo = (nombre: string) => screen.getByRole('textbox', { name: `Cantidad de ${nombre}` }) as HTMLInputElement
  const isDisabled = (el: HTMLElement) => el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'

  it('botones + y −, presupuesto disponible y límite de compra', async () => {
    const { user } = montar()
    const abrir = screen.getByRole('button', { name: /Abrir la tienda/ })
    expect(isDisabled(abrir)).toBe(true)
    expect(isDisabled(screen.getByRole('button', { name: 'Quitar una unidad de Pulseras' }))).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Agregar una unidad de Pulseras' }))
    await user.click(screen.getByRole('button', { name: 'Agregar una unidad de Pulseras' }))
    expect(campo('Pulseras').value).toBe('2')
    expect(screen.getByText('S/ 92')).toBeTruthy()
    await user.clear(campo('Pulseras'))
    await user.type(campo('Pulseras'), '25')
    expect(screen.getByText('S/ 0')).toBeTruthy()
    expect(isDisabled(screen.getByRole('button', { name: 'Agregar una unidad de Pulseras' }))).toBe(true)
    expect(isDisabled(screen.getByRole('button', { name: 'Agregar una unidad de Galletas' }))).toBe(true)
    expect(isDisabled(abrir)).toBe(false)
  })

  it('errores de entrada: no enteros y exceso de presupuesto bloquean la apertura', async () => {
    const { user } = montar()
    await user.type(campo('Jugo natural'), '2.5')
    expect(campo('Jugo natural').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Usa cantidades enteras.')).toBeTruthy()
    expect(isDisabled(screen.getByRole('button', { name: /Abrir la tienda/ }))).toBe(true)
    await user.clear(campo('Jugo natural'))
    await user.type(campo('Jugo natural'), '60')
    expect(screen.getByRole('alert').textContent).toBe('Te pasas del presupuesto por S/ 20.')
    expect(isDisabled(screen.getByRole('button', { name: /Abrir la tienda/ }))).toBe(true)
  })

  it('abre la tienda, muestra ventas e inventario, y permite otra estrategia, reinicio y siguiente escenario', async () => {
    const { onPaso, onFinish, user } = montar()
    await user.type(campo('Jugo natural'), '20')
    await user.type(campo('Galletas'), '10')
    await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    expect(onPaso).toHaveBeenCalledOnce()
    const tabla = screen.getByRole('table', { name: 'Ventas por producto' })
    const filaJugo = within(tabla).getByRole('row', { name: /Jugo natural/ })
    expect(within(filaJugo).getAllByRole('cell').map(c => c.textContent)).toEqual(['20', '15', '5', '0', 'S/ 60'])
    expect(screen.getByText('Saldo final').nextElementSibling?.textContent).toBe('S/ 130')
    expect(screen.getByText('Diferencia').nextElementSibling?.textContent).toBe('+S/ 30')
    await user.click(screen.getByRole('button', { name: /Probar otra estrategia/ }))
    expect(campo('Jugo natural').value).toBe('20')
    await user.click(screen.getByRole('button', { name: /Reiniciar pedido/ }))
    expect(campo('Jugo natural').value).toBe('')
    await user.type(campo('Galletas'), '30')
    await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    await user.click(screen.getByRole('button', { name: /Siguiente escenario/ }))
    expect(screen.getByText(/Escenario 2 de 2 · Puesto de manualidades/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Terminar así/ }))
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s (pedido y resultado)', async theme => {
    document.documentElement.dataset.theme = theme
    const user = userEvent.setup()
    const { container } = render(<EmprendePrimer onPaso={vi.fn()} onFinish={vi.fn()} />)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
    await user.type(screen.getByRole('textbox', { name: 'Cantidad de Fruta picada' }), '4')
    await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})

describe('Integración en el flujo de NEXI Challenges', () => {
  it('terminar → reflexión → resultado; y abandono', async () => {
    const adapter: ChallengesAdapter = { registrar: vi.fn(() => Promise.resolve()) }
    const user = userEvent.setup()
    render(<ChallengesHub catalogo={RETOS} adapter={adapter} />)
    await user.click(screen.getByRole('button', { name: /Elegir.*Tu primer emprendimiento/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.type(await screen.findByRole('textbox', { name: 'Cantidad de Galletas' }), '30')
    await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    await user.click(screen.getByRole('button', { name: /Terminar aquí/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Decidir' }))
    await user.click(screen.getByRole('radio', { name: 'Tal vez' }))
    await user.click(screen.getByRole('button', { name: 'Guardar reflexión' }))
    expect(adapter.registrar).toHaveBeenCalledWith({
      retoId: 'emprende_primer', estado: 'completado', pasosRealizados: 1,
      reflexion: { disfrute: null, gustoMas: ['decidir'], repetiria: 'tal_vez' },
    })
    await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    await user.click(screen.getByRole('button', { name: /Elegir.*Tu primer emprendimiento/ }))
    await user.click(screen.getByRole('button', { name: /Empezar/ }))
    await user.click(await screen.findByRole('button', { name: /Salir del reto/ }))
    expect(adapter.registrar).toHaveBeenLastCalledWith({ retoId: 'emprende_primer', estado: 'abandonado', pasosRealizados: 0, reflexion: null })
  })
})
