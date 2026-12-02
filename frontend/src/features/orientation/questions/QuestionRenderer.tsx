import { lazy, Suspense } from 'react'
import type { CarreraFeedbackVista, PreguntaVista, RespuestaVista } from '../model/vista'
import { Dilemma, GradesTable, MultiChoice, Scale5, ShortText, SingleChoice } from './ChoiceQuestions'
import { FeedbackCards } from './FeedbackCards'
import type { NovedadS6 } from '../model/estado'
import { esPreguntaRetos } from '@/features/juegos/s3Reto'

// El swipe (gestos y animaciones) se descarga solo cuando llega una pregunta de ese tipo.
const SwipeDeck = lazy(() => import('./SwipeDeck'))
// Etapa de retos (`S3_reto`): los retos se descargan solo cuando llega esa pregunta.
const RetosPregunta = lazy(() => import('./RetosPregunta'))

type Props = {
  pregunta: PreguntaVista
  onAnswer: (respuesta: RespuestaVista) => void
  disabled?: boolean
  carrerasFeedback?: CarreraFeedbackVista[]
  novedadS6?: NovedadS6 | null
}

/** Elige el renderizador según `tipo` (switch exhaustivo). Un tipo desconocido muestra un error controlado. */
export function QuestionRenderer({ pregunta, onAnswer, disabled, carrerasFeedback = [], novedadS6 = null }: Props) {
  // Quien lo usa debe pasar `key={pregunta.id}` para reiniciar el estado local al cambiar de pregunta.
  const props = { pregunta, onAnswer, disabled }
  if (esPreguntaRetos(pregunta)) return <Suspense fallback={<p role="status" className="text-muted">Cargando retos…</p>}><RetosPregunta {...props} /></Suspense>
  switch (pregunta.tipo) {
    case 'opcion_unica':
    case 'rango_presupuesto':
      return <SingleChoice {...props} />
    case 'opcion_multiple': return <MultiChoice {...props} />
    case 'escala_5': return <Scale5 {...props} />
    case 'notas_cursos': return <GradesTable {...props} />
    case 'dilema': return <Dilemma {...props} />
    case 'texto_corto': return <ShortText {...props} />
    case 'feedback': return <FeedbackCards {...props} carreras={carrerasFeedback} novedad={novedadS6} />
    case 'swipe':
      return <Suspense fallback={<p role="status" className="text-muted">Cargando tarjetas…</p>}><SwipeDeck {...props} /></Suspense>
    default: {
      const desconocido: never = pregunta.tipo
      return (
        <div role="alert" className="rounded-lg border border-danger p-4">
          <p className="font-semibold">Esta pregunta no se puede mostrar.</p>
          <p className="mt-1 text-sm text-muted">Tipo no reconocido: {String(desconocido)}</p>
        </div>
      )
    }
  }
}
