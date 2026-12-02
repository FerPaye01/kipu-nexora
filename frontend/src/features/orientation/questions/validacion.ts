import type { Nota, PreguntaVista, RespuestaVista } from '../model/vista'

/** Validación de experiencia (no de seguridad): el backend vuelve a validar. */
export function seleccionValida(pregunta: PreguntaVista, codigos: readonly string[]) {
  return codigos.length >= pregunta.minSelecciones && codigos.length <= pregunta.maxSelecciones
}

export const notasCompletas = (pregunta: PreguntaVista, valor: Partial<Record<string, Nota>>) =>
  pregunta.opciones.every(curso => valor[curso.codigo] !== undefined)

export const MAX_MENSAJE = 500
export const mensajeValido = (texto: string) => texto.trim().length >= 1 && texto.length <= MAX_MENSAJE

export function respuesta(pregunta: PreguntaVista, parcial: Partial<Omit<RespuestaVista, 'preguntaId'>> = {}): RespuestaVista {
  return { preguntaId: pregunta.id, codigos: [], valor: null, careerId: null, message: null, omitida: false, ...parcial }
}

export const omitir = (pregunta: PreguntaVista) => respuesta(pregunta, { omitida: true })

/** Comprobación previa al envío: corresponde a la pregunta vigente y usa solo códigos y límites de esa pregunta. */
export function respuestaValida(pregunta: PreguntaVista, r: RespuestaVista): boolean {
  if (r.preguntaId !== pregunta.id) return false
  if (r.omitida) return pregunta.permiteSaltar && r.codigos.length === 0
  const codigos = new Set(pregunta.opciones.map(o => o.codigo))
  if (!r.codigos.every(c => codigos.has(c))) return false
  if (r.message !== null && !mensajeValido(r.message)) return false
  switch (pregunta.tipo) {
    case 'texto_corto': return r.message !== null
    case 'notas_cursos': return r.valor !== null && notasCompletas(pregunta, r.valor)
    case 'feedback': return r.codigos.length === 1
    default: return seleccionValida(pregunta, r.codigos)
  }
}
