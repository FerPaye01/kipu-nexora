/** 05.4 · Contexto de las elecciones, reemplazo, trazabilidad por cuadrante, privacidad y fixture de laboratorio. */
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import axe from 'axe-core'
import { TURNOS_FIXTURE } from '@/features/orientation/fixtures/preguntas.fixture'
import { respuesta } from '@/features/orientation/questions/validacion'
import { DECLARACIONES_FIXTURE } from './fixtures/declaraciones.fixture'
import { PERFILES_FIXTURE } from './fixtures/perfiles.fixture'
import { construirMapa, declaracionDe, registrarDeclaracion } from './model/mapa'
import { MapaAutoconocimiento } from './ui/MapaAutoconocimiento'

afterEach(() => { delete document.documentElement.dataset.theme })
const dilema = TURNOS_FIXTURE.dilema.pregunta!
const cuadrante = (c: string) => document.querySelector<HTMLElement>(`[data-cuadrante="${c}"]`)!

describe('Contexto y reemplazo (lógica)', () => {
  it('guarda el texto original de la pregunta y el identificador estable', () => {
    expect(declaracionDe(dilema, respuesta(dilema, { codigos: ['igual'] }))).toEqual({
      preguntaId: 'S4_gusto_vs_facilidad', pregunta: '¿Qué prefieres?', categoria: 'prioridad', etiquetas: ['Me da igual'],
    })
  })
  it('una nueva respuesta a la misma pregunta reemplaza la anterior, sin duplicados', () => {
    const primera = declaracionDe(dilema, respuesta(dilema, { codigos: ['a'] }))
    const segunda = declaracionDe(dilema, respuesta(dilema, { codigos: ['b'] }))
    const lista = registrarDeclaracion(registrarDeclaracion([], primera), segunda)
    expect(lista).toHaveLength(1)
    expect(construirMapa(null, lista).prioridades.map(i => i.texto)).toEqual(['Algo que me gusta y se me da fácil'])
  })
  it('claves estables y únicas aunque se repita la etiqueta en preguntas distintas', () => {
    const otra = { ...dilema, id: 'S4_gusto_vs_viabilidad', texto: '¿Y entre estas dos?' }
    const lista = registrarDeclaracion(
      registrarDeclaracion([], declaracionDe(dilema, respuesta(dilema, { codigos: ['igual'] }))),
      declaracionDe(otra, respuesta(otra, { codigos: ['igual'] })))
    const claves = construirMapa(null, lista).prioridades.map(i => i.clave)
    expect(new Set(claves).size).toBe(2)
  })
})

describe('Mapa con contexto y origen real', () => {
  it('la elección se muestra principal y la pregunta como contexto secundario', () => {
    render(<MapaAutoconocimiento mapa={construirMapa(PERFILES_FIXTURE.P01, [...DECLARACIONES_FIXTURE])} />)
    const item = within(cuadrante('prioridades')).getByText('Me da igual').closest('li')!
    const [eleccion, contexto] = [...item.children] as HTMLElement[]
    expect(eleccion!.textContent).toBe('Me da igual')
    expect(eleccion!.className).toMatch(/font-semibold/)
    expect(contexto!.textContent).toBe('Respuesta a la pregunta: ¿Y entre estas dos?')
    expect(contexto!.className).toMatch(/text-muted/)
  })

  it('origen por cuadrante derivado de sus datos; vacío sin origen atribuido', () => {
    const { unmount } = render(<MapaAutoconocimiento mapa={construirMapa(PERFILES_FIXTURE.P01, [...DECLARACIONES_FIXTURE])} />)
    expect(screen.getByTestId('origen-fortalezas').textContent).toBe('Origen: De tu perfil')
    expect(screen.getByTestId('origen-intereses').textContent).toBe('Origen: De tu perfil')
    expect(screen.getByTestId('origen-prioridades').textContent).toBe('Origen: De tus respuestas')
    expect(screen.getByTestId('origen-preocupaciones').textContent).toBe('Origen: De tus respuestas')
    unmount()
    render(<MapaAutoconocimiento mapa={construirMapa(PERFILES_FIXTURE.P01, [])} />)
    expect(screen.queryByTestId('origen-prioridades')).toBeNull()
    expect(within(cuadrante('prioridades')).getByText('Aún no lo compartiste.')).toBeTruthy()
  })

  it('privacidad: sin texto libre ni números de calificación en el mapa', () => {
    const texto = TURNOS_FIXTURE.texto_corto.pregunta!
    const libre = declaracionDe(texto, respuesta(texto, { message: 'Mi nombre es Ana' }))
    const { container } = render(<MapaAutoconocimiento mapa={construirMapa(PERFILES_FIXTURE.P01, registrarDeclaracion([...DECLARACIONES_FIXTURE], libre))} />)
    expect(container.textContent).not.toContain('Ana')
    expect(container.textContent).not.toMatch(/%|puntaje \d|aptitud|diagnóstico de/i)
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<MapaAutoconocimiento mapa={construirMapa(PERFILES_FIXTURE.P01, [...DECLARACIONES_FIXTURE])} />)
    expect((await axe.run(container)).violations.filter(v => v.id !== 'color-contrast').map(v => v.id)).toEqual([])
  })
})

describe('Fixture de laboratorio (banco oficial)', () => {
  it('usa solo preguntas declarables con textos y etiquetas del banco, y no altera P01–P10', () => {
    expect(DECLARACIONES_FIXTURE.map(d => d.preguntaId)).toEqual(['S3_ambicion', 'S4_gusto_vs_facilidad', 'S4_gusto_vs_viabilidad', 'S3_preocupacion'])
    expect(DECLARACIONES_FIXTURE.map(d => d.pregunta)).toEqual([
      'Al terminar el colegio, ¿qué prefieres?', '¿Qué prefieres?', '¿Y entre estas dos?', '¿Qué es lo que más te preocupa al elegir?',
    ])
    expect(DECLARACIONES_FIXTURE.at(-1)).toMatchObject({ categoria: 'preocupacion', etiquetas: ['Que sea muy cara', 'Equivocarme de carrera'] })
    for (const p of Object.values(PERFILES_FIXTURE)) expect(Object.keys(p).sort()).toEqual(['fortalezas', 'intereses', 'notas', 'presupuestoMensual'])
  })
})
