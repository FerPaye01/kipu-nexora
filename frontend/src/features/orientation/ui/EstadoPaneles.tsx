import { Button } from '@heroui/react'
import { RefreshCw, RotateCcw } from 'lucide-react'
import type { ErrorOrientacion } from '../gateway/OrientationGateway'

/** Indicador de espera de NEXI; tras `lento` avisa que sigue pensando. */
export function NexiPensando({ lento }: { lento: boolean }) {
  return (
    <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted">
      <span aria-hidden="true" className="inline-flex gap-1">
        <span className="size-2 rounded-full bg-primary/70" /><span className="size-2 rounded-full bg-primary/50" /><span className="size-2 rounded-full bg-primary/30" />
      </span>
      {lento ? 'NEXI sigue pensando…' : 'NEXI está pensando…'}
    </p>
  )
}

const textos: Record<Exclude<ErrorOrientacion['tipo'], 'validacion'>, string> = {
  pregunta_desfasada: 'Tu sesión se desincronizó: el servidor espera otra pregunta. Para continuar con seguridad, empieza de nuevo.',
  incierto: 'No sabemos si tu última respuesta llegó al servidor. Para no duplicarla, no la reenviaremos. Puedes empezar de nuevo.',
  red: 'No pudimos conectar. Revisa tu conexión e inténtalo otra vez.',
  sesion_no_encontrada: 'La sesión venció o se reinició el servidor.',
  demasiadas_solicitudes: 'Vamos muy rápido; espera un momento antes de reintentar.',
}

/** Errores que detienen el flujo (orientation.md §9). 409 no llega aquí y 422 se muestra junto a la pregunta. */
export function ErrorPanel({ error, onReintentar, onReiniciar }: { error: ErrorOrientacion; onReintentar: () => void; onReiniciar: () => void }) {
  // 409 con pregunta completa (recorrido simulado) se resuelve sin panel; 422 se muestra junto a la pregunta.
  if ((error.tipo === 'pregunta_desfasada' && error.pendiente) || error.tipo === 'validacion') return null
  const reiniciar = error.tipo === 'sesion_no_encontrada' || error.tipo === 'pregunta_desfasada' || error.tipo === 'incierto'
  return (
    <div role="alert" tabIndex={-1} className="rounded-xl border border-danger bg-surface p-5">
      <p className="font-semibold">{('mensaje' in error && error.mensaje) || textos[error.tipo]}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {reiniciar
          ? <Button className="rounded-full" onPress={onReiniciar}><RotateCcw aria-hidden="true" /> Empezar de nuevo</Button>
          : <Button className="rounded-full" onPress={onReintentar}><RefreshCw aria-hidden="true" /> Reintentar</Button>}
      </div>
    </div>
  )
}

export function AvisoValidacion({ mensaje }: { mensaje?: string }) {
  return <p role="alert" className="rounded-lg border border-warning bg-surface p-3 text-sm">{mensaje || 'Revisa tu respuesta e inténtalo otra vez.'}</p>
}
