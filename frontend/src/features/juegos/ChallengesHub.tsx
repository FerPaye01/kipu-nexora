import { createElement, lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, type ComponentType, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Clock, Info, Play, Shuffle } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import { LocalChallengesAdapter, type ChallengesAdapter } from './adaptador'
import { RETOS } from './catalogo'
import { devolucionNexi, ESTADO_RETOS, flujoRetos, retoJugable } from './flujo'
import { GUSTOS_RETO, type RetoId, type RetoMeta, type RetoProps } from './tipos'
import { ChallengeFrame } from './ui/ChallengeFrame'
import { Reflexion } from './ui/Reflexion'
import { RetoArte } from './ui/RetoArte'
import { RetoCard } from './ui/RetoCard'

type Props = { catalogo?: readonly RetoMeta[]; adapter?: ChallengesAdapter; intro?: ReactNode }
const ETIQUETAS_GUSTO: Record<string, string> = Object.fromEntries(GUSTOS_RETO.map(g => [g.codigo, g.etiqueta]))
const adapterLocal = new LocalChallengesAdapter()

function Panel({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -12 }} transition={{ duration: reduce ? 0 : 0.25 }}>
      {children}
    </motion.div>
  )
}

function Titulo({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <h2 ref={ref} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">{children}</h2>
}

/** NEXI Challenges (propuesta): selector, detalle, juego, reflexión y resumen. Todo en memoria, sin red ni puntajes. */
export function ChallengesHub({ catalogo = RETOS, adapter = adapterLocal, intro }: Props) {
  const [estado, dispatch] = useReducer(flujoRetos, ESTADO_RETOS)
  const componentes = useMemo(() => new Map<RetoId, ComponentType<RetoProps>>(
    catalogo.filter(retoJugable).map(r => [r.id, lazy(r.cargar!)])), [catalogo])
  const onPaso = useCallback(() => dispatch({ tipo: 'PASO' }), [])
  const onFinish = useCallback(() => dispatch({ tipo: 'FINALIZAR' }), [])
  const abandonar = useCallback(() => dispatch({ tipo: 'ABANDONAR' }), [])
  const empezar = useCallback((r: RetoMeta) => dispatch({ tipo: 'EMPEZAR', reto: r }), [])
  const { actual } = estado
  const reto = (id: RetoId) => catalogo.find(r => r.id === id)!

  const ultimo = estado.resultados.at(-1)
  useEffect(() => { if (ultimo) void adapter.registrar(ultimo) }, [adapter, ultimo])

  let contenido: ReactNode
  if (actual.fase === 'seleccion') {
    contenido = (
      <>
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <NexiAvatar state="descubrimiento" caption={false} />
          <div>
            <Titulo>Elige un minireto</Titulo>
            <p className="mt-2 text-muted">{intro ?? <>Es solo para explorar: <strong className="text-foreground">no cambia tus opciones</strong> ni mide tus capacidades.</>}</p>
          </div>
        </div>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catalogo.map(r => <li key={r.id}><RetoCard reto={r} onElegir={() => dispatch({ tipo: 'ELEGIR', reto: r })} /></li>)}
        </ul>
        {estado.resultados.length > 0 && <p className="mt-6 text-sm text-muted">Retos probados en esta sesión: {estado.resultados.length}.</p>}
      </>
    )
  } else if (actual.fase === 'inicio') {
    const r = reto(actual.retoId)
    const jugable = retoJugable(r)
    contenido = (
      <>
        <div className="grid gap-6 lg:grid-cols-2">
          <RetoArte reto={r} grande />
          <div className="space-y-4">
            <Titulo>{r.titulo}</Titulo>
            <p className="flex flex-wrap gap-3 text-sm text-muted">
              <span>{r.tipoTarea}</span><span className="inline-flex items-center gap-1"><Clock aria-hidden="true" className="size-4" /> aprox. {r.duracionMin} min</span>
            </p>
            <p className="leading-relaxed">{r.descripcion}</p>
            <div>
              <h3 className="font-semibold">Cómo se juega</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed">{r.instrucciones.map(i => <li key={i}>{i}</li>)}</ol>
            </div>
            <p className="flex gap-2 rounded-lg border border-border bg-background p-3 text-sm">
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" /> Sin tiempo límite ni puntaje. Puedes salir cuando quieras.
            </p>
            {!jugable && <p id="reto-pendiente" className="text-sm font-semibold">Este reto está en desarrollo ({r.subfase}). Todavía no se puede jugar.</p>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <Button variant="outline" className="rounded-full" onPress={() => dispatch({ tipo: 'VOLVER' })}><ArrowLeft aria-hidden="true" /> Volver a los retos</Button>
              <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!jugable} aria-describedby={jugable ? undefined : 'reto-pendiente'}
                onPress={() => empezar(r)}>
                <Play aria-hidden="true" /> Empezar
              </Button>
            </div>
          </div>
        </div>
      </>
    )
  } else if (actual.fase === 'jugando') {
    const r = reto(actual.retoId)
    // Componente diferido y memoizado por reto (useMemo): no se recrea en cada render.
    const juego = componentes.get(r.id)
    contenido = (
      <>
        <ChallengeFrame reto={r} onSalir={abandonar}>
          {juego && (
            <Suspense fallback={<p role="status" className="text-muted">Cargando reto…</p>}>
              {createElement(juego, { onPaso, onFinish })}
            </Suspense>
          )}
        </ChallengeFrame>
      </>
    )
  } else if (actual.fase === 'reflexion') {
    contenido = <><Reflexion reto={reto(actual.retoId)} onEnviar={reflexion => dispatch({ tipo: 'REFLEXIONAR', reflexion })} /></>
  } else {
    const { resultado } = actual
    contenido = (
      <>
        <div className="flex flex-col items-center gap-6 text-center">
          <NexiAvatar state={resultado.estado === 'completado' ? 'celebración' : 'acompañamiento'} size="lg" caption={false} />
          <Titulo>{resultado.estado === 'completado' ? `Terminaste «${reto(resultado.retoId).titulo}»` : 'Saliste del reto'}</Titulo>
          <p role="status" className="max-w-lg rounded-xl rounded-tl-sm bg-secondary p-4 text-left text-secondary-foreground">
            <span className="block font-semibold">NEXI</span>{devolucionNexi(resultado, ETIQUETAS_GUSTO)}
          </p>
          <Button size="lg" className="rounded-full px-8" onPress={() => dispatch({ tipo: 'VOLVER' })}><Shuffle aria-hidden="true" /> Ver otros retos</Button>
        </div>
      </>
    )
  }

  const clave = actual.fase === 'resumen' ? 'resumen' : actual.fase === 'seleccion' ? 'seleccion' : `${actual.fase}-${actual.retoId}`
  return <AnimatePresence mode="wait" initial={false}><Panel key={clave}>{contenido}</Panel></AnimatePresence>
}
