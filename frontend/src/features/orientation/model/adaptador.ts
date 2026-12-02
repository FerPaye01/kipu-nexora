import type { components } from '@/shared/api/tipos'
import { CURSOS, type PerfilVista } from '@/features/perfil/model/perfil'
import type { RecomendacionVista } from './recomendacion'
import type { PreguntaVista, RespuestaVista, TurnoVista } from './vista'
import { NOTAS } from './vista'
import { respuestaValida } from '../questions/validacion'

type Contrato = components['schemas']

export function preguntaDesdeTransporte(p: Contrato['Pregunta']): PreguntaVista {
  return {
    id: p.id, tipo: p.tipo, texto: p.texto, ayuda: p.ayuda ?? null,
    opciones: p.opciones.map(o => ({ codigo: o.codigo, etiqueta: o.etiqueta,
      descripcion: o.descripcion ?? null, requiereCarrera: o.requiere_carrera ?? false })),
    minSelecciones: p.min_selecciones, maxSelecciones: p.max_selecciones,
    permiteSaltar: p.permite_saltar, permiteTexto: p.permite_texto,
  }
}

export function perfilDesdeTransporte(p: Contrato['Perfil']): PerfilVista {
  const notas: PerfilVista['notas'] = {}
  for (const curso of CURSOS) {
    const nota = p.notas?.[curso.etiqueta]
    if (nota !== undefined) notas[curso.codigo] = nota
  }
  return { intereses: [...(p.intereses ?? [])], fortalezas: [...(p.fortalezas ?? [])],
    notas, presupuestoMensual: p.presupuesto_mensual_soles ?? null }
}

export function recomendacionDesdeTransporte(r: Contrato['Recomendacion']): RecomendacionVista {
  return {
    id: r.career_id, nombre: r.nombre, tipo: r.tipo, area: r.area,
    duracionAnios: r.duracion_anios, pensionMin: r.pension_min_soles, pensionMax: r.pension_max_soles,
    fuente: r.origen_dato, estadoEconomico: r.estado_economico, viabilidad: r.viabilidad_economica,
    razon: r.por_que_encaja_estudiante, afinidades: [...r.afinidades_detectadas],
    familia: { inversion: r.resumen_familia.inversion_estimada, requisitos: r.resumen_familia.requisitos,
      salidas: [...r.resumen_familia.salidas_laborales], consejo: r.resumen_familia.alerta_o_consejo },
  }
}

/** Metadatos conservados fuera del turno visible; su consumo corresponde a 04.4.6–7. */
export function turnoDesdeTransporte(r: Contrato['TurnoRespuesta']): {
  sessionId: string; turno: TurnoVista; notaFamilia: string | null; codigoRetorno: string | null
} {
  return {
    sessionId: r.session_id, notaFamilia: r.family_comparison_note, codigoRetorno: r.codigo_retorno,
    turno: {
      status: r.status, etapa: r.estado, completitud: r.profile_completeness, mensajeNexi: r.agent_message,
      pregunta: r.pregunta === null ? null : preguntaDesdeTransporte(r.pregunta),
      recomendaciones: r.recommendations.map(recomendacionDesdeTransporte),
      carrerasFeedback: r.recommendations.map(c => ({ careerId: c.career_id, nombre: c.nombre })),
      perfil: perfilDesdeTransporte(r.updated_profile),
      aviso: r.aviso === null ? null : { tipo: r.aviso.tipo ?? 'riesgo', texto: r.aviso.texto,
        lineas: r.aviso.lineas.map(l => ({ nombre: l.nombre, descripcion: l.descripcion })) },
    },
  }
}

/** Solo transforma respuestas de la pregunta vigente; no recupera estado ni reconstruye preguntas. */
export function solicitudDesdeRespuesta(
  sessionId: string, pregunta: PreguntaVista, r: RespuestaVista,
): Contrato['TurnoSolicitud'] {
  const invalidar = (): never => { throw new Error('Respuesta incompatible con la pregunta vigente.') }
  if (!respuestaValida(pregunta, r)) invalidar()
  if (new Set(r.codigos).size !== r.codigos.length) invalidar()
  if (r.omitida) {
    if (r.message !== null || r.valor !== null || r.careerId !== null) invalidar()
    return { session_id: sessionId, respuesta: { pregunta_id: pregunta.id, codigos: [] } }
  }
  if (r.message !== null) {
    if (pregunta.tipo !== 'texto_corto' || !pregunta.permiteTexto || r.codigos.length || r.valor !== null || r.careerId !== null) {
      throw new Error('Texto adicional pendiente de acuerdo contractual; no se envía junto a una respuesta cerrada.')
    }
    return { session_id: sessionId, message: r.message }
  }
  const respuesta: Contrato['Respuesta'] = { pregunta_id: pregunta.id, codigos: [...r.codigos] }
  if (pregunta.tipo === 'notas_cursos') {
    if (r.codigos.length || r.careerId !== null || r.valor === null) invalidar()
    const valor: NonNullable<Contrato['Respuesta']['valor']> = {}
    for (const [codigo, nota] of Object.entries(r.valor ?? {})) {
      if (!/^[a-z0-9_]{1,40}$/.test(codigo) || !pregunta.opciones.some(o => o.codigo === codigo)
        || nota === undefined || !NOTAS.includes(nota)) invalidar()
      if (nota !== undefined) valor[codigo] = nota
    }
    respuesta.valor = valor
  } else if (r.valor !== null) invalidar()
  if (pregunta.tipo === 'feedback') {
    if (r.codigos.length < pregunta.minSelecciones || r.codigos.length > pregunta.maxSelecciones) invalidar()
    const requiere = pregunta.opciones.find(o => o.codigo === r.codigos[0])?.requiereCarrera ?? false
    if (requiere !== (r.careerId !== null)) invalidar()
    if (r.careerId !== null) respuesta.career_id = r.careerId
  } else if (r.careerId !== null) invalidar()
  return { session_id: sessionId, respuesta }
}
