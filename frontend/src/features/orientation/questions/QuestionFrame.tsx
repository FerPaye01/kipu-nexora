import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { ArrowRight } from 'lucide-react'
import type { PreguntaVista, RespuestaVista } from '../model/vista'
import { mensajeValido, omitir } from './validacion'
import { ShortTextField } from './ShortTextField'

type Props = {
  pregunta: PreguntaVista
  children: ReactNode
  /** Construye la respuesta; null mientras no sea válida. */
  construir: () => RespuestaVista | null
  onAnswer: (respuesta: RespuestaVista) => void
  disabled?: boolean
  pista?: string
  enviarLabel?: string
  /** Acciones bajo el envío que mandan su propia respuesta con el mismo comentario opcional (p. ej. «Listo, sigamos» en S6). */
  pie?: (enviar: (base: RespuestaVista) => void, habilitado: boolean) => ReactNode
}

/** Encabezado enfocable, ayuda, texto opcional (`permite_texto`), «Saltar» (`permite_saltar`) y «Enviar». */
export function QuestionFrame({ pregunta, children, construir, onAnswer, disabled = false, pista, enviarLabel = 'Enviar', pie }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const ayudaId = useId()
  const pistaId = useId()
  const [extra, setExtra] = useState('')
  useEffect(() => { heading.current?.focus() }, [pregunta.id])

  const base = construir()
  const extraValido = extra === '' || mensajeValido(extra)
  const listo = base !== null && extraValido && !disabled
  const enviarCon = (r: RespuestaVista) => {
    if (!extraValido) return
    onAnswer(extra && pregunta.permiteTexto ? { ...r, message: extra } : r)
  }
  const enviar = () => { if (base) enviarCon(base) }

  return (
    <section aria-labelledby={`${pregunta.id}-titulo`} aria-describedby={pregunta.ayuda ? ayudaId : undefined} className="space-y-5">
      <div>
        <h2 id={`${pregunta.id}-titulo`} ref={heading} tabIndex={-1} className="text-xl font-bold leading-snug outline-none sm:text-2xl">{pregunta.texto}</h2>
        {pregunta.ayuda && <p id={ayudaId} className="mt-2 text-sm text-muted">{pregunta.ayuda}</p>}
      </div>
      {children}
      {pregunta.permiteTexto && pregunta.tipo !== 'texto_corto' && (
        <ShortTextField label="¿Quieres agregar algo? (opcional)" value={extra} onChange={setExtra} />
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {pregunta.permiteSaltar
          ? <Button variant="outline" className="rounded-full" isDisabled={disabled} onPress={() => onAnswer(omitir(pregunta))}>Saltar</Button>
          : <span />}
        <div className="flex flex-col gap-1 sm:items-end">
          <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!listo} onPress={enviar}
            aria-describedby={!listo && pista ? pistaId : undefined}>
            {enviarLabel} <ArrowRight aria-hidden="true" />
          </Button>
          {!listo && pista && <p id={pistaId} className="text-xs text-muted">{pista}</p>}
        </div>
      </div>
      {pie?.(enviarCon, extraValido && !disabled)}
    </section>
  )
}
