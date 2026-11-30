import { useId, useState } from 'react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { CarreraFeedbackVista } from '../model/vista'
import type { QuestionProps } from './ChoiceQuestions'
import { QuestionFrame } from './QuestionFrame'
import { respuesta } from './validacion'

/** `feedback`: elegir carrera y motivo; los motivos sin carrera (p. ej. «Listo, sigamos») envían `career_id` nulo. */
export function FeedbackCards({ pregunta, onAnswer, disabled, carreras }: QuestionProps & { carreras: CarreraFeedbackVista[] }) {
  const [careerId, setCareerId] = useState<string | null>(null)
  const [motivo, setMotivo] = useState<string | null>(null)
  const carreraName = useId()
  const motivoName = useId()
  const opcion = pregunta.opciones.find(o => o.codigo === motivo)
  const requiere = opcion?.requiereCarrera !== false
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista="Elige un motivo y, si corresponde, una carrera."
      construir={() => {
        if (!opcion || opcion.requiereCarrera === undefined) return null
        if (requiere && !careerId) return null
        return respuesta(pregunta, { codigos: [opcion.codigo], careerId: requiere ? careerId : null })
      }}>
      {opcion && opcion.requiereCarrera === undefined && <p role="status">No podemos enviar este motivo hasta confirmar sus requisitos.</p>}
      {carreras.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-semibold">Carrera</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {carreras.map(c => (
              <OptionCard key={c.careerId} type="radio" name={carreraName} value={c.careerId} label={c.nombre}
                checked={careerId === c.careerId} disabled={disabled || !requiere}
                onChange={checked => { if (checked) setCareerId(c.careerId) }} />
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-3 font-semibold">¿Qué piensas?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {pregunta.opciones.map(o => (
            <OptionCard key={o.codigo} type="radio" name={motivoName} value={o.codigo} label={o.etiqueta}
              description={o.requiereCarrera === false ? 'No necesita elegir carrera.' : undefined}
              checked={motivo === o.codigo} disabled={disabled} onChange={checked => { if (checked) setMotivo(o.codigo) }} />
          ))}
        </div>
      </fieldset>
    </QuestionFrame>
  )
}
