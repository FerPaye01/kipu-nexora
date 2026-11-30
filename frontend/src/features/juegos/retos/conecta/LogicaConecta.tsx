import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check, Flag, Play, RotateCcw, Undo2, X } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import type { RetoProps } from '../../tipos'
import {
  TABLEROS, caminoInicial, conectar, deshacer, disponibles, esVictoria, nodo, vecinoEnDireccion,
  type Direccion, type Nodo, type Rechazo, type Tablero,
} from './grafo'

const CELDA = 100
const centro = (n: Nodo) => ({ x: CELDA / 2 + n.col * CELDA, y: CELDA / 2 + n.fila * CELDA })
const TECLAS: Record<string, Direccion> = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' }

const nombre = (n: Nodo) => n.tipo === 'inicio' ? 'Inicio' : n.tipo === 'meta' ? 'Meta' : `Nodo fila ${n.fila + 1}, columna ${n.col + 1}`
const RECHAZOS: Record<Rechazo, string> = {
  no_adyacente: 'Esos nodos no están unidos por una línea. Prueba con uno resaltado.',
  bloqueado: 'Ese nodo está bloqueado; busca otro camino.',
  repetido: 'Ese nodo ya está en tu camino. Usa «Deshacer» para retroceder.',
  terminado: 'Ya llegaste a la meta.',
  desconocido: 'Ese nodo no existe.',
}
const NEXI_INICIO = 'Traza un camino del inicio a la meta. Hay más de una forma de lograrlo.'
const NEXI_VICTORIA = '¡Conectaste la meta! Hay otros caminos posibles: puedes reiniciar para explorarlos o seguir.'

/** Reto 04.6.2 · «Conecta la solución». Sin tiempo, puntaje ni penalización. */
export default function LogicaConecta({ onPaso, onFinish }: RetoProps) {
  const reduce = useReducedMotion()
  const [indice, setIndice] = useState(0)
  const tablero: Tablero = TABLEROS[indice]!
  const [camino, setCamino] = useState<string[]>(() => caminoInicial(tablero))
  const [foco, setFoco] = useState(() => caminoInicial(tablero)[0]!)
  const [enfocado, setEnfocado] = useState(false)
  const [nexi, setNexi] = useState(NEXI_INICIO)
  const [anuncio, setAnuncio] = useState('')
  const [rechazo, setRechazo] = useState<{ id: string; vez: number } | null>(null)
  const refs = useRef(new Map<string, SVGGElement>())
  // Al pasar de tablero, el botón pulsado desaparece: el foco va al inicio del nuevo tablero (04.6.5).
  const enfocarInicio = useRef(false)

  const ganado = esVictoria(tablero, camino)
  const posibles = new Set(disponibles(tablero, camino))
  const enCamino = new Set(camino)
  const ultimo = indice === TABLEROS.length - 1

  const seleccionar = (id: string) => {
    if (id === camino.at(-1)) return
    const r = conectar(tablero, camino, id)
    const destino = nodo(tablero, id)!
    if (!r.ok) {
      setRechazo(prev => ({ id, vez: (prev?.vez ?? 0) + 1 }))
      setNexi(RECHAZOS[r.motivo])
      setAnuncio(RECHAZOS[r.motivo])
      return
    }
    setCamino(r.camino)
    setRechazo(null)
    onPaso()
    if (esVictoria(tablero, r.camino)) { setNexi(NEXI_VICTORIA); setAnuncio(`Conectado: Meta. ${NEXI_VICTORIA}`) }
    else { setNexi('Bien. Sigue: los nodos resaltados son los que puedes unir ahora.'); setAnuncio(`Conectado: ${nombre(destino)}.`) }
  }
  const moverFoco = (id: string) => { setFoco(id); refs.current.get(id)?.focus() }
  const onKey = (event: KeyboardEvent, id: string) => {
    const dir = TECLAS[event.key]
    if (dir) { event.preventDefault(); const v = vecinoEnDireccion(tablero, id, dir); if (v) moverFoco(v); return }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); seleccionar(id) }
    if (event.key === 'Backspace') { event.preventDefault(); retroceder() }
  }
  const retroceder = () => {
    if (camino.length <= 1) return
    const nuevo = deshacer(camino)
    setCamino(nuevo); setRechazo(null); setNexi(NEXI_INICIO)
    setAnuncio(`Deshecho. Estás en ${nombre(nodo(tablero, nuevo.at(-1)!)!)}.`)
  }
  const reiniciar = () => {
    setCamino(caminoInicial(tablero)); setFoco(caminoInicial(tablero)[0]!); setRechazo(null); setNexi(NEXI_INICIO)
    setAnuncio('Tablero reiniciado.')
  }
  const siguiente = () => {
    const t = TABLEROS[indice + 1]!
    enfocarInicio.current = true
    setIndice(indice + 1); setCamino(caminoInicial(t)); setFoco(caminoInicial(t)[0]!); setRechazo(null); setNexi(NEXI_INICIO)
    setAnuncio(`Tablero ${indice + 2} de ${TABLEROS.length}: ${t.titulo}.`)
  }

  useEffect(() => {
    if (!enfocarInicio.current) return
    enfocarInicio.current = false
    refs.current.get(caminoInicial(TABLEROS[indice]!)[0]!)?.focus()
  }, [indice])

  const estadoNodo = (n: Nodo) => [
    nombre(n),
    n.tipo === 'bloqueado' ? 'bloqueado' : enCamino.has(n.id) ? (n.id === camino.at(-1) ? 'posición actual' : 'en tu camino') : posibles.has(n.id) ? 'disponible' : '',
  ].filter(Boolean).join(', ')

  const tramos = camino.slice(1).map((id, i) => [camino[i]!, id] as const)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">Tablero {indice + 1} de {TABLEROS.length} · {tablero.titulo}</p>
        <p className="text-sm text-muted">Sin tiempo ni puntaje.</p>
      </div>
      <div className="flex items-start gap-3">
        <NexiAvatar state={ganado ? 'celebración' : 'análisis'} caption={false} />
        <p className="rounded-xl rounded-tl-sm bg-secondary p-3 text-sm text-secondary-foreground"><span className="block font-semibold">NEXI</span>{nexi}</p>
      </div>
      <p aria-live="polite" className="sr-only">{anuncio}</p>

      <svg viewBox={`0 0 ${tablero.cols * CELDA} ${tablero.filas * CELDA}`} role="group" aria-label={`Tablero ${tablero.titulo}. Usa las flechas para moverte y Enter para conectar.`}
        className="mx-auto block w-full max-w-xl touch-manipulation select-none" onFocus={() => setEnfocado(true)} onBlur={() => setEnfocado(false)}>
        {tablero.aristas.map(([a, b]) => {
          const na = nodo(tablero, a)!, nb = nodo(tablero, b)!
          const pa = centro(na), pb = centro(nb)
          const haciaBloqueo = na.tipo === 'bloqueado' || nb.tipo === 'bloqueado'
          return <line key={`${a}|${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} strokeLinecap="round"
            style={{ stroke: 'var(--nx-border-strong)', strokeWidth: 4, opacity: haciaBloqueo ? 0.25 : 0.55 }} strokeDasharray={haciaBloqueo ? '6 8' : undefined} />
        })}
        {tramos.map(([a, b]) => {
          const pa = centro(nodo(tablero, a)!), pb = centro(nodo(tablero, b)!)
          return <motion.line key={`camino-${a}-${b}`} data-testid="tramo" x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 0.3 }}
            style={{ stroke: 'var(--nx-primary)', strokeWidth: ganado ? 10 : 8, filter: 'drop-shadow(0 0 6px var(--nx-primary))' }} />
        })}
        {tablero.nodos.map(n => {
          const { x, y } = centro(n)
          const enRuta = enCamino.has(n.id)
          const temblar = !reduce && rechazo?.id === n.id
          const fill = n.tipo === 'bloqueado' ? 'var(--nx-border)' : enRuta ? 'var(--nx-primary)'
            : n.tipo === 'inicio' ? 'var(--nx-secondary)' : n.tipo === 'meta' ? 'var(--nx-brand-accent)' : 'var(--nx-surface)'
          const iconColor = enRuta ? 'var(--nx-primary-foreground)' : n.tipo === 'bloqueado' ? 'var(--nx-muted)' : 'var(--nx-foreground)'
          const Icono = n.tipo === 'inicio' ? Play : n.tipo === 'meta' ? (enRuta ? Check : Flag) : n.tipo === 'bloqueado' ? X : enRuta ? Check : null
          return (
            <motion.g key={n.id} data-nodo={n.id} role="button" tabIndex={foco === n.id ? 0 : -1} aria-label={estadoNodo(n)}
              aria-disabled={n.tipo === 'bloqueado' || undefined}
              ref={el => { if (el) refs.current.set(n.id, el); else refs.current.delete(n.id) }}
              onClick={() => { setFoco(n.id); seleccionar(n.id) }} onKeyDown={e => onKey(e, n.id)} onFocus={() => setFoco(n.id)}
              animate={temblar ? { x: [0, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.3 }}
              className="cursor-pointer outline-none">
              <circle cx={x} cy={y} r={34} fill="transparent" />
              {posibles.has(n.id) && <circle cx={x} cy={y} r={32} fill="none" style={{ stroke: 'var(--nx-primary)', strokeWidth: 3 }} strokeDasharray="5 5" />}
              {rechazo?.id === n.id && <circle cx={x} cy={y} r={32} fill="none" style={{ stroke: 'var(--nx-danger)', strokeWidth: 3 }} />}
              <circle cx={x} cy={y} r={24} style={{ fill, stroke: n.tipo === 'normal' && !enRuta ? 'var(--nx-border-strong)' : 'transparent', strokeWidth: 3 }}
                strokeDasharray={n.tipo === 'bloqueado' ? '4 4' : undefined} />
              {Icono && <g transform={`translate(${x - 12} ${y - 12})`}><Icono width={24} height={24} style={{ color: iconColor }} aria-hidden="true" /></g>}
              {enfocado && foco === n.id && <circle cx={x} cy={y} r={40} fill="none" style={{ stroke: 'var(--nx-foreground)', strokeWidth: 3 }} />}
            </motion.g>
          )
        })}
      </svg>

      <ul aria-label="Leyenda" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-1"><Play aria-hidden="true" className="size-4" /> Inicio</li>
        <li className="flex items-center gap-1"><Flag aria-hidden="true" className="size-4" /> Meta</li>
        <li className="flex items-center gap-1"><span aria-hidden="true" className="inline-block size-4 rounded-full border-2 border-dashed border-primary" /> Puedes conectar</li>
        <li className="flex items-center gap-1"><Check aria-hidden="true" className="size-4" /> En tu camino</li>
        <li className="flex items-center gap-1"><X aria-hidden="true" className="size-4" /> Bloqueado</li>
      </ul>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-full" onPress={retroceder} isDisabled={camino.length <= 1}><Undo2 aria-hidden="true" /> Deshacer</Button>
          <Button variant="outline" className="rounded-full" onPress={reiniciar} isDisabled={camino.length <= 1}><RotateCcw aria-hidden="true" /> Reiniciar</Button>
        </div>
        {ganado && (
          <div className="flex flex-wrap gap-2">
            {!ultimo && <Button variant="outline" className="rounded-full" onPress={onFinish}>Terminar aquí</Button>}
            {ultimo
              ? <Button size="lg" className="rounded-full px-8 font-semibold" onPress={onFinish}>Terminar reto <ArrowRight aria-hidden="true" /></Button>
              : <Button size="lg" className="rounded-full px-8 font-semibold" onPress={siguiente}>Siguiente tablero <ArrowRight aria-hidden="true" /></Button>}
          </div>
        )}
      </div>
    </div>
  )
}
