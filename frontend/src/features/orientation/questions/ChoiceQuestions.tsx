import { useId, useState } from 'react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { Nota, PreguntaVista, RespuestaVista } from '../model/vista'
import { NOTAS } from '../model/vista'
import { QuestionFrame } from './QuestionFrame'
import { mensajeValido, notasCompletas, respuesta, seleccionValida } from './validacion'
import { ShortTextField } from './ShortTextField'

export type QuestionProps = { pregunta: PreguntaVista; onAnswer: (respuesta: RespuestaVista) => void; disabled?: boolean }

/** `opcion_unica` y `rango_presupuesto`: una opción. */
export function SingleChoice({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [codigo, setCodigo] = useState<string | null>(null)
  const name = useId()
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista="Elige una opción."
      construir={() => codigo ? respuesta(pregunta, { codigos: [codigo] }) : null}>
      <fieldset>
        <legend className="sr-only">{pregunta.texto}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {pregunta.opciones.map(o => (
            <OptionCard key={o.codigo} type="radio" name={name} value={o.codigo} label={o.etiqueta} description={o.descripcion ?? undefined}
              checked={codigo === o.codigo} disabled={disabled} onChange={checked => { if (checked) setCodigo(o.codigo) }} />
          ))}
        </div>
      </fieldset>
    </QuestionFrame>
  )
}

/** `opcion_multiple`: entre `minSelecciones` y `maxSelecciones`; al llegar al máximo se bloquean las demás. */
export function MultiChoice({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [codigos, setCodigos] = useState<string[]>([])
  const contadorId = useId()
  const lleno = codigos.length >= pregunta.maxSelecciones
  const toggle = (codigo: string, checked: boolean) =>
    setCodigos(prev => checked ? [...prev, codigo] : prev.filter(c => c !== codigo))
  const rango = pregunta.minSelecciones === pregunta.maxSelecciones
    ? `Elige ${pregunta.maxSelecciones}.` : `Elige entre ${pregunta.minSelecciones} y ${pregunta.maxSelecciones}.`
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista={rango}
      construir={() => seleccionValida(pregunta, codigos) ? respuesta(pregunta, { codigos: pregunta.opciones.map(o => o.codigo).filter(c => codigos.includes(c)) }) : null}>
      <fieldset aria-describedby={contadorId}>
        <legend className="sr-only">{pregunta.texto}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {pregunta.opciones.map(o => (
            <OptionCard key={o.codigo} value={o.codigo} label={o.etiqueta} description={o.descripcion ?? undefined}
              checked={codigos.includes(o.codigo)} disabled={disabled || (lleno && !codigos.includes(o.codigo))}
              onChange={checked => toggle(o.codigo, checked)} />
          ))}
        </div>
        <p id={contadorId} aria-live="polite" className="mt-3 text-sm text-muted">{codigos.length} de {pregunta.maxSelecciones} elegidas</p>
      </fieldset>
    </QuestionFrame>
  )
}

/** `escala_5`: cinco opciones etiquetadas en fila (columna en móvil). */
export function Scale5({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [codigo, setCodigo] = useState<string | null>(null)
  const name = useId()
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista="Elige un punto de la escala."
      construir={() => codigo ? respuesta(pregunta, { codigos: [codigo] }) : null}>
      <fieldset>
        <legend className="sr-only">{pregunta.texto}</legend>
        <div className="grid gap-2 sm:grid-cols-5">
          {pregunta.opciones.map(o => (
            <label key={o.codigo} className={'option-card flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border p-3 sm:flex-col sm:justify-center sm:text-center ' +
              (codigo === o.codigo ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border-strong bg-surface')}>
              <input type="radio" name={name} value={o.codigo} checked={codigo === o.codigo} disabled={disabled}
                onChange={() => setCodigo(o.codigo)} className="size-5 shrink-0 accent-primary" />
              <span><span className="block text-lg font-bold" aria-hidden="true">{o.codigo}</span><span className="text-sm">{o.etiqueta}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
    </QuestionFrame>
  )
}

const notaLabel: Record<Nota, string> = { AD: 'AD', A: 'A', B: 'B', C: 'C', no_se: 'No sé' }

/** `notas_cursos`: cada curso con AD, A, B, C o «No sé»; se envía cuando los 7 tienen valor. */
export function GradesTable({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [valor, setValor] = useState<Partial<Record<string, Nota>>>({})
  const base = useId()
  const faltan = pregunta.opciones.filter(c => valor[c.codigo] === undefined).length
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista={`Falta${faltan === 1 ? '' : 'n'} ${faltan} curso${faltan === 1 ? '' : 's'}.`}
      construir={() => notasCompletas(pregunta, valor) ? respuesta(pregunta, { valor }) : null}>
      <div className="space-y-3">
        {pregunta.opciones.map(curso => (
          <fieldset key={curso.codigo} className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <legend className="float-left font-semibold sm:w-56">{curso.etiqueta}</legend>
            <div className="flex flex-wrap gap-2">
              {NOTAS.map(nota => (
                <label key={nota} className={'flex min-h-11 min-w-11 cursor-pointer focus-within:ring-2 focus-within:ring-primary items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold ' +
                  (valor[curso.codigo] === nota ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border-strong')}>
                  <input type="radio" name={`${base}-${curso.codigo}`} value={nota} checked={valor[curso.codigo] === nota} disabled={disabled}
                    onChange={() => setValor(v => ({ ...v, [curso.codigo]: nota }))} className="sr-only" />
                  {notaLabel[nota]}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </QuestionFrame>
  )
}

/** `dilema`: dos tarjetas equivalentes (a / b) y «Me da igual» si llega `igual`. Sin preselección. */
export function Dilemma({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [codigo, setCodigo] = useState<string | null>(null)
  const name = useId()
  const cards = pregunta.opciones.filter(o => o.codigo !== 'igual')
  const igual = pregunta.opciones.find(o => o.codigo === 'igual')
  const option = (o: (typeof pregunta.opciones)[number], big: boolean) => (
    <label key={o.codigo} className={'option-card flex cursor-pointer items-center gap-3 rounded-xl border-2 p-5 ' + (big ? 'min-h-32 text-lg font-semibold ' : 'min-h-12 justify-center ') +
      (codigo === o.codigo ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border-strong bg-surface')}>
      <input type="radio" name={name} value={o.codigo} checked={codigo === o.codigo} disabled={disabled}
        onChange={() => setCodigo(o.codigo)} className="size-5 shrink-0 accent-primary" />
      {o.etiqueta}
    </label>
  )
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista="Elige una de las dos o «Me da igual»."
      construir={() => codigo ? respuesta(pregunta, { codigos: [codigo] }) : null}>
      <fieldset>
        <legend className="sr-only">{pregunta.texto}</legend>
        <div className="grid gap-3 sm:grid-cols-2">{cards.map(o => option(o, true))}</div>
        {igual && <div className="mt-3">{option(igual, false)}</div>}
      </fieldset>
    </QuestionFrame>
  )
}

/** `texto_corto`: caja opcional; se envía como `message`. */
export function ShortText({ pregunta, onAnswer, disabled }: QuestionProps) {
  const [texto, setTexto] = useState('')
  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled} pista="Escribe algo o usa «Saltar»."
      construir={() => mensajeValido(texto) ? respuesta(pregunta, { message: texto }) : null}>
      <ShortTextField label="Tu respuesta" value={texto} onChange={setTexto} />
    </QuestionFrame>
  )
}
