import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@heroui/react'
import { OptionCard } from '@/shared/ui/OptionCard'
import { GUSTOS_RETO, type GustoReto, type ReflexionReto, type RetoMeta } from '../tipos'

const DISFRUTE = ['Nada', 'Poco', 'Más o menos', 'Bastante', 'Mucho'] as const
const REPETIRIA = [['si', 'Sí'], ['tal_vez', 'Tal vez'], ['no', 'No']] as const

/** Reflexión posterior de opción cerrada (sin texto libre). Todas las preguntas son opcionales. */
export function Reflexion({ reto, onEnviar }: { reto: RetoMeta; onEnviar: (reflexion: ReflexionReto | null) => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const name = useId()
  const [disfrute, setDisfrute] = useState<ReflexionReto['disfrute']>(null)
  const [gustos, setGustos] = useState<GustoReto[]>([])
  const [repetiria, setRepetiria] = useState<ReflexionReto['repetiria']>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <section aria-labelledby="reflexion-titulo" className="space-y-6">
      <div>
        <h2 id="reflexion-titulo" ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">¿Cómo te fue con «{reto.titulo}»?</h2>
        <p className="mt-2 text-sm text-muted">Responde solo si quieres. No es una evaluación.</p>
      </div>
      <fieldset>
        <legend className="mb-3 font-semibold">¿Cuánto lo disfrutaste?</legend>
        <div className="grid gap-2 sm:grid-cols-5">
          {DISFRUTE.map((etiqueta, i) => (
            <OptionCard key={etiqueta} type="radio" name={`${name}-disfrute`} value={String(i + 1)} label={etiqueta}
              checked={disfrute === i + 1} onChange={c => { if (c) setDisfrute((i + 1) as 1 | 2 | 3 | 4 | 5) }} />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">¿Qué te gustó más?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {GUSTOS_RETO.map(g => (
            <OptionCard key={g.codigo} value={g.codigo} label={g.etiqueta} checked={gustos.includes(g.codigo)}
              onChange={c => setGustos(prev => c ? [...prev, g.codigo] : prev.filter(x => x !== g.codigo))} />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">¿Te gustaría hacer algo así más seguido?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {REPETIRIA.map(([codigo, etiqueta]) => (
            <OptionCard key={codigo} type="radio" name={`${name}-repetiria`} value={codigo} label={etiqueta}
              checked={repetiria === codigo} onChange={c => { if (c) setRepetiria(codigo) }} />
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="outline" className="rounded-full" onPress={() => onEnviar(null)}>Omitir</Button>
        <Button size="lg" className="rounded-full px-8 font-semibold"
          onPress={() => onEnviar({ disfrute, gustoMas: GUSTOS_RETO.map(g => g.codigo).filter(c => gustos.includes(c)), repetiria })}>
          Guardar reflexión
        </Button>
      </div>
    </section>
  )
}
