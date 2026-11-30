import { useCallback, useEffect, useReducer, useRef } from 'react'
import type { Modo } from '@/features/onboarding/routes'
import { GatewayError, type ErrorOrientacion, type OrientationGateway, type ResultadoTurno } from '../gateway/OrientationGateway'
import { respuestaValida } from '../questions/validacion'
import { resumenRespuesta } from '../ui/resumen'
import { ESTADO_INICIAL, ocupado, reducer, type Pendiente } from './estado'
import { preguntaActiva, carrerasDelTurno } from './resultados'
import type { RespuestaVista } from './vista'

/** Valores por defecto del frontend (orientation.md §9), configurables; no son acuerdos con el backend. */
export const TIEMPOS = { lentoMs: 10_000, limiteMs: 30_000 }

const aError = (error: unknown): ErrorOrientacion => error instanceof GatewayError ? error.detalle : { tipo: 'red' }

/**
 * Controlador de la sesión de orientación: un envío a la vez, cancelación, tiempos y descarte de respuestas obsoletas.
 * No decide preguntas ni recomendaciones: solo transporta lo que devuelve el gateway.
 */
export function useOrientacion(gateway: OrientationGateway, modo: Modo, tiempos = TIEMPOS) {
  const [estado, dispatch] = useReducer(reducer, ESTADO_INICIAL)
  const secuencia = useRef(0)
  const enVuelo = useRef(false) // bloqueo síncrono contra dobles clics antes de que React re-renderice
  const control = useRef<{ abort: AbortController; timers: number[] } | null>(null)

  const cancelar = useCallback(() => {
    if (!control.current) return
    control.current.timers.forEach(clearTimeout)
    control.current.abort.abort()
    control.current = null
  }, [])

  const ejecutar = useCallback((peticion: number, pendiente: Pendiente, sessionId: string | null) => {
    cancelar()
    enVuelo.current = true
    const abort = new AbortController()
    let agotado = false
    const timers = [
      window.setTimeout(() => dispatch({ tipo: 'LENTO', peticion }), tiempos.lentoMs),
      window.setTimeout(() => { agotado = true; abort.abort() }, tiempos.limiteMs),
    ]
    control.current = { abort, timers }
    const llamada: Promise<ResultadoTurno> = pendiente.tipo === 'iniciar'
      ? gateway.iniciar(modo, abort.signal)
      : gateway.responder(sessionId ?? '', pendiente.respuesta, abort.signal)
    llamada
      .then(resultado => dispatch({ tipo: 'EXITO', peticion, resultado }))
      .catch((error: unknown) => {
        // Una cancelación propia (reinicio o desmontaje) no es un error; el tiempo agotado sí.
        if (abort.signal.aborted && !agotado) return
        dispatch({ tipo: 'FALLO', peticion, error: aError(error) })
      })
      .finally(() => {
        timers.forEach(clearTimeout)
        if (control.current?.abort === abort) { control.current = null; enVuelo.current = false }
      })
  }, [cancelar, gateway, modo, tiempos.lentoMs, tiempos.limiteMs])

  const iniciar = useCallback(() => {
    const peticion = ++secuencia.current
    dispatch({ tipo: 'INICIAR', peticion })
    ejecutar(peticion, { tipo: 'iniciar' }, null)
  }, [ejecutar])

  const responder = useCallback((respuesta: RespuestaVista) => {
    const pregunta = preguntaActiva(estado.turno)
    if (enVuelo.current || ocupado(estado.fase) || !['pregunta', 'listo'].includes(estado.fase) || !pregunta) return
    if (pregunta.tipo === 'feedback' && !respuesta.omitida) {
      const opcion = pregunta.opciones.find(o => o.codigo === respuesta.codigos[0])
      if (opcion?.requiereCarrera === undefined) return
      if (opcion.requiereCarrera ? !carrerasDelTurno(estado.turno!).some(c => c.careerId === respuesta.careerId) : respuesta.careerId !== null) return
    }
    if (!respuestaValida(pregunta, respuesta)) { dispatch({ tipo: 'VALIDACION_LOCAL' }); return }
    const peticion = ++secuencia.current
    const mensaje = { id: `user-${peticion}`, emisor: 'user' as const, texto: resumenRespuesta(pregunta, respuesta) }
    dispatch({ tipo: 'RESPONDER', peticion, respuesta, mensaje })
    ejecutar(peticion, { tipo: 'responder', respuesta, mensajeId: mensaje.id }, estado.sessionId)
  }, [ejecutar, estado.fase, estado.turno, estado.sessionId])

  const reintentar = useCallback(() => {
    if (enVuelo.current || estado.fase !== 'error' || !estado.pendiente) return
    const peticion = ++secuencia.current
    dispatch({ tipo: 'REINTENTAR', peticion })
    ejecutar(peticion, estado.pendiente, estado.sessionId)
  }, [ejecutar, estado.fase, estado.pendiente, estado.sessionId])

  /** Empieza una sesión nueva con el mismo `modo` (p. ej. tras 404). La anterior se descarta. */
  const reiniciar = useCallback(() => {
    cancelar()
    enVuelo.current = false
    dispatch({ tipo: 'REINICIAR' })
    iniciar()
  }, [cancelar, iniciar])

  /** Limpieza total: cancela lo pendiente y borra la sesión de memoria. */
  const limpiar = useCallback(() => {
    cancelar()
    enVuelo.current = false
    secuencia.current++
    dispatch({ tipo: 'REINICIAR' })
  }, [cancelar])

  useEffect(() => () => cancelar(), [cancelar])

  return { estado, iniciar, responder, reintentar, reiniciar, limpiar }
}
