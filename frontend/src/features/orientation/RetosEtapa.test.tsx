/**
 * Etapa de retos `S3_reto` dentro de la orientación. El backend aún no la emite: la pregunta de transporte se construye
 * aquí (solo en pruebas) con el esquema existente y los códigos acordados.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import pregunta from '../../../contracts/d301f24/examples/turno-pregunta.json'
import recomendaciones from '../../../contracts/d301f24/examples/turno-recomendaciones.json'
import turnoRetoOficial from '../../../contracts/cc58df5/examples/turno-reto.json'
import { codigosDeclarados, codigosParaPregunta, esPreguntaRetos } from '@/features/juegos/s3Reto'
import type { ResultadoReto } from '@/features/juegos/tipos'
import { construirMapa, declaracionDe } from '@/features/perfil/model/mapa'
import { vTurnoRespuesta } from '@/shared/api/validacion'
import { HttpGateway } from './gateway/httpGateway'
import type { OrientationGateway, ResultadoTurno } from './gateway/OrientationGateway'
import { turnoDesdeTransporte } from './model/adaptador'
import { ESTADO_INICIAL, reducer } from './model/estado'
import OrientationPage from './OrientationPage'
import { TEXTO_TRANSPARENCIA } from './questions/RetosPregunta'
import { respuesta } from './questions/validacion'

const clonar = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const json = (cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json' } })
const CODIGOS = [['logica_conecta', 'Conecta la solución'], ['espacial_disena', 'Diseña tu espacio'], ['emprende_primer', 'Tu primer emprendimiento'],
  ['resolver', 'Resolver'], ['crear', 'Crear'], ['decidir', 'Decidir'], ['planificar', 'Planificar']] as const

/** Turno de transporte con `S3_reto`, validado por el validador runtime real. */
function turnoRetos({ codigos = CODIGOS.map(c => c[0]) as readonly string[], max = 7 } = {}) {
  const t = clonar(pregunta)
  t.estado = 'S3'
  t.agent_message = 'Prueba un minireto, si quieres.'
  t.pregunta = {
    id: 'S3_reto', tipo: 'opcion_multiple', texto: '¿Te animas a probar un minireto?', ayuda: null,
    opciones: CODIGOS.filter(([c]) => codigos.includes(c)).map(([codigo, etiqueta]) => ({ codigo, etiqueta, descripcion: null, requiere_carrera: false })),
    min_selecciones: 1, max_selecciones: max, permite_saltar: true, permite_texto: false,
  } as unknown as typeof t.pregunta
  const r = vTurnoRespuesta(t, 'prueba')
  if (!r.ok) throw new Error(`Turno de prueba inválido: ${r.ruta} ${r.motivo}`)
  return r.valor
}
const vista = (t: ReturnType<typeof turnoRetos>): ResultadoTurno => { const { sessionId, turno } = turnoDesdeTransporte(t); return { sessionId, turno } }

function gateway(inicio: ResultadoTurno, responder?: OrientationGateway['responder']): OrientationGateway {
  return { iniciar: vi.fn(async () => inicio), responder: vi.fn(responder ?? (() => new Promise<ResultadoTurno>(() => {}))) }
}
async function montar(g: OrientationGateway) {
  const user = userEvent.setup()
  render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
  await screen.findByRole('heading', { level: 2, name: '¿Te animas a probar un minireto?' }, { timeout: 8000 })
  return user
}
/** Juega «Tu primer emprendimiento» y responde la reflexión cerrada. */
async function jugarEmprende(user: ReturnType<typeof userEvent.setup>, reflexion: { disfrute?: string; gustos?: string[]; omitir?: boolean }, cerrar = true) {
  if (!screen.queryByRole('dialog')) await user.click(screen.getByRole('button', { name: /Empezar un reto|Ver retos/ }))
  else await user.click(screen.getByRole('button', { name: /Ver otros retos/ }))
  await user.click(await screen.findByRole('button', { name: /Elegir.*Tu primer emprendimiento/ }, { timeout: 8000 }))
  await user.click(screen.getByRole('button', { name: /Empezar/ }))
  await user.type(await screen.findByRole('textbox', { name: 'Cantidad de Galletas' }, { timeout: 8000 }), '5')
  await user.click(screen.getByRole('button', { name: /Abrir la tienda/ }))
  await user.click(screen.getByRole('button', { name: /Terminar aquí/ }))
  if (reflexion.omitir) await user.click(screen.getByRole('button', { name: 'Omitir' }))
  else await reflexionar(user, reflexion)
  if (cerrar) await volver(user)
}
/** Cierra la experiencia a pantalla completa y vuelve a la orientación. */
async function volver(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Volver a la orientación/ }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}
async function reflexionar(user: ReturnType<typeof userEvent.setup>, reflexion: { disfrute?: string; gustos?: string[] }) {
  if (reflexion.disfrute) await user.click(within(enReflexion()).getByRole('radio', { name: reflexion.disfrute }))
  for (const g of reflexion.gustos ?? []) await user.click(within(enReflexion()).getByRole('checkbox', { name: g }))
  await user.click(screen.getByRole('button', { name: /Guardar reflexión/ }))
}
const enReflexion = () => screen.getByRole('region', { name: /Cómo te fue/ })
const compartir = () => screen.getByRole('group', { name: 'Lo que compartiremos' })
const enviar = () => screen.getByRole('button', { name: /^Enviar/ })
const deshabilitado = (b: HTMLElement) => b.hasAttribute('disabled') || b.getAttribute('aria-disabled') === 'true'

beforeAll(async () => {
  await Promise.all([import('./questions/RetosPregunta'), import('@/features/juegos/ChallengesHub'), import('@/features/juegos/retos/emprende/EmprendePrimer'), import('./ui/ResultadosPanel')])
}, 60_000)
afterEach(() => { vi.restoreAllMocks() })

describe('Mapeo de reflexiones a códigos (puro)', () => {
  const r = (retoId: ResultadoReto['retoId'], reflexion: ResultadoReto['reflexion'], estado: ResultadoReto['estado'] = 'completado'): ResultadoReto =>
    ({ retoId, estado, pasosRealizados: 99, reflexion })
  it('solo lo declarado: disfrute ≥ 4 o «repetiría: sí» aporta el reto; los gustos se traducen tal cual; sin duplicados', () => {
    expect(codigosDeclarados([
      r('logica_conecta', { disfrute: 5, gustoMas: ['resolver', 'planificar'], repetiria: null }),
      r('espacial_disena', { disfrute: 3, gustoMas: ['resolver', 'nada_especial'], repetiria: 'tal_vez' }),
      r('emprende_primer', { disfrute: null, gustoMas: ['decidir'], repetiria: 'si' }),
      r('logica_conecta', { disfrute: 4, gustoMas: ['resolver'], repetiria: null }),
    ])).toEqual(['logica_conecta', 'resolver', 'planificar', 'emprende_primer', 'decidir'])
  })
  it('no infiere nada de abandono, pasos, reflexión omitida ni «nada en especial»', () => {
    expect(codigosDeclarados([
      r('logica_conecta', null, 'abandonado'),
      r('espacial_disena', null),
      r('emprende_primer', { disfrute: 2, gustoMas: ['nada_especial'], repetiria: 'no' }),
    ])).toEqual([])
  })
  it('valida contra las opciones del backend y usa su orden', () => {
    const p = vista(turnoRetos({ codigos: ['logica_conecta', 'resolver', 'crear'] })).turno.pregunta!
    expect(codigosParaPregunta(p, ['crear', 'emprende_primer', 'logica_conecta', 'otro'])).toEqual(['logica_conecta', 'crear'])
  })
  it('detección: solo `S3_reto` de opción múltiple', () => {
    const p = vista(turnoRetos()).turno.pregunta!
    expect(esPreguntaRetos(p)).toBe(true)
    expect(esPreguntaRetos({ ...p, id: 'S2_dificultad' })).toBe(false)
    expect(esPreguntaRetos({ ...p, tipo: 'opcion_unica' })).toBe(false)
    expect(esPreguntaRetos(null)).toBe(false)
  })
})

describe('Etapa S3_reto en la orientación', { timeout: 60_000 }, () => {
  it('ejemplo oficial del backend (cc58df5): valida, se detecta y ofrece los tres retos', async () => {
    const r = vTurnoRespuesta(clonar(turnoRetoOficial), 'oficial')
    if (!r.ok) throw new Error(`Ejemplo oficial inválido: ${r.ruta} ${r.motivo}`)
    const { sessionId, turno } = turnoDesdeTransporte(r.valor)
    expect(esPreguntaRetos(turno.pregunta)).toBe(true)
    expect(turno.pregunta!.opciones.map(o => o.codigo)).toEqual(CODIGOS.map(c => c[0]))
    const user = userEvent.setup()
    render(<OrientationPage gateway={gateway({ sessionId, turno })} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: turnoRetoOficial.pregunta.texto }, { timeout: 8000 })
    expect(screen.getByText(TEXTO_TRANSPARENCIA)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Empezar un reto/ }))
    await screen.findByRole('heading', { level: 2, name: 'Elige un minireto' }, { timeout: 8000 })
    expect(screen.getAllByRole('button', { name: /^Elegir/ })).toHaveLength(3)
  })

  it('muestra transparencia, ofrece solo los retos que el backend lista y no permite enviar sin declaraciones', async () => {
    const user = await montar(gateway(vista(turnoRetos({ codigos: ['logica_conecta', 'emprende_primer', 'resolver'] }))))
    expect(screen.getByText(TEXTO_TRANSPARENCIA)).toBeTruthy()
    expect(deshabilitado(enviar())).toBe(true)
    expect(screen.getByRole('button', { name: 'Saltar' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Empezar un reto/ }))
    await screen.findByRole('heading', { level: 2, name: 'Elige un minireto' }, { timeout: 8000 })
    expect(screen.queryByRole('button', { name: /Elegir.*Diseña tu espacio/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: /^Elegir/ })).toHaveLength(2)
  })

  it('un reto: traduce la reflexión, deduplica, permite desmarcar y envía UNA respuesta (sin doble envío)', async () => {
    const g = gateway(vista(turnoRetos()))
    const user = await montar(g)
    await jugarEmprende(user, { disfrute: 'Mucho', gustos: ['Decidir', 'Planificar'] })
    const grupo = compartir()
    expect(within(grupo).getAllByRole('checkbox').map(c => (c as HTMLInputElement).value)).toEqual(['emprende_primer', 'decidir', 'planificar'])
    await user.click(within(grupo).getByRole('checkbox', { name: 'Planificar' }))
    await user.click(enviar())
    await user.click(enviar())
    await waitFor(() => expect(g.responder).toHaveBeenCalledTimes(1))
    expect((g.responder as ReturnType<typeof vi.fn>).mock.calls[0]![1]).toMatchObject({ preguntaId: 'S3_reto', codigos: ['emprende_primer', 'decidir'], omitida: false })
  })

  it('pantalla completa: cerrar (botón o Escape) no envía ni avanza; reabrir conserva lo declarado; foco vuelve al CTA', async () => {
    const g = gateway(vista(turnoRetos()))
    const user = await montar(g)
    const cta = screen.getByRole('button', { name: /Empezar un reto/ })
    expect(cta.getAttribute('aria-haspopup')).toBe('dialog')
    await user.click(cta)
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByRole('heading', { name: 'NEXI Challenges' })).toBeTruthy()
    await within(dialogo).findByRole('heading', { level: 2, name: 'Elige un minireto' }, { timeout: 8000 })
    await waitFor(() => expect(dialogo.contains(document.activeElement)).toBe(true))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /Empezar un reto/ })))
    await jugarEmprende(user, { disfrute: 'Mucho', gustos: ['Crear'] })
    expect(g.responder).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 2, name: '¿Te animas a probar un minireto?' })).toBeTruthy()
    expect(within(compartir()).getAllByRole('checkbox').map(c => (c as HTMLInputElement).value)).toEqual(['emprende_primer', 'crear'])
    // Reabrir y cerrar de nuevo: lo declarado se conserva y sigue sin enviarse nada.
    await user.click(screen.getByRole('button', { name: /Ver retos/ }))
    expect(await screen.findByText(/Ya probaste 1/)).toBeTruthy()
    await volver(user)
    expect(within(compartir()).getAllByRole('checkbox')).toHaveLength(2)
    expect(screen.getByText(/Retos probados: 1/)).toBeTruthy()
    expect(g.responder).not.toHaveBeenCalled()
  })

  it('varios retos: acumula lo declarado sin duplicar códigos', async () => {
    const g = gateway(vista(turnoRetos()))
    const user = await montar(g)
    await jugarEmprende(user, { disfrute: 'Bastante', gustos: ['Decidir'] }, false)
    await jugarEmprende(user, { disfrute: 'Mucho', gustos: ['Decidir', 'Crear'] })
    expect(within(compartir()).getAllByRole('checkbox').map(c => (c as HTMLInputElement).value)).toEqual(['emprende_primer', 'crear', 'decidir'])
    await user.click(enviar())
    await waitFor(() => expect(g.responder).toHaveBeenCalledTimes(1))
    expect((g.responder as ReturnType<typeof vi.fn>).mock.calls[0]![1]).toMatchObject({ codigos: ['emprende_primer', 'crear', 'decidir'] })
  })

  it('reflexión omitida: nada que compartir; solo queda probar otro o saltar', async () => {
    const user = await montar(gateway(vista(turnoRetos())))
    await jugarEmprende(user, { omitir: true })
    expect(screen.getByText(/no marcaron preferencias/)).toBeTruthy()
    expect(within(compartir()).queryAllByRole('checkbox')).toHaveLength(0)
    expect(deshabilitado(enviar())).toBe(true)
  })

  it('más códigos que el máximo del backend: no se trunca; pide desmarcar', async () => {
    const g = gateway(vista(turnoRetos({ max: 2 })))
    const user = await montar(g)
    await jugarEmprende(user, { disfrute: 'Mucho', gustos: ['Decidir', 'Planificar'] })
    expect(deshabilitado(enviar())).toBe(true)
    expect(screen.getByText('Elige hasta 2.')).toBeTruthy()
    await user.click(within(compartir()).getByRole('checkbox', { name: 'Tu primer emprendimiento' }))
    await user.click(enviar())
    await waitFor(() => expect(g.responder).toHaveBeenCalledTimes(1))
    expect((g.responder as ReturnType<typeof vi.fn>).mock.calls[0]![1]).toMatchObject({ codigos: ['decidir', 'planificar'] })
  })

  it('omitir con el gateway HTTP real: envía `codigos: []` y espera el siguiente turno real', async () => {
    const vigente = turnoRetos()
    const siguiente = { ...clonar(recomendaciones), session_id: vigente.session_id }
    const cuerpos: unknown[] = []
    const fetchMock = vi.fn(async (_: RequestInfo | URL, init?: RequestInit) => { cuerpos.push(JSON.parse(String(init?.body))); return json(cuerpos.length === 1 ? vigente : siguiente) })
    const user = await montar(HttpGateway.desdeOrigen('http://127.0.0.1:8000', { fetch: fetchMock as typeof fetch }))
    await user.click(screen.getByRole('button', { name: 'Saltar' }))
    await screen.findByRole('heading', { level: 2, name: 'Caminos para explorar' }, { timeout: 8000 })
    expect(cuerpos[1]).toEqual({ session_id: vigente.session_id, respuesta: { pregunta_id: 'S3_reto', codigos: [] } })
    // Bajo resultados: repaso explícitamente sin efecto, no un segundo selector igual.
    expect(await screen.findByRole('heading', { level: 3, name: /Vuelve a jugar/ }, { timeout: 8000 })).toBeTruthy()
    expect(screen.getByText(/ya se envió/)).toBeTruthy()
    expect(screen.getByText(/jugar no modifica tus recomendaciones/)).toBeTruthy()
  })

  it('las demás preguntas siguen con su renderizador normal', async () => {
    const r = vTurnoRespuesta(clonar(pregunta), 'p')
    if (!r.ok) throw new Error('ejemplo inválido')
    const { sessionId, turno } = turnoDesdeTransporte(r.valor)
    render(<OrientationPage gateway={gateway({ sessionId, turno })} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: /complica/ }, { timeout: 8000 })
    expect(screen.queryByText(TEXTO_TRANSPARENCIA)).toBeNull()
    expect(screen.queryByRole('group', { name: 'Lo que compartiremos' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: /No sé qué me gusta/ })).toBeTruthy()
  })
})

describe('Estado, reinicio y mapa de autoconocimiento', () => {
  it('reinicio: la marca de la etapa se limpia al iniciar otra sesión', () => {
    const exito = reducer({ ...ESTADO_INICIAL, fase: 'iniciando', peticion: 1 }, { tipo: 'EXITO', peticion: 1, resultado: vista(turnoRetos()) })
    expect(exito.etapaRetos).toBe(true)
    expect(reducer(exito, { tipo: 'INICIAR', peticion: 2 }).etapaRetos).toBe(false)
  })

  it('la etapa se reinicia limpia al volver a montar la pregunta (otra sesión)', async () => {
    const g = gateway(vista(turnoRetos()))
    const user = await montar(g)
    await jugarEmprende(user, { disfrute: 'Mucho' })
    expect(within(compartir()).getAllByRole('checkbox')).toHaveLength(1)
    cleanup()
    render(<OrientationPage gateway={g} modo="solo" onSalir={vi.fn()} />)
    await screen.findByRole('heading', { level: 2, name: '¿Te animas a probar un minireto?' }, { timeout: 8000 })
    expect(screen.getByText(/Aún nada/)).toBeTruthy()
  }, 60_000)

  it('mapa: las elecciones ACEPTADAS de S3_reto entran en intereses con procedencia «retos», con la etiqueta del backend', () => {
    const p = vista(turnoRetos()).turno.pregunta!
    const d = declaracionDe(p, respuesta(p, { codigos: ['logica_conecta', 'crear'] }))
    expect(d).toMatchObject({ categoria: 'experiencia', etiquetas: ['Conecta la solución', 'Crear'] })
    const mapa = construirMapa(null, [d!])
    expect(mapa.intereses.map(i => [i.texto, i.origen])).toEqual([['Conecta la solución', 'experiencia'], ['Crear', 'experiencia']])
    expect(declaracionDe(p, respuesta(p, { omitida: true }))).toBeNull()
  })
})
