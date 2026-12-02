import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@heroui/react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { NovedadS6 } from '../model/estado'
import type { CarreraFeedbackVista } from '../model/vista'
import type { QuestionProps } from './ChoiceQuestions'
import { QuestionFrame } from './QuestionFrame'
import { respuesta } from './validacion'

/**
 * `feedback` (S6): elegir carrera y motivo de rechazo y enviarlo; los motivos sin carrera (p. ej. «Listo, sigamos»)
 * se presentan aparte como acción directa para continuar y envían `career_id` nulo (mismo payload que antes).
 * `novedad` trae el `agent_message` real y las carreras incorporadas tras el último feedback aceptado.
 */
export function FeedbackCards({ pregunta, onAnswer, disabled, carreras, novedad = null }: QuestionProps & {
  carreras: CarreraFeedbackVista[]; novedad?: NovedadS6 | null
}) {
  const [careerId, setCareerId] = useState<string | null>(null)
  const [motivo, setMotivo] = useState<string | null>(null)
  // Evita un segundo envío antes de que el contenedor deshabilite la tarjeta.
  const enviado = useRef(false)
  // Tras un error que devuelve la misma pregunta (sin remontar), se puede volver a enviar.
  useEffect(() => { if (!disabled) enviado.current = false }, [disabled])
  const carreraName = useId()
  const motivoName = useId()
  const continuar = pregunta.opciones.filter(o => o.requiereCarrera === false)
  const motivos = pregunta.opciones.filter(o => o.requiereCarrera !== false)
  const opcion = motivos.find(o => o.codigo === motivo)
  const nuevas = new Set(novedad?.nuevas ?? [])
  const responder: typeof onAnswer = r => {
    if (enviado.current || disabled) return
    enviado.current = true
    onAnswer(r)
  }
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={responder} disabled={disabled} pista="Elige una carrera y un motivo."
      construir={() => {
        if (!opcion || opcion.requiereCarrera === undefined || !careerId) return null
        return respuesta(pregunta, { codigos: [opcion.codigo], careerId })
      }}
      pie={(enviarCon, habilitado) => continuar.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">¿Ya te convencen estas opciones? Puedes seguir sin elegir carrera.</p>
          <div className="flex flex-wrap gap-2">
            {continuar.map(o => (
              <Button key={o.codigo} variant="secondary" className="min-h-11 rounded-full px-6 font-semibold" isDisabled={!habilitado}
                onPress={() => enviarCon(respuesta(pregunta, { codigos: [o.codigo], careerId: null }))}>
                {o.etiqueta} <ArrowRight aria-hidden="true" />
              </Button>
            ))}
          </div>
        </div>
      )}
    >
      {novedad && (
        <div role="status" className="flex gap-3 rounded-lg border border-primary/40 bg-primary/10 p-4 text-foreground">
          <Sparkles aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <p className="font-semibold">NEXI actualizó tus opciones</p>
            <p className="mt-1 text-sm">{novedad.mensaje}</p>
          </div>
        </div>
      )}
      {opcion && opcion.requiereCarrera === undefined && <p role="status">No podemos enviar este motivo hasta confirmar sus requisitos.</p>}
      {carreras.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-semibold">Carrera</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {carreras.map(c => (
              <OptionCard key={c.careerId} type="radio" name={carreraName} value={c.careerId} label={c.nombre}
                badge={nuevas.has(c.careerId) ? 'Nueva' : undefined}
                checked={careerId === c.careerId} disabled={disabled}
                onChange={checked => { if (checked) setCareerId(c.careerId) }} />
            ))}
          </div>
        </fieldset>
      )}
      {motivos.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-semibold">¿Qué piensas?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {motivos.map(o => (
              <OptionCard key={o.codigo} type="radio" name={motivoName} value={o.codigo} label={o.etiqueta}
                checked={motivo === o.codigo} disabled={disabled} onChange={checked => { if (checked) setMotivo(o.codigo) }} />
            ))}
          </div>
        </fieldset>
      )}
    </QuestionFrame>
  )
}
