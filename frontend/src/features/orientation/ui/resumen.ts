import type { PreguntaVista, RespuestaVista } from '../model/vista'

/** Texto de la burbuja «Tú»: etiquetas elegidas (no códigos). El texto libre solo se muestra en memoria. */
export function resumenRespuesta(pregunta: PreguntaVista, r: RespuestaVista): string {
  if (r.omitida) return 'Prefiero saltar esta pregunta.'
  const etiquetas = r.codigos.map(c => pregunta.opciones.find(o => o.codigo === c)?.etiqueta ?? c)
  const partes: string[] = []
  if (pregunta.tipo === 'swipe') partes.push(etiquetas.length ? `Me gusta: ${etiquetas.join(', ')}` : 'Ninguna me llamó la atención por ahora.')
  else if (etiquetas.length) partes.push(etiquetas.join(', '))
  if (r.valor) partes.push('Compartí mis notas por curso.')
  if (r.message) partes.push(r.message)
  return partes.join(' · ')
}
