/**
 * FIXTURE · RECORRIDO SIMULADO: solo desarrollo (#/dev/orientacion) y pruebas.
 * Recorre en orden fijo las preguntas de ejemplo; NO es un motor vocacional: ignora el contenido
 * de las respuestas, no calcula rutas, puntajes ni recomendaciones.
 */
import type { Modo } from '@/features/onboarding/routes'
import { GatewayError, type ErrorOrientacion, type OrientationGateway, type ResultadoTurno } from '../gateway/OrientationGateway'
import type { RespuestaVista, TipoPregunta, TurnoVista } from '../model/vista'
import { TURNOS_FIXTURE } from './preguntas.fixture'

/** Orden del recorrido. `feedback` se excluye: requiere recomendaciones reales (04.5). */
export const GUION_FIXTURE: TipoPregunta[] = [
  'opcion_unica', 'texto_corto', 'escala_5', 'opcion_multiple', 'swipe', 'notas_cursos', 'rango_presupuesto', 'dilema',
]

export const FIN_SIMULADO: TurnoVista = {
  __fixture: true,
  status: 'ready',
  etapa: 'S5',
  completitud: null,
  mensajeNexi: 'Fin del recorrido simulado. No hay recomendaciones de ejemplo: llegarán con el backend real.',
  pregunta: null,
  carrerasFeedback: [],
}

export const SESION_SIMULADA = 'sesion-simulada'

type Opciones = { demoraMs?: number }

export class FixtureGateway implements OrientationGateway {
  private paso = 0
  private fallos: ErrorOrientacion[] = []
  private readonly demoraMs: number

  constructor({ demoraMs = 400 }: Opciones = {}) { this.demoraMs = demoraMs }

  /** Programa un error para la siguiente llamada (pruebas y vista de desarrollo). */
  programarFallo(error: ErrorOrientacion) { this.fallos.push(error) }

  iniciar(_modo: Modo, signal: AbortSignal) {
    return this.responderCon(signal, () => { this.paso = 0; return this.turnoActual() })
  }

  responder(sessionId: string, respuesta: RespuestaVista, signal: AbortSignal) {
    return this.responderCon(signal, () => {
      if (sessionId !== SESION_SIMULADA) throw new GatewayError({ tipo: 'sesion_no_encontrada' })
      const actual = this.turnoActual()
      if (actual.pregunta && respuesta.preguntaId !== actual.pregunta.id)
        throw new GatewayError({ tipo: 'pregunta_desfasada', pendiente: actual.pregunta })
      this.paso++
      return this.turnoActual()
    })
  }

  private turnoActual(): TurnoVista {
    const tipo = GUION_FIXTURE[this.paso]
    return tipo ? TURNOS_FIXTURE[tipo] : FIN_SIMULADO
  }

  private responderCon(signal: AbortSignal, siguiente: () => TurnoVista): Promise<ResultadoTurno> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const fallo = this.fallos.shift()
        if (fallo) { reject(new GatewayError(fallo)); return }
        try { resolve({ sessionId: SESION_SIMULADA, turno: siguiente() }) } catch (error) { reject(error) }
      }, this.demoraMs)
      signal.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Cancelado', 'AbortError')) }, { once: true })
    })
  }
}
