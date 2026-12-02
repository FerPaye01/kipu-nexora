import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import { AndeanPattern } from '@/features/landing/AndeanPattern'
import type { MensajeVista, RespuestaVista, TurnoVista } from '../model/vista'
import type { NovedadS6 } from '../model/estado'
import { QuestionRenderer } from '../questions/QuestionRenderer'
import { ConversationLog } from './ConversationLog'
import { StageProgress } from './StageProgress'
import { preguntaActiva, carrerasDelTurno } from '../model/resultados'
import { nexiPara } from './etapas'

type Props = {
  /** null mientras se crea la sesión. */
  turno: TurnoVista | null
  mensajes: MensajeVista[]
  onAnswer: (respuesta: RespuestaVista) => void
  disabled?: boolean
  /** Acciones del encabezado (p. ej. «Salir»); las define quien monta la vista. */
  acciones?: ReactNode
  /** Aviso superior (p. ej. «Datos de ejemplo» en desarrollo). */
  banner?: ReactNode
  /** Estado de la sesión (espera, error, fin) entre la conversación y la pregunta. */
  antesDePregunta?: ReactNode
  /** Oculta (sin desmontar) la pregunta vigente, p. ej. mientras se ve «Tu perfil»; conserva su selección. */
  ocultarPregunta?: boolean
  /** Cambia con cada turno aceptado: reinicia la selección aunque la pregunta repita su ID. */
  claveTurno?: number
  /** S6: explicación real de NEXI y carreras incorporadas tras el último feedback aceptado. */
  novedadS6?: NovedadS6 | null
}

/** Presentación inmersiva: NEXI, progreso, conversación y área interactiva. No conoce gateway ni contrato. */
export function OrientationShell({ turno, mensajes, onAnswer, disabled, acciones, banner, antesDePregunta, ocultarPregunta = false, claveTurno = 0, novedadS6 = null }: Props) {
  const etapa = turno?.etapa ?? 'S0'
  const pregunta = preguntaActiva(turno)
  const nexi = turno?.aviso ? 'acompañamiento' : nexiPara(etapa, pregunta?.id)
  return (
    <div className="hero-gradient relative min-h-svh overflow-hidden text-foreground">
      <div aria-hidden="true" className="absolute inset-0 bg-background/50" />
      <AndeanPattern className="opacity-[0.04]" />
      <a href="#contenido-orientacion" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-4">Saltar al contenido</a>
      {banner}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <a href="#inicio" className="flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight">
          <Sparkles aria-hidden="true" className="size-5 text-primary" /> NEXORA AI
        </a>
        <div className="flex items-center gap-2">{acciones}<ThemeSelector compact /></div>
      </header>

      <main id="contenido-orientacion" className="relative z-10 mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-8 lg:grid-cols-[1fr_2fr] lg:gap-10">
        <aside aria-label="NEXI y progreso" className="flex flex-col gap-5 lg:sticky lg:top-6 lg:self-start">
          <div className="flex items-center gap-4 lg:flex-col">
            <div className="lg:hidden"><NexiAvatar state={nexi} caption={false} /></div>
            <div className="hidden lg:block"><NexiAvatar state={nexi} size="lg" caption={false} /></div>
            <p className="font-semibold lg:text-center">NEXI <span className="block text-sm font-normal text-muted">Tu acompañante</span></p>
          </div>
          <div className="rounded-xl border border-border bg-surface/80 p-4 backdrop-blur">
            <StageProgress etapa={etapa} completitud={turno?.completitud ?? null} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <ConversationLog mensajes={mensajes} />
          {antesDePregunta}
          {turno && pregunta && (
            <div hidden={ocultarPregunta} className="rounded-xl border border-border bg-surface/90 p-5 shadow-soft backdrop-blur sm:p-8">
              <QuestionRenderer key={`${pregunta.id}:${claveTurno}`} pregunta={pregunta} onAnswer={onAnswer}
                disabled={disabled} carrerasFeedback={carrerasDelTurno(turno)} novedadS6={novedadS6} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
