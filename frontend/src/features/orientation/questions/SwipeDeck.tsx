import { useState } from 'react'
import { Button } from '@heroui/react'
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react'
import { Heart, List, Layers, Undo2, X } from 'lucide-react'
import { OptionCard } from '@/shared/ui/OptionCard'
import type { QuestionProps } from './ChoiceQuestions'
import { QuestionFrame } from './QuestionFrame'
import { respuesta, seleccionValida } from './validacion'

const UMBRAL = 100

/** `swipe`: gesto, botones, teclado (← →) y modo lista equivalentes. Envía los códigos que gustaron (puede ser []). */
export default function SwipeDeck({ pregunta, onAnswer, disabled }: QuestionProps) {
  const reduce = useReducedMotion()
  const [indice, setIndice] = useState(0)
  const [gustan, setGustan] = useState<string[]>([])
  const [historial, setHistorial] = useState<{ codigo: string; gusta: boolean }[]>([])
  const [modoLista, setModoLista] = useState(false)
  const [anuncio, setAnuncio] = useState('')
  const total = pregunta.opciones.length
  const actual = pregunta.opciones[indice]
  const terminado = indice >= total

  const decidir = (gusta: boolean) => {
    if (!actual || disabled) return
    setHistorial(h => [...h, { codigo: actual.codigo, gusta }])
    if (gusta) setGustan(g => g.includes(actual.codigo) ? g : [...g, actual.codigo])
    setIndice(i => i + 1)
    setAnuncio(`${gusta ? 'Te gusta' : 'Pasas'}: ${actual.etiqueta}`)
  }
  const deshacer = () => {
    const ultimo = historial.at(-1)
    if (!ultimo) return
    setHistorial(h => h.slice(0, -1))
    setGustan(g => g.filter(c => c !== ultimo.codigo))
    setIndice(i => i - 1)
    setAnuncio(`Deshecho: ${pregunta.opciones.find(o => o.codigo === ultimo.codigo)?.etiqueta ?? ''}`)
  }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > UMBRAL) decidir(true)
    else if (info.offset.x < -UMBRAL) decidir(false)
  }
  const ordenados = () => pregunta.opciones.map(o => o.codigo).filter(c => gustan.includes(c))
  const listoParaEnviar = modoLista || terminado

  return (
    <QuestionFrame pregunta={pregunta} onAnswer={onAnswer} disabled={disabled}
      pista={listoParaEnviar ? undefined : 'Decide todas las tarjetas o usa el modo lista.'}
      construir={() => listoParaEnviar && seleccionValida(pregunta, ordenados()) ? respuesta(pregunta, { codigos: ordenados() }) : null}>
      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="rounded-full" onPress={() => setModoLista(m => !m)} aria-pressed={modoLista}>
          {modoLista ? <><Layers aria-hidden="true" /> Ver como tarjetas</> : <><List aria-hidden="true" /> Ver todas como lista</>}
        </Button>
      </div>
      <p aria-live="polite" className="sr-only">{anuncio}</p>

      {modoLista ? (
        <fieldset>
          <legend className="mb-3 font-semibold">Marca lo que te gustaría hacer</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {pregunta.opciones.map(o => (
              <OptionCard key={o.codigo} value={o.codigo} label={o.etiqueta} description={o.descripcion ?? undefined}
                checked={gustan.includes(o.codigo)} disabled={disabled}
                onChange={checked => setGustan(g => checked ? [...g, o.codigo] : g.filter(c => c !== o.codigo))} />
            ))}
          </div>
        </fieldset>
      ) : terminado ? (
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="font-semibold">Te gustaron {gustan.length} de {total}.</p>
          {gustan.length > 0 && <p className="mt-2 text-sm text-muted">{pregunta.opciones.filter(o => gustan.includes(o.codigo)).map(o => o.etiqueta).join(', ')}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-full" onPress={deshacer} isDisabled={disabled}><Undo2 aria-hidden="true" /> Deshacer la última</Button>
            <Button variant="outline" className="rounded-full" onPress={() => setModoLista(true)} isDisabled={disabled}>Revisar</Button>
          </div>
        </div>
      ) : actual && (
        <div className="flex flex-col items-center gap-4">
          <p className="text-sm text-muted">Tarjeta {indice + 1} de {total}</p>
          <div className="relative h-48 w-full max-w-sm">
            <AnimatePresence initial={false}>
              <motion.div key={actual.codigo} role="group" tabIndex={0} aria-roledescription="tarjeta"
                aria-label={`${actual.etiqueta}${actual.descripcion ? '. ' + actual.descripcion : ''}. Flecha derecha: me gusta; flecha izquierda: paso.`}
                drag={reduce || disabled ? false : 'x'} dragSnapToOrigin onDragEnd={onDragEnd}
                whileDrag={{ rotate: 0 }} style={{ touchAction: 'pan-y' }}
                initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.15 } }}
                onKeyDown={event => {
                  if (event.key === 'ArrowRight') { event.preventDefault(); decidir(true) }
                  if (event.key === 'ArrowLeft') { event.preventDefault(); decidir(false) }
                }}
                className="absolute inset-0 flex cursor-grab flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center shadow-soft active:cursor-grabbing">
                <span className="text-2xl font-bold">{actual.etiqueta}</span>
                {actual.descripcion && <span className="mt-2 text-muted">{actual.descripcion}</span>}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="flex w-full max-w-sm justify-between gap-3">
            <Button variant="outline" className="min-h-12 flex-1 rounded-full" onPress={() => decidir(false)} isDisabled={disabled}><X aria-hidden="true" /> Paso</Button>
            <Button className="min-h-12 flex-1 rounded-full" onPress={() => decidir(true)} isDisabled={disabled}><Heart aria-hidden="true" /> Me gusta</Button>
          </div>
          <Button variant="outline" size="sm" className="rounded-full" onPress={deshacer} isDisabled={disabled || historial.length === 0}>
            <Undo2 aria-hidden="true" /> Deshacer
          </Button>
        </div>
      )}
    </QuestionFrame>
  )
}
