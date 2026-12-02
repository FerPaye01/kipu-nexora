import type { TurnoVista } from '../model/vista'
import { RECOMENDACION_DOCUMENTADA } from './recomendacion.fixture'
import { TURNOS_FIXTURE } from './preguntas.fixture'

/** Casos NEGATIVOS de estructura v0.2. No son respuestas completas ni contenido de seguridad oficial.
 * Aviso sin texto/recursos: prueba ausencia, a falta de un ejemplo aprobado por backend.
 * Feedback reutiliza el banco ya documentado; nunca habilitado con ready insuficiente. */
const base: TurnoVista = { __fixture: true, status: 'ready', etapa: 'S5', completitud: null,
  mensajeNexi: '', pregunta: null, carrerasFeedback: [] }
export const RESULTADOS_ESPECIALES: Record<string, TurnoVista> = {
  'ready-vacio': { ...base, recomendaciones: [] },
  'ready-insuficiente': { ...base, recomendaciones: [RECOMENDACION_DOCUMENTADA] },
  'ready-duplicado': { ...base, recomendaciones: [RECOMENDACION_DOCUMENTADA, RECOMENDACION_DOCUMENTADA, RECOMENDACION_DOCUMENTADA] },
  'ready-feedback': { ...base, recomendaciones: [RECOMENDACION_DOCUMENTADA], pregunta: TURNOS_FIXTURE.feedback.pregunta },
  'aviso-ausente': { ...base, aviso: { tipo: 'riesgo', texto: null, lineas: [] } },
  'aviso-feedback': { ...base, aviso: { tipo: 'riesgo', texto: null, lineas: [] }, pregunta: TURNOS_FIXTURE.feedback.pregunta },
}
