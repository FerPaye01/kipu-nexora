/** 04.4.7 / fase 07 (MVP) · Modo Familia con datos reales del backend: resumen, transición y cierre. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import cierre from '../../../contracts/d301f24/examples/turno-cierre.json'
import familia from '../../../contracts/d301f24/examples/turno-familia.json'
import retorno from '../../../contracts/d301f24/examples/turno-codigo-retorno.json'
import { vTurnoRespuesta } from '@/shared/api/validacion'
import { HttpGateway } from './gateway/httpGateway'
import { turnoDesdeTransporte } from './model/adaptador'
import OrientationPage from './OrientationPage'
import { FamiliaPanel } from './ui/FamiliaPanel'

const ORIGEN = 'http://127.0.0.1:8000'
const json = (cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json' } })
const clonar = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
/** Tipado vía validador real (sin conversiones). */
function turno(ejemplo: unknown) {
  const r = vTurnoRespuesta(clonar(ejemplo), 'ejemplo')
  if (!r.ok) throw new Error(`Ejemplo inválido: ${r.ruta}`)
  return turnoDesdeTransporte(r.valor).turno
}
const montar = async (ejemplo: unknown) => {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(json(ejemplo)))
  const user = userEvent.setup()
  render(<OrientationPage gateway={HttpGateway.desdeOrigen(ORIGEN, { fetch: fetchMock })} modo="solo" onSalir={vi.fn()} />)
  await screen.findByRole('tablist', {}, { timeout: 5000 })
  await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 5000 })
  await act(async () => { await new Promise(r => setTimeout(r, 0)) })
  return user
}

beforeAll(async () => { await Promise.all([import('./ui/ResultadosPanel'), import('@/features/perfil/ui/PerfilPanel')]) }, 60_000)
afterEach(() => { vi.restoreAllMocks() })

describe('FamiliaPanel (datos del backend)', () => {
  it('muestra la nota familiar y, por alternativa, duración, inversión, requisitos, salidas y consejo recibidos', () => {
    const t = turno(familia)
    render(<FamiliaPanel recomendaciones={t.recomendaciones ?? []} notaFamilia={t.notaFamilia ?? familia.family_comparison_note} />)
    expect(screen.getByText(familia.family_comparison_note!)).toBeTruthy()
    const r = familia.recommendations[0]!
    const tarjeta = screen.getByRole('article', { name: r.nombre })
    expect(within(tarjeta).getByText(`${r.duracion_anios} años`)).toBeTruthy()
    expect(within(tarjeta).getByText(r.resumen_familia.inversion_estimada)).toBeTruthy()
    expect(within(tarjeta).getByText(r.resumen_familia.requisitos)).toBeTruthy()
    expect(within(tarjeta).getByText(r.resumen_familia.salidas_laborales.join(' · '))).toBeTruthy()
    expect(within(tarjeta).getByText(r.resumen_familia.alerta_o_consejo)).toBeTruthy()
  })
  it('sin nota ni datos: no inventa contenido', () => {
    render(<FamiliaPanel recomendaciones={[{ id: 'C27' }]} notaFamilia={null} />)
    expect(screen.queryByText(/Lo que comparten/)).toBeNull()
    expect(screen.getAllByText('Dato no disponible').length).toBeGreaterThan(0)
  })
})

// Integración con chunks diferidos: presupuesto por prueba holgado para equipos con poca memoria libre.
describe('Modo Familia en la orientación real (gateway HTTP)', { timeout: 20_000 }, () => {
  it('pestaña «Para tu familia» con la nota devuelta por FastAPI', async () => {
    const user = await montar(familia)
    await user.click(screen.getByRole('tab', { name: 'Para tu familia' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Para conversar en familia' })).toBeTruthy()
    expect(screen.getByText(familia.family_comparison_note!)).toBeTruthy()
  })

  it('transición visual cuando el backend pide un dilema familiar', async () => {
    const dilemaFamiliar = clonar(retorno)
    dilemaFamiliar.pregunta = { ...dilemaFamiliar.pregunta!, id: 'S7_familia_gusto_vs_facilidad', tipo: 'dilema', texto: '¿Qué prefieres para su hijo o hija?',
      opciones: [{ codigo: 'a', etiqueta: 'Opción A', descripcion: null, requiere_carrera: false }, { codigo: 'b', etiqueta: 'Opción B', descripcion: null, requiere_carrera: false }] }
    await montar(dilemaFamiliar)
    expect(screen.getByRole('heading', { level: 2, name: 'Ahora responde un familiar' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: '¿Qué prefieres para su hijo o hija?' })).toBeTruthy()
  })

  it('sin dilema familiar no aparece la transición', async () => {
    await montar(familia)
    expect(screen.queryByText('Ahora responde un familiar')).toBeNull()
  })

  it('cierre de la experiencia cuando el backend termina sin pregunta', async () => {
    await montar(cierre)
    expect(screen.getByRole('heading', { level: 2, name: '¡Terminaste tu orientación!' })).toBeTruthy()
  })

  it('el código de retorno aparece antes de las recomendaciones (visible sin desplazarse)', async () => {
    await montar(retorno)
    const codigo = screen.getByLabelText('Código de retorno')
    const lista = screen.getByRole('tablist')
    expect(codigo.compareDocumentPosition(lista) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
