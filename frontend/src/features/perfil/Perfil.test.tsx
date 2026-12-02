import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import axe from 'axe-core'
import csvPerfiles from '../../../../backend/data/manantial-perfiles.csv?raw'
import { TURNOS_FIXTURE } from '@/features/orientation/fixtures/preguntas.fixture'
import { respuesta } from '@/features/orientation/questions/validacion'
import { PERFILES_FIXTURE } from './fixtures/perfiles.fixture'
import { construirMapa, declaracionDe, estadoPerfil, registrarDeclaracion, resumenDeclarativo } from './model/mapa'
import { CURSOS, type DeclaracionVista } from './model/perfil'
import PerfilPanel from './ui/PerfilPanel'

function leerCsv(texto: string) {
  const [cabecera, ...filas] = (texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto).trim().split(/\r?\n/)
  const columnas = cabecera!.split(',')
  return filas.map(f => Object.fromEntries(f.split(',').map((v, i) => [columnas[i]!, v])))
}
const lista = (v: string) => v.split(';').map(x => x.trim()).filter(Boolean)
const dilema = TURNOS_FIXTURE.dilema.pregunta!
const prioridad: DeclaracionVista = { preguntaId: 'S4_gusto_vs_facilidad', pregunta: '¿Qué prefieres?', categoria: 'prioridad', etiquetas: ['Algo que me encanta, aunque me cueste'] }
const preocupacion: DeclaracionVista = { preguntaId: 'S3_preocupacion', pregunta: '¿Qué es lo que más te preocupa al elegir?', categoria: 'preocupacion', etiquetas: ['Que sea muy cara'] }

afterEach(() => { delete document.documentElement.dataset.theme })

describe('Fixtures oficiales P01–P10', () => {
  const oficiales = leerCsv(csvPerfiles)
  it('coinciden con manantial-perfiles.csv en intereses, fortalezas, notas y presupuesto', () => {
    expect(Object.keys(PERFILES_FIXTURE)).toEqual(oficiales.map(r => r.id))
    for (const r of oficiales) {
      const p = PERFILES_FIXTURE[r.id as keyof typeof PERFILES_FIXTURE]
      expect(p.intereses).toEqual(lista(r.intereses!))
      expect(p.fortalezas).toEqual(lista(r.fortalezas!))
      expect(p.presupuestoMensual).toBe(Number(r.presupuesto_mensual_soles))
      for (const c of CURSOS) expect((p.notas as Record<string, string>)[c.codigo]).toBe(r[`nota_${c.etiqueta}`])
    }
  })
  it('omiten edad, grado, ciudad, preferencia y preocupación', () => {
    for (const p of Object.values(PERFILES_FIXTURE)) expect(Object.keys(p).sort()).toEqual(['fortalezas', 'intereses', 'notas', 'presupuestoMensual'])
  })
})

describe('Lógica del mapa (pura)', () => {
  it('solo registra elecciones cerradas aceptadas de preguntas declarables, sin texto ni omisiones', () => {
    expect(declaracionDe(dilema, respuesta(dilema, { codigos: ['a'] }))).toEqual(prioridad)
    expect(declaracionDe(dilema, respuesta(dilema, { omitida: true }))).toBeNull()
    const texto = TURNOS_FIXTURE.texto_corto.pregunta!
    expect(declaracionDe(texto, respuesta(texto, { message: 'algo personal' }))).toBeNull()
    const otra = TURNOS_FIXTURE.escala_5.pregunta!
    expect(declaracionDe(otra, respuesta(otra, { codigos: ['3'] }))).toBeNull()
    const repetida = registrarDeclaracion([prioridad], { ...prioridad, etiquetas: ['Me da igual'] })
    expect(repetida).toEqual([{ ...prioridad, etiquetas: ['Me da igual'] }])
  })
  it('construye cuatro cuadrantes trazables y un resumen que solo enumera', () => {
    const mapa = construirMapa(PERFILES_FIXTURE.P01, [prioridad, preocupacion])
    expect(mapa.fortalezas.map(({ texto, origen }) => ({ texto, origen }))).toEqual([{ texto: 'lógica', origen: 'perfil' }, { texto: 'paciencia', origen: 'perfil' }])
    expect(mapa.prioridades).toMatchObject([{ texto: 'Algo que me encanta, aunque me cueste', origen: 'sesion', contexto: '¿Qué prefieres?' }])
    expect(mapa.preocupaciones).toMatchObject([{ texto: 'Que sea muy cara', origen: 'sesion' }])
    expect(resumenDeclarativo(PERFILES_FIXTURE.P01, [prioridad])).toEqual([
      'Te interesa: tecnología, programar y videojuegos.',
      'Dices que se te da bien: lógica y paciencia.',
      'En la orientación elegiste: Algo que me encanta, aunque me cueste.',
      'Compartiste tus notas de 7 de 7 cursos.',
      'Presupuesto mensual de referencia: S/ 800.',
    ])
    expect(estadoPerfil(PERFILES_FIXTURE.P01, [prioridad, preocupacion])).toBe('completo')
    expect(estadoPerfil(PERFILES_FIXTURE.P01, [])).toBe('parcial')
    expect(estadoPerfil(null, [])).toBe('ausente')
  })
})

describe('PerfilPanel', () => {
  it('completo: cabecera, resumen, cuatro cuadrantes y notas con letras sin números', () => {
    const { container } = render(<PerfilPanel perfil={PERFILES_FIXTURE.P01} declaraciones={[prioridad, preocupacion]} />)
    expect(container.querySelector('[data-estado-perfil]')?.getAttribute('data-estado-perfil')).toBe('completo')
    expect(screen.getByRole('heading', { level: 2, name: 'Tu perfil' })).toBeTruthy()
    for (const titulo of ['Fortalezas', 'Intereses', 'Prioridades', 'Preocupaciones']) expect(screen.getByRole('heading', { level: 4, name: titulo })).toBeTruthy()
    const notas = screen.getByRole('heading', { level: 3, name: 'Notas que declaraste' }).closest('figure')!
    expect(notas.textContent).not.toMatch(/\d/)
    expect(screen.queryByText('Perfil en construcción')).toBeNull()
  })

  it('privacidad: no muestra edad, grado, ciudad, preferencia ni preocupación del CSV', () => {
    const { container } = render(<PerfilPanel perfil={PERFILES_FIXTURE.P01} declaraciones={[]} />)
    const texto = container.textContent ?? ''
    for (const prohibido of ['Lima', '16', '5.° de secundaria', 'carrera corta para trabajar pronto', 'que la universidad sea muy cara']) expect(texto).not.toContain(prohibido)
    expect(texto).not.toMatch(/%|aptitud/i) // sin porcentajes ni lenguaje de aptitud
  })

  it('parcial y ausente', () => {
    const { unmount } = render(<PerfilPanel perfil={{ ...PERFILES_FIXTURE.P03, fortalezas: [], notas: {} }} declaraciones={[]} />)
    expect(screen.getByText('Perfil en construcción')).toBeTruthy()
    expect(screen.getAllByText('Aún no lo compartiste.')).toHaveLength(3)
    expect(screen.getByText('Todavía no compartiste tus notas.')).toBeTruthy()
    unmount()
    render(<PerfilPanel perfil={null} declaraciones={[]} />)
    expect(screen.getByRole('status').textContent).toBe('Todavía no tenemos información para tu perfil.')
  })

  it('presupuesto 0: nota de ambigüedad', () => {
    render(<PerfilPanel perfil={{ ...PERFILES_FIXTURE.P01, presupuestoMensual: 0 }} declaraciones={[]} />)
    expect(screen.getByText(/puede indicar una opción pública o con beca/)).toBeTruthy()
  })

  it.each(['light', 'dark'])('sin violaciones estructurales de axe en tema %s', async theme => {
    document.documentElement.dataset.theme = theme
    const { container } = render(<PerfilPanel perfil={PERFILES_FIXTURE.P05} declaraciones={[prioridad]} />)
    expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})
