import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { LogOut, RotateCcw } from 'lucide-react'
import type { Modo } from '@/features/onboarding/routes'
import type { OrientationGateway } from './gateway/OrientationGateway'
import { useOrientacion, TIEMPOS } from './model/useOrientacion'
import { OrientationShell } from './ui/OrientationShell'
import { AvisoValidacion, ErrorPanel, NexiPensando } from './ui/EstadoPaneles'

type Props = {
  gateway: OrientationGateway
  modo: Modo
  onSalir: () => void
  banner?: ReactNode
  tiempos?: typeof TIEMPOS
}

/** Contenedor de la orientación: conecta el controlador en memoria con la interfaz. */
export default function OrientationPage({ gateway, modo, onSalir, banner, tiempos }: Props) {
  const { estado, iniciar, responder, reintentar, reiniciar, limpiar } = useOrientacion(gateway, modo, tiempos)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  useEffect(() => { iniciar() }, [iniciar])
  useEffect(() => {
    document.title = 'Orientación · NEXORA AI'
    return () => { document.title = 'NEXORA AI · Orientación vocacional' }
  }, [])

  const salir = () => { limpiar(); onSalir() }
  const enviando = estado.fase === 'iniciando' || estado.fase === 'enviando'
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
      disabled={estado.fase !== 'pregunta'} acciones={acciones} banner={banner}
      antesDePregunta={<>
        {enviando && <NexiPensando lento={estado.lento} />}
        {estado.fase === 'error' && estado.error && <ErrorPanel error={estado.error} onReintentar={reintentar} onReiniciar={reiniciar} />}
        {estado.fase === 'pregunta' && estado.error?.tipo === 'validacion' && <AvisoValidacion mensaje={estado.error.mensaje} />}
        {estado.fase === 'listo' && (
          <div role="status" className="rounded-xl border border-border bg-surface/90 p-5">
            {/* El mensaje del turno (en la conversación) explica el cierre; las recomendaciones se dibujan en 04.5. */}
            <p className="font-semibold">Fin de las preguntas.</p>
            <Button variant="outline" className="mt-4 rounded-full" onPress={reiniciar}><RotateCcw aria-hidden="true" /> Empezar de nuevo</Button>
          </div>
        )}
      </>} />
  )
}
