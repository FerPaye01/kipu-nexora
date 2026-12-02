import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { LogOut } from 'lucide-react'
import type { Modo } from '@/features/onboarding/routes'
import type { OrientationGateway } from './gateway/OrientationGateway'
import { useOrientacion, TIEMPOS } from './model/useOrientacion'
import { OrientationShell } from './ui/OrientationShell'
import { AvisoValidacion, ErrorPanel, NexiPensando } from './ui/EstadoPaneles'

import { integridadResultados, preguntaActiva } from './model/resultados'
import { PestanasResultados, type Pestana } from './ui/PestanasResultados'
import { RiskNotice } from './ui/RiskNotice'
import { CodigoRetornoPanel, RetornoNoDisponible } from './ui/CodigoRetornoPanel'
import { FamiliaPanel } from './ui/FamiliaPanel'
import { CierreExperiencia, TransicionFamilia } from './ui/TransicionesFamilia'
import { esPreguntaFamiliar } from './model/familia'
const ResultadosPanel = lazy(() => import('./ui/ResultadosPanel').then(m => ({ default: m.ResultadosPanel })))
// Perfil vocacional (05.2): se descarga al abrir por primera vez la pestaña «Tu perfil».
const PerfilPanel = lazy(() => import('@/features/perfil/ui/PerfilPanel'))

type Props = {
  gateway: OrientationGateway
  modo: Modo
  onSalir: () => void
  banner?: ReactNode
  /** false en el recorrido público: el código de retorno no se ofrece porque retomar no está habilitado ahí. */
  codigosRetorno?: boolean
  tiempos?: typeof TIEMPOS
}

/** Contenedor de la orientación: conecta el controlador en memoria con la interfaz. */
export default function OrientationPage({ gateway, modo, onSalir, banner, tiempos, codigosRetorno = true }: Props) {
  const { estado, iniciar, responder, reintentar, reiniciar, limpiar } = useOrientacion(gateway, modo, tiempos)
  const special = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (estado.turno?.aviso || (estado.turno && !estado.turno.pregunta)) special.current?.querySelector<HTMLElement>('h2')?.focus()
  }, [estado.turno])
  useEffect(() => {
    if (estado.fase === 'error') special.current?.querySelector<HTMLElement>('[role="alert"]')?.focus()
  }, [estado.fase])
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [pestana, setPestana] = useState<Pestana>('opciones')
  const [perfilVisto, setPerfilVisto] = useState(false)
  useEffect(() => { iniciar() }, [iniciar])
  useEffect(() => {
    document.title = 'Orientación · NEXORA AI'
    return () => { document.title = 'NEXORA AI · Orientación vocacional' }
  }, [])

  const salir = () => { limpiar(); onSalir() }
  const enviando = estado.fase === 'iniciando' || estado.fase === 'enviando'
  // Pestañas solo con resultados válidos y sin aviso: el aviso de seguridad tiene prioridad.
  const conPestanas = !estado.turno?.aviso && estado.turno?.status === 'ready' && integridadResultados(estado.turno.recomendaciones) === 'validos'
  const cambiarPestana = (p: Pestana) => { setPestana(p); if (p === 'perfil') setPerfilVisto(true) }
  const resultados = estado.turno?.status === 'ready' && <>
    {enviando && <p className="text-sm text-muted">Resultados anteriores; estamos esperando la respuesta actual.</p>}
    <Suspense fallback={<p role="status">Cargando resultados…</p>}>
      <ResultadosPanel recomendaciones={estado.turno.recomendaciones} onReiniciar={reiniciar}
        disabled={enviando || estado.fase === 'error'} retosYaPresentados={estado.etapaRetos} />
    </Suspense>
  </>
  const acciones = confirmarSalida ? (
    <div role="group" aria-label="Confirmar salida" className="flex flex-wrap items-center gap-2 text-sm">
      <span>¿Salir? Perderás el avance de esta sesión.</span>
      <Button size="sm" variant="danger" className="rounded-full" onPress={salir}>Salir</Button>
      <Button size="sm" variant="outline" className="rounded-full" onPress={() => setConfirmarSalida(false)}>Seguir aquí</Button>
    </div>
  ) : (
    <Button variant="outline" className="rounded-full" onPress={() => setConfirmarSalida(true)}><LogOut aria-hidden="true" /> Salir</Button>
  )

  return (
    <OrientationShell turno={estado.turno} mensajes={estado.mensajes} onAnswer={responder}
      disabled={estado.fase !== 'pregunta' && estado.fase !== 'listo'} acciones={acciones} banner={banner}
      ocultarPregunta={conPestanas && pestana !== 'opciones'}
      claveTurno={estado.turnosRecibidos}
      novedadS6={estado.novedadS6}
      antesDePregunta={<div ref={special} className="space-y-5">
        {enviando && <NexiPensando lento={estado.lento} />}
        {estado.fase === 'error' && estado.error && <ErrorPanel error={estado.error} onReintentar={reintentar} onReiniciar={reiniciar} onSalir={salir} />}
        {(estado.fase === 'pregunta' || estado.fase === 'listo') && estado.error?.tipo === 'validacion' && <AvisoValidacion mensaje={estado.error.mensaje} />}
        {/* 04.4.6.1: visible arriba en cuanto el backend entrega un código (antes quedaba bajo las tarjetas). */}
        {estado.turno?.codigoRetorno && (codigosRetorno ? <CodigoRetornoPanel codigo={estado.turno.codigoRetorno} /> : <RetornoNoDisponible />)}
        {!estado.turno?.aviso && esPreguntaFamiliar(preguntaActiva(estado.turno)?.id) && <TransicionFamilia />}
        {conPestanas && estado.fase === 'listo' && !estado.turno?.pregunta && <CierreExperiencia onReiniciar={reiniciar} />}
        {estado.turno?.aviso ? <>
          <RiskNotice aviso={estado.turno.aviso} />
          {!preguntaActiva(estado.turno) && <div className="space-y-3 rounded-xl border border-border bg-surface p-5">
            <p role="status">No recibimos una pregunta para continuar esta pausa. Puedes salir de la experiencia.</p>
            <Button className="min-h-11" variant="outline" onPress={salir}>Salir de la experiencia</Button>
          </div>}
        </> : conPestanas ? (
          <PestanasResultados activa={pestana} onCambiar={cambiarPestana} paneles={{
            opciones: resultados,
            perfil: perfilVisto && <Suspense fallback={<p role="status">Cargando tu perfil…</p>}>
              <PerfilPanel perfil={estado.turno?.perfil ?? null} declaraciones={estado.declaraciones} recomendaciones={estado.turno?.recomendaciones} />
            </Suspense>,
            familia: <FamiliaPanel recomendaciones={estado.turno?.recomendaciones ?? []} notaFamilia={estado.turno?.notaFamilia} />,
          }} />
        ) : estado.turno?.status === 'ready' ? resultados : estado.turno && !estado.turno.pregunta && !enviando && estado.fase !== 'error' ? <div className="space-y-3 rounded-xl border border-border bg-surface p-5">
          <h2 tabIndex={-1} className="text-xl font-bold">No recibimos la siguiente pregunta</h2>
          <p role="status">Puedes empezar de nuevo para continuar.</p>
          <Button className="min-h-11" variant="outline" onPress={reiniciar}>Empezar de nuevo</Button>
        </div> : null}
      </div>} />
  )
}
