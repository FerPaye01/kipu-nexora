import { describe, expect, it } from 'vitest'
import type { components } from '@/shared/api/tipos'
import { perfilDesdeTransporte, preguntaDesdeTransporte, solicitudDesdeRespuesta, turnoDesdeTransporte } from './adaptador'
import { respuesta } from '../questions/validacion'
import { carrerasDelTurno, preguntaActiva } from './resultados'
import type { PreguntaVista } from './vista'

type Contrato = components['schemas']
const ejemplos = import.meta.glob<string>('../../../../contracts/d301f24/examples/*.json', {
  query: '?raw', import: 'default', eager: true,
})
const ejemplo = (nombre: string): Contrato['TurnoRespuesta'] => JSON.parse(
  ejemplos[`../../../../contracts/d301f24/examples/${nombre}.json`]!)
const sessionId = '7d243da4-d931-413d-9934-6e2873c1c48c'
const pregunta = (cambios: Partial<PreguntaVista> = {}): PreguntaVista => ({
  id: 'S3_prueba', tipo: 'opcion_unica', texto: 'Pregunta sintética', ayuda: null,
  opciones: [{ codigo: 'a', etiqueta: 'A', descripcion: null }], minSelecciones: 1,
  maxSelecciones: 1, permiteSaltar: false, permiteTexto: false, ...cambios,
})

describe('ejemplos oficiales de d301f24', () => {
  it.each(['turno-pregunta', 'turno-recomendaciones', 'turno-aviso-riesgo', 'turno-familia', 'turno-codigo-retorno', 'turno-cierre'])(
    'adapta %s sin mutaciones, con metadatos y orden originales', nombre => {
      const dto = ejemplo(nombre)
      const original = structuredClone(dto)
      const resultado = turnoDesdeTransporte(dto)
      expect(dto).toEqual(original)
      expect(resultado.sessionId).toBe(dto.session_id)
      expect(resultado.notaFamilia).toBe(dto.family_comparison_note)
      expect(resultado.codigoRetorno).toBe(dto.codigo_retorno)
      expect(resultado.turno.status).toBe(dto.status)
      expect(resultado.turno.recomendaciones?.map(r => r.id)).toEqual(dto.recommendations.map(r => r.career_id))
      expect(resultado.turno.recomendaciones?.map(r => r.fuente)).toEqual(dto.recommendations.map(r => r.origen_dato))
      expect(resultado.turno.pregunta?.id ?? null).toBe(dto.pregunta?.id ?? null)
      expect(resultado.turno.aviso?.texto ?? null).toBe(dto.aviso?.texto ?? null)
    })
  it('conserva motivos, costos, familia y afinidades sin inventar campos', () => {
    const dto = ejemplo('turno-recomendaciones')
    const r = turnoDesdeTransporte(dto).turno.recomendaciones![0]!
    const original = dto.recommendations[0]!
    expect(r.razon).toBe(original.por_que_encaja_estudiante)
    expect(r.pensionMin).toBe(original.pension_min_soles)
    expect(r.familia?.salidas).toEqual(original.resumen_familia.salidas_laborales)
    expect(r.afinidades).toEqual(original.afinidades_detectadas)
    r.afinidades?.push('solo en vista')
    expect(original.afinidades_detectadas).not.toContain('solo en vista')
  })
  it('feedback usa las recomendaciones del nuevo turno, sin conservar las anteriores', () => {
    const dto = ejemplo('turno-recomendaciones')
    const actualizado = { ...dto, recommendations: [...dto.recommendations].reverse() }
    expect(turnoDesdeTransporte(actualizado).turno.carrerasFeedback.map(c => c.careerId))
      .toEqual(actualizado.recommendations.map(c => c.career_id))
  })
  it('el aviso conserva prioridad sobre feedback mediante la política existente', () => {
    const dto = ejemplo('turno-aviso-riesgo')
    const t = turnoDesdeTransporte(dto).turno
    expect(t.aviso).not.toBeNull()
    expect(preguntaActiva(t)?.id).toBe(dto.pregunta?.id)
    t.pregunta = pregunta({ id: 'S6_feedback', tipo: 'feedback' })
    expect(preguntaActiva(t)).toBeNull()
  })
  it('no fabrica alternativas para un ready incompleto', () => {
    const dto = ejemplo('turno-recomendaciones')
    dto.recommendations = dto.recommendations.slice(0, 1)
    const t = turnoDesdeTransporte(dto).turno
    expect(t.status).toBe('ready')
    expect(t.recomendaciones).toHaveLength(1)
    expect(preguntaActiva(t)).toBeNull()
    expect(carrerasDelTurno(t)).toEqual([])
  })
})

describe('perfil y nulabilidad', () => {
  it.each([0, null, 800])('preserva presupuesto %s', presupuesto => {
    expect(perfilDesdeTransporte({ presupuesto_mensual_soles: presupuesto }).presupuestoMensual).toBe(presupuesto)
  })
  it('ausencia de notas y fortalezas no se convierte en inferencias', () => {
    expect(perfilDesdeTransporte({})).toEqual({ intereses: [], fortalezas: [], notas: {}, presupuestoMensual: null })
  })
  it('solo expone campos vocacionales y convierte nombres oficiales de cursos', () => {
    const p = perfilDesdeTransporte({ edad: 16, grado: '5.° de secundaria', preferencia: 'dato sintético',
      preocupacion: 'dato sintético', notas: { 'Matemática': 'AD', 'Inglés': 'B' } })
    expect(Object.keys(p).sort()).toEqual(['fortalezas', 'intereses', 'notas', 'presupuestoMensual'])
    expect(p.notas).toEqual({ matematica: 'AD', ingles: 'B' })
  })
  it('aplica solo defaults documentados de las opciones', () => {
    const p = preguntaDesdeTransporte({ id: 'S3_prueba', tipo: 'swipe', texto: 'Prueba',
      opciones: [{ codigo: 'a', etiqueta: 'A' }], min_selecciones: 0, max_selecciones: 1,
      permite_saltar: true, permite_texto: false })
    expect(p.opciones[0]).toEqual({ codigo: 'a', etiqueta: 'A', descripcion: null, requiereCarrera: false })
    expect(p.ayuda).toBeNull()
    expect(p.minSelecciones).toBe(0)
    expect(p.permiteSaltar).toBe(true)
  })
})

describe('solicitudes con lista explícita de propiedades', () => {
  it.each(['opcion_unica', 'opcion_multiple', 'escala_5', 'rango_presupuesto', 'dilema', 'swipe'] as const)(
    'envía códigos de %s sin etiquetas ni propiedades de vista', tipo => {
      const p = pregunta({ tipo })
      const r = { ...respuesta(p, { codigos: ['a'] }), extra: 'no transportar' }
      expect(solicitudDesdeRespuesta(sessionId, p, r)).toEqual({ session_id: sessionId,
        respuesta: { pregunta_id: p.id, codigos: ['a'] } })
    })
  it('texto corto envía exclusivamente message', () => {
    const p = pregunta({ tipo: 'texto_corto', permiteTexto: true })
    expect(solicitudDesdeRespuesta(sessionId, p, respuesta(p, { message: 'Texto sintético' })))
      .toEqual({ session_id: sessionId, message: 'Texto sintético' })
  })
  it('rechaza texto adicional ambiguo', () => {
    const p = pregunta({ permiteTexto: true })
    expect(() => solicitudDesdeRespuesta(sessionId, p, respuesta(p, { codigos: ['a'], message: 'Texto' }))).toThrow('pendiente')
  })
  it('preserva notas y no_se sin convertirlas en puntajes', () => {
    const p = pregunta({ tipo: 'notas_cursos' })
    expect(solicitudDesdeRespuesta(sessionId, p, respuesta(p, { valor: { a: 'no_se' } })))
      .toEqual({ session_id: sessionId, respuesta: { pregunta_id: p.id, codigos: [], valor: { a: 'no_se' } } })
    expect(() => solicitudDesdeRespuesta(sessionId, p, respuesta(p, { valor: { a: 'AD', ajena: 'A' } }))).toThrow()
  })
  it.each([true, false])('respeta requiere_carrera=%s', requiereCarrera => {
    const p = pregunta({ tipo: 'feedback', opciones: [{ codigo: 'a', etiqueta: 'A', descripcion: null, requiereCarrera }] })
    const r = respuesta(p, { codigos: ['a'], careerId: requiereCarrera ? 'C27' : null })
    expect(solicitudDesdeRespuesta(sessionId, p, r).respuesta?.career_id).toBe(requiereCarrera ? 'C27' : undefined)
    expect(() => solicitudDesdeRespuesta(sessionId, p, { ...r, careerId: requiereCarrera ? null : 'C27' })).toThrow()
  })
  it('solo omite cuando backend lo permite', () => {
    const p = pregunta({ permiteSaltar: true })
    expect(solicitudDesdeRespuesta(sessionId, p, respuesta(p, { omitida: true })).respuesta)
      .toEqual({ pregunta_id: p.id, codigos: [] })
    expect(() => solicitudDesdeRespuesta(sessionId, { ...p, permiteSaltar: false }, respuesta(p, { omitida: true }))).toThrow()
  })
  it('rechaza pregunta desfasada, códigos desconocidos, repetidos y selecciones fuera del límite', () => {
    const p = pregunta()
    for (const r of [{ ...respuesta(p, { codigos: ['a'] }), preguntaId: 'S0_otro' }, respuesta(p, { codigos: ['otro'] }),
      respuesta(p, { codigos: ['a', 'a'] }), respuesta(p)]) {
      expect(() => solicitudDesdeRespuesta(sessionId, p, r)).toThrow()
    }
  })
})
