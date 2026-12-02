import type { PreguntaVista, RespuestaVista } from '@/features/orientation/model/vista'
import type { DeclaracionVista, PerfilVista } from './perfil'
import { CURSOS } from './perfil'

/** Preguntas de opción cerrada del banco cuya elección se muestra literal en el mapa (vocational-profile.md §3). */
export const PREGUNTAS_DECLARABLES: Record<string, DeclaracionVista['categoria']> = {
  S3_ambicion: 'prioridad',
  S4_gusto_vs_facilidad: 'prioridad',
  S4_gusto_vs_viabilidad: 'prioridad',
  S4_facilidad_vs_viabilidad: 'prioridad',
  S3_preocupacion: 'preocupacion',
  // Etapa de retos: actividades que el estudiante declaró disfrutar (reflexión cerrada), aceptadas por el backend.
  S3_reto: 'experiencia',
}

/** Convierte una respuesta ACEPTADA en declaración: solo códigos de opciones cerradas, nunca texto libre. */
export function declaracionDe(pregunta: PreguntaVista, r: RespuestaVista): DeclaracionVista | null {
  const categoria = PREGUNTAS_DECLARABLES[pregunta.id]
  if (!categoria || r.omitida || r.preguntaId !== pregunta.id) return null
  const etiquetas = r.codigos.map(c => pregunta.opciones.find(o => o.codigo === c)?.etiqueta).filter((e): e is string => !!e)
  return etiquetas.length ? { preguntaId: pregunta.id, pregunta: pregunta.texto, categoria, etiquetas } : null
}

/** Añade o reemplaza (misma pregunta) una declaración. */
export function registrarDeclaracion(lista: DeclaracionVista[], d: DeclaracionVista | null): DeclaracionVista[] {
  return d ? [...lista.filter(x => x.preguntaId !== d.preguntaId), d] : lista
}

/** `texto`: lo que eligió o declaró el estudiante; `contexto`: la pregunta original (solo en elecciones de la sesión). */
export type ItemMapa = { clave: string; texto: string; origen: 'perfil' | 'sesion' | 'experiencia'; contexto?: string }
export type MapaAutoconocimiento = Record<'fortalezas' | 'intereses' | 'prioridades' | 'preocupaciones', ItemMapa[]>

/** Cuatro cuadrantes con información declarada y trazable; sin inferencias ni ponderaciones. */
export function construirMapa(perfil: PerfilVista | null, declaraciones: DeclaracionVista[]): MapaAutoconocimiento {
  const deSesion = (categoria: DeclaracionVista['categoria'], origen: 'sesion' | 'experiencia' = 'sesion') =>
    declaraciones.filter(d => d.categoria === categoria)
      .flatMap(d => d.etiquetas.map(texto => ({ clave: `${d.preguntaId}:${texto}`, texto, origen, contexto: d.pregunta })))
  const dePerfil = (lista: readonly string[], campo: string) => lista.map((texto, i) => ({ clave: `${campo}:${i}:${texto}`, texto, origen: 'perfil' as const }))
  return {
    fortalezas: dePerfil(perfil?.fortalezas ?? [], 'fortalezas'),
    intereses: [...dePerfil(perfil?.intereses ?? [], 'intereses'), ...deSesion('experiencia', 'experiencia')],
    prioridades: deSesion('prioridad'),
    preocupaciones: deSesion('preocupacion'),
  }
}

export type EstadoPerfil = 'ausente' | 'parcial' | 'completo'

export function estadoPerfil(perfil: PerfilVista | null, declaraciones: DeclaracionVista[]): EstadoPerfil {
  const mapa = construirMapa(perfil, declaraciones)
  const vacios = Object.values(mapa).filter(items => items.length === 0).length
  if (!perfil && declaraciones.length === 0) return 'ausente'
  const notas = perfil ? CURSOS.filter(c => perfil.notas[c.codigo]).length : 0
  return vacios === 0 && notas === CURSOS.length && perfil?.presupuestoMensual != null ? 'completo' : 'parcial'
}

const enumerar = (items: readonly string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`

/** Resumen por plantilla: repite lo declarado, no lo interpreta. */
export function resumenDeclarativo(perfil: PerfilVista | null, declaraciones: DeclaracionVista[]): string[] {
  const frases: string[] = []
  if (perfil?.intereses.length) frases.push(`Te interesa: ${enumerar(perfil.intereses)}.`)
  if (perfil?.fortalezas.length) frases.push(`Dices que se te da bien: ${enumerar(perfil.fortalezas)}.`)
  const prioridades = declaraciones.filter(d => d.categoria === 'prioridad').flatMap(d => d.etiquetas)
  if (prioridades.length) frases.push(`En la orientación elegiste: ${enumerar(prioridades)}.`)
  if (perfil) {
    const compartidas = CURSOS.filter(c => perfil.notas[c.codigo]).length
    frases.push(`Compartiste tus notas de ${compartidas} de ${CURSOS.length} cursos.`)
    if (perfil.presupuestoMensual != null) frases.push(`Presupuesto mensual de referencia: S/ ${perfil.presupuestoMensual.toLocaleString('es-PE')}.`)
  }
  return frases
}
