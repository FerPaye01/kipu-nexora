/** 04.6.5 · Validación integral de NEXI Challenges (los tres retos dentro del flujo compartido). */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChallengesHub } from './ChallengesHub'
import type { ChallengesAdapter } from './adaptador'
import { RETOS } from './catalogo'
import type { ResultadoReto } from './tipos'
import { TABLEROS, caminosSolucion } from './retos/conecta/grafo'
import { HABITACIONES, contarSoluciones } from './retos/espacio/habitacion'
import { ESCENARIOS, inversion } from './retos/emprende/negocio'
import LogicaConecta from './retos/conecta/LogicaConecta'
import EspacialDisena from './retos/espacio/EspacialDisena'
import EmprendePrimer from './retos/emprende/EmprendePrimer'

type User = ReturnType<typeof userEvent.setup>
const nodo = (id: string) => document.querySelector<SVGGElement>(`[data-nodo="${id}"]`)!

/** Acción mínima que deja cada reto listo para terminar. */
const JUGAR: Record<string, (u: User) => Promise<void>> = {
  logica_conecta: async u => {
    await screen.findByText(/^Tablero 1 de/)
    for (const id of caminosSolucion(TABLEROS[0]!)[0]!.slice(1)) await u.click(nodo(id))
    await u.click(screen.getByRole('button', { name: /Terminar aquí/ }))
  },
  espacial_disena: async u => {
    await u.click(await screen.findByRole('button', { name: /^Silla/ }))
    await u.keyboard('{Enter}')
    await u.click(screen.getByRole('button', { name: /Terminar así/ }))
  },
  emprende_primer: async u => {
    await u.type(await screen.findByRole('textbox', { name: 'Cantidad de Galletas' }), '5')
    await u.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    await u.click(screen.getByRole('button', { name: /Terminar aquí/ }))
  },
}

afterEach(() => { vi.restoreAllMocks() })

describe('Siete escenarios', () => {
  it('3 tableros resolubles con alternativas, 2 habitaciones con varias soluciones y 2 negocios que obligan a elegir', () => {
    expect(TABLEROS.length + HABITACIONES.length + ESCENARIOS.length).toBe(7)
    for (const t of TABLEROS) expect(caminosSolucion(t).length).toBeGreaterThanOrEqual(2)
    for (const h of HABITACIONES) expect(contarSoluciones(h, 2)).toBe(2)
    for (const e of ESCENARIOS) expect(inversion(e, Object.fromEntries(e.productos.map(p => [p.id, p.demanda])))).toBeGreaterThan(e.presupuesto)
  })
})

describe('Flujo compartido en los tres retos', () => {
  it.each(RETOS.map(r => [r.titulo, r] as const))('%s: reflexión sin preselección, resultado tipado y resumen neutral', async (titulo, reto) => {
    const registrados: ResultadoReto[] = []
    const adapter: ChallengesAdapter = { registrar: r => { registrados.push(r); return Promise.resolve() } }
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const u = userEvent.setup()
    render(<ChallengesHub adapter={adapter} />)
    await u.click(screen.getByRole('button', { name: new RegExp(`Elegir.*${titulo}`) }))
    await u.click(screen.getByRole('button', { name: /Empezar/ }))
    await screen.findByRole('button', { name: /Salir del reto/ })
    await JUGAR[reto.id]!(u)

    // Reflexión: opciones cerradas, ninguna marcada, sin campos de texto.
    const marcables = [...screen.getAllByRole('radio'), ...screen.getAllByRole('checkbox')] as HTMLInputElement[]
    expect(marcables.length).toBe(5 + 5 + 3)
    expect(marcables.some(i => i.checked)).toBe(false)
    expect(screen.queryByRole('textbox')).toBeNull()
    await u.click(screen.getByRole('radio', { name: 'Mucho' }))
    await u.click(screen.getByRole('checkbox', { name: 'Planificar' }))
    await u.click(screen.getByRole('radio', { name: 'Sí' }))
    await u.click(screen.getByRole('button', { name: 'Guardar reflexión' }))

    const [completado] = registrados
    expect(completado).toMatchObject({ retoId: reto.id, estado: 'completado', reflexion: { disfrute: 5, gustoMas: ['planificar'], repetiria: 'si' } })
    // Desempeño (pasos) separado de intereses (reflexión): sin aciertos, tiempos ni puntajes.
    expect(Object.keys(completado!).sort()).toEqual(['estado', 'pasosRealizados', 'reflexion', 'retoId'])
    expect(completado!.pasosRealizados).toBeGreaterThan(0)
    const resumen = screen.getByRole('status').textContent ?? ''
    expect(resumen).toMatch(/Te gustó planificar en este reto/)
    expect(resumen).not.toMatch(/eres|perfil|carrera|aptitud|puntaje|%|\d/i)

    // Volver a entrar al mismo reto empieza limpio; salir registra abandono sin reflexión.
    await u.click(screen.getByRole('button', { name: /Ver otros retos/ }))
    expect(screen.getByText('Retos probados en esta sesión: 1.')).toBeTruthy()
    await u.click(screen.getByRole('button', { name: new RegExp(`Elegir.*${titulo}`) }))
    await u.click(screen.getByRole('button', { name: /Empezar/ }))
    await u.click(await screen.findByRole('button', { name: /Salir del reto/ }))
    expect(registrados[1]).toEqual({ retoId: reto.id, estado: 'abandonado', pasosRealizados: 0, reflexion: null })

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
  })

  it('al desmontar el contenedor no queda estado: una nueva entrada parte del selector sin resultados', async () => {
    const u = userEvent.setup()
    const { unmount } = render(<ChallengesHub />)
    await u.click(screen.getByRole('button', { name: /Elegir.*Diseña tu espacio/ }))
    await u.click(screen.getByRole('button', { name: /Empezar/ }))
    await u.click(await screen.findByRole('button', { name: /Salir del reto/ }))
    unmount()
    render(<ChallengesHub />)
    expect(screen.getByRole('heading', { level: 2, name: 'Elige un minireto' })).toBeTruthy()
    expect(screen.queryByText(/Retos probados en esta sesión/)).toBeNull()
  })
})

describe('Regresiones de foco corregidas en 04.6.5', () => {
  it('Conecta: «Siguiente tablero» lleva el foco al inicio del nuevo tablero', async () => {
    const u = userEvent.setup()
    render(<LogicaConecta onPaso={vi.fn()} onFinish={vi.fn()} />)
    for (const id of caminosSolucion(TABLEROS[0]!)[0]!.slice(1)) await u.click(nodo(id))
    await u.click(screen.getByRole('button', { name: /Siguiente tablero/ }))
    expect(document.activeElement).toBe(nodo('0-0'))
  })

  it('Diseña: «Colocar aquí», «Cancelar» y «Retirar» devuelven el foco a la habitación', async () => {
    const u = userEvent.setup()
    render(<EspacialDisena onPaso={vi.fn()} onFinish={vi.fn()} />)
    const habitacion = screen.getByRole('group', { name: /^Tu cuarto/ })
    await u.click(screen.getByRole('button', { name: /^Silla/ }))
    await u.click(screen.getByRole('button', { name: /Colocar aquí/ }))
    expect(document.activeElement).toBe(habitacion)
    await u.click(screen.getByRole('button', { name: /^Planta/ }))
    await u.click(screen.getByRole('button', { name: /^Cancelar/ }))
    expect(document.activeElement).toBe(habitacion)
    await u.click(screen.getByRole('button', { name: /^Silla/ }))
    await u.click(screen.getByRole('button', { name: /Retirar/ }))
    expect(document.activeElement).toBe(habitacion)
  })

  it('Emprende: abrir la tienda enfoca el resultado; volver enfoca la tienda', async () => {
    const u = userEvent.setup()
    render(<EmprendePrimer onPaso={vi.fn()} onFinish={vi.fn()} />)
    await u.type(screen.getByRole('textbox', { name: 'Cantidad de Galletas' }), '3')
    await u.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Así fue el día de ventas' }))
    await u.click(screen.getByRole('button', { name: /Probar otra estrategia/ }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: /Tu tienda/ }))
  })
})
