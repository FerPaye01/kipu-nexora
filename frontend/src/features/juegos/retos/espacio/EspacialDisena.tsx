import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check, DoorOpen, MousePointerClick, RotateCcw, RotateCw, Trash2, X } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import type { RetoProps } from '../../tipos'
import {
  HABITACIONES, colocar, completa, dimensiones, mueble, retirar, validar,
  type Celda, type Distribucion, type Habitacion, type Rechazo,
} from './habitacion'
import { MuebleSvg } from './MuebleSvg'

const C = 60 // tamaño de celda en unidades SVG
const M = 12 // margen (muros)
type Seleccion = { muebleId: string; rotado: boolean; cursor: Celda }
type Arrastre = { muebleId: string; desfase: Celda | null }

const MOTIVOS: Record<Rechazo, string> = {
  fuera: 'No cabe: se sale de la habitación.',
  entrada: 'Deja libre la entrada.',
  superpone: 'Choca con otro mueble.',
  desconocido: 'Ese mueble no existe.',
}
const motivo = (r: { motivo: Rechazo; conflicto?: string }) => r.motivo === 'superpone' && r.conflicto ? `Choca con: ${r.conflicto}.` : MOTIVOS[r.motivo]
const NEXI_INICIO = 'Elige un mueble y ubícalo. No hay una única forma correcta: arma el espacio como te guste.'
const NEXI_LISTO = '¡Todo en su lugar! Hay otras distribuciones posibles; puedes cambiar lo que quieras o seguir.'
const TECLAS: Record<string, Celda> = { ArrowUp: { fila: -1, col: 0 }, ArrowDown: { fila: 1, col: 0 }, ArrowLeft: { fila: 0, col: -1 }, ArrowRight: { fila: 0, col: 1 } }

/** Reto 04.6.3 · «Diseña tu espacio». Sin tiempo, puntaje ni solución única. */
export default function EspacialDisena({ onPaso, onFinish }: RetoProps) {
  const reduce = useReducedMotion()
  const patron = useId()
  const instruccionesId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [indice, setIndice] = useState(0)
  const hab: Habitacion = HABITACIONES[indice]!
  const [dist, setDist] = useState<Distribucion>({})
  const [sel, setSel] = useState<Seleccion | null>(null)
  const [arrastre, setArrastre] = useState<Arrastre | null>(null)
  const [nexi, setNexi] = useState(NEXI_INICIO)
  const [anuncio, setAnuncio] = useState('')

  const lista = completa(hab, dist)
  const ultimo = indice === HABITACIONES.length - 1
  const previa = sel ? validar(hab, dist, { muebleId: sel.muebleId, fila: sel.cursor.fila, col: sel.cursor.col, rotado: sel.rotado }) : null
  const nombreSel = sel ? mueble(hab, sel.muebleId)!.nombre : ''

  const avisar = (texto: string) => setAnuncio(texto)
  const seleccionar = (muebleId: string) => {
    const actual = dist[muebleId]
    setSel({ muebleId, rotado: actual?.rotado ?? false, cursor: actual ? { fila: actual.fila, col: actual.col } : { fila: 0, col: 0 } })
    avisar(`${mueble(hab, muebleId)!.nombre} seleccionado. Usa las flechas para moverlo, R para girarlo y Enter para colocarlo.`)
    svgRef.current?.focus()
  }
  const confirmar = (cursor = sel?.cursor, sSel = sel) => {
    if (!sSel || !cursor) return
    const r = colocar(hab, dist, { muebleId: sSel.muebleId, fila: cursor.fila, col: cursor.col, rotado: sSel.rotado })
    if (!r.ok) { setNexi(motivo(r)); avisar(motivo(r)); return }
    setDist(r.distribucion); setSel(null); onPaso()
    // El panel de acciones desaparece al confirmar: el foco vuelve a la habitación (04.6.5).
    svgRef.current?.focus()
    const terminada = completa(hab, r.distribucion)
    setNexi(terminada ? NEXI_LISTO : 'Bien. Elige el siguiente mueble o mueve los que ya ubicaste.')
    avisar(`${mueble(hab, sSel.muebleId)!.nombre} colocado en fila ${cursor.fila + 1}, columna ${cursor.col + 1}.${terminada ? ' ' + NEXI_LISTO : ''}`)
  }
  const girar = () => {
    if (!sel) return
    setSel({ ...sel, rotado: !sel.rotado })
    avisar(`${nombreSel} girado 90°. Pulsa Enter o «Colocar aquí» para confirmar.`)
  }
  const quitar = () => {
    if (!sel || !dist[sel.muebleId]) return
    setDist(retirar(dist, sel.muebleId)); onPaso()
    avisar(`${nombreSel} retirado.`); setSel(null); setNexi(NEXI_INICIO)
    svgRef.current?.focus()
  }
  const reiniciar = () => { setDist({}); setSel(null); setNexi(NEXI_INICIO); avisar('Habitación vacía de nuevo.') }
  const siguiente = () => {
    setIndice(indice + 1); setDist({}); setSel(null); setNexi(NEXI_INICIO)
    svgRef.current?.focus()
    avisar(`Habitación ${indice + 2} de ${HABITACIONES.length}: ${HABITACIONES[indice + 1]!.titulo}.`)
  }

  const onKey = (e: KeyboardEvent) => {
    if (!sel) {
      if (TECLAS[e.key] || e.key === 'Enter') { e.preventDefault(); avisar('Primero elige un mueble de la lista.') }
      return
    }
    const d = TECLAS[e.key]
    if (d) {
      e.preventDefault()
      const cursor = { fila: Math.min(hab.filas - 1, Math.max(0, sel.cursor.fila + d.fila)), col: Math.min(hab.cols - 1, Math.max(0, sel.cursor.col + d.col)) }
      setSel({ ...sel, cursor })
      const r = validar(hab, dist, { muebleId: sel.muebleId, ...cursor, rotado: sel.rotado })
      avisar(`Fila ${cursor.fila + 1}, columna ${cursor.col + 1}. ${r.ok ? 'Se puede colocar.' : motivo(r)}`)
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); confirmar() }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); girar() }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); quitar() }
    // Con un mueble elegido, Escape solo cancela la selección: no debe cerrar el diálogo de NEXI Challenges.
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSel(null); avisar('Selección cancelada.') }
  }

  // Arrastre (ratón y táctil): se libera la captura implícita para que las celdas reciban el puntero.
  const empezarArrastre = (e: PointerEvent<SVGGElement>, muebleId: string) => {
    e.preventDefault()
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const actual = dist[muebleId]!
    setSel({ muebleId, rotado: actual.rotado, cursor: { fila: actual.fila, col: actual.col } })
    setArrastre({ muebleId, desfase: null })
  }
  const sobreCelda = (celda: Celda) => {
    if (arrastre && sel) {
      const origen = dist[arrastre.muebleId]!
      const desfase = arrastre.desfase ?? { fila: celda.fila - origen.fila, col: celda.col - origen.col }
      if (!arrastre.desfase) setArrastre({ ...arrastre, desfase })
      setSel({ ...sel, cursor: { fila: celda.fila - desfase.fila, col: celda.col - desfase.col } })
    } else if (sel) setSel({ ...sel, cursor: celda })
  }
  const soltar = () => {
    if (!arrastre) return
    setArrastre(null)
    // Sin desplazamiento entre celdas fue un toque: queda seleccionado para moverlo con teclado o con otra celda.
    if (arrastre.desfase) confirmar()
  }
  const clicCelda = (celda: Celda) => { if (!arrastre && sel) confirmar(celda) }

  const W = hab.cols * C + 2 * M
  const H = hab.filas * C + 2 * M
  const puerta = hab.entrada.celdas[0]!

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">Habitación {indice + 1} de {HABITACIONES.length} · {hab.titulo}</p>
        <p className="text-sm text-muted">Sin tiempo ni puntaje.</p>
      </div>
      <div className="flex items-start gap-3">
        <NexiAvatar state={lista ? 'celebración' : 'conversación'} caption={false} />
        <p className="rounded-xl rounded-tl-sm bg-secondary p-3 text-sm text-secondary-foreground"><span className="block font-semibold">NEXI</span>{nexi}</p>
      </div>
      <p aria-live="polite" className="sr-only">{anuncio}</p>
      <p id={instruccionesId} className="sr-only">Elige un mueble de la lista. En la habitación: flechas para mover, R para girar, Enter para colocar, Suprimir para retirar y Escape para cancelar.</p>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="group" aria-roledescription="habitación"
          aria-label={`${hab.titulo}, ${hab.cols} por ${hab.filas} celdas.${sel ? ` Moviendo ${nombreSel}.` : ''}`} aria-describedby={instruccionesId}
          onKeyDown={onKey} onPointerUp={soltar} onPointerLeave={() => { if (arrastre) { setArrastre(null); setSel(null) } }}
          className="block w-full select-none rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-primary" style={{ touchAction: arrastre ? 'none' : 'manipulation' }}>
          <defs>
            <pattern id={patron} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="10" style={{ stroke: 'var(--nx-primary)', strokeWidth: 3, opacity: 0.35 }} />
            </pattern>
          </defs>
          <rect x={M / 2} y={M / 2} width={W - M} height={H - M} rx={8} style={{ fill: 'var(--nx-background)', stroke: 'var(--nx-foreground)', strokeWidth: M }} />
          {Array.from({ length: hab.filas }, (_, fila) => Array.from({ length: hab.cols }, (_, col) => {
            const entrada = hab.entrada.celdas.some(e => e.fila === fila && e.col === col)
            return (
              <rect key={`${fila}-${col}`} data-celda={`${fila}-${col}`} x={M + col * C} y={M + fila * C} width={C} height={C}
                onPointerEnter={() => sobreCelda({ fila, col })} onClick={() => clicCelda({ fila, col })}
                style={{ fill: entrada ? `url(#${patron})` : 'var(--nx-surface)', stroke: 'var(--nx-border)', strokeWidth: 1 }} />
            )
          }))}
          {/* Puerta: hueco en el muro con icono y etiqueta */}
          {(() => {
            const x = M + puerta.col * C, y = M + puerta.fila * C
            const enMuro = { abajo: { x, y: H - M, w: C, h: M }, arriba: { x, y: 0, w: C, h: M }, izquierda: { x: 0, y, w: M, h: C }, derecha: { x: W - M, y, w: M, h: C } }[hab.entrada.lado]
            return <g aria-hidden="true" pointerEvents="none">
              <rect x={enMuro.x} y={enMuro.y} width={enMuro.w} height={enMuro.h} style={{ fill: 'var(--nx-brand-accent)' }} />
              <g transform={`translate(${x + C / 2 - 12} ${y + C / 2 - 12})`}><DoorOpen width={24} height={24} style={{ color: 'var(--nx-foreground)' }} /></g>
            </g>
          })()}
          {Object.values(dist).map(c => {
            const m = mueble(hab, c.muebleId)!
            const { ancho, alto } = dimensiones(m, c.rotado)
            const activo = sel?.muebleId === m.id
            return (
              <motion.g key={m.id} data-mueble={m.id} aria-hidden="true"
                initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: activo ? 0.45 : 1, scale: 1, x: M + c.col * C, y: M + c.fila * C }}
                transition={{ duration: reduce ? 0 : 0.2 }} style={{ cursor: 'grab', pointerEvents: arrastre ? 'none' : 'auto', transformOrigin: 'center', transformBox: 'fill-box' }}
                onPointerDown={e => empezarArrastre(e, m.id)} onClick={() => { if (!arrastre) seleccionar(m.id) }}>
                <MuebleSvg tipo={m.tipo} w={ancho * C} h={alto * C} />
              </motion.g>
            )
          })}
          {sel && previa && (() => {
            const m = mueble(hab, sel.muebleId)!
            const { ancho, alto } = dimensiones(m, sel.rotado)
            const x = M + sel.cursor.col * C, y = M + sel.cursor.fila * C
            const Icono = previa.ok ? Check : X
            return (
              <g data-testid="previa" data-valida={previa.ok} pointerEvents="none" aria-hidden="true">
                <g transform={`translate(${x} ${y})`} opacity={0.75}><MuebleSvg tipo={m.tipo} w={ancho * C} h={alto * C} /></g>
                <rect x={x + 2} y={y + 2} width={ancho * C - 4} height={alto * C - 4} rx={10} strokeDasharray="8 6"
                  style={{ fill: 'none', stroke: previa.ok ? 'var(--nx-primary)' : 'var(--nx-danger)', strokeWidth: 4 }} />
                <g transform={`translate(${x + 6} ${y + 6})`}>
                  <circle cx={12} cy={12} r={13} style={{ fill: previa.ok ? 'var(--nx-primary)' : 'var(--nx-danger)' }} />
                  <g transform="translate(2 2)"><Icono width={20} height={20} style={{ color: 'var(--nx-primary-foreground)' }} /></g>
                </g>
              </g>
            )
          })()}
        </svg>

        <div className="space-y-4">
          <section aria-labelledby="muebles-titulo">
            <h3 id="muebles-titulo" className="mb-2 font-semibold">Muebles</h3>
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {hab.muebles.map(m => {
                const colocado = dist[m.id] !== undefined
                return (
                  <li key={m.id}>
                    <button type="button" aria-pressed={sel?.muebleId === m.id} onClick={() => seleccionar(m.id)}
                      className={'flex min-h-12 w-full items-center gap-3 rounded-lg border p-2 text-left text-sm transition-colors ' +
                        (sel?.muebleId === m.id ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border-strong bg-surface hover:bg-secondary')}>
                      <svg aria-hidden="true" viewBox={`0 0 ${m.ancho * C} ${m.alto * C}`} className="h-9 w-12 shrink-0"><MuebleSvg tipo={m.tipo} w={m.ancho * C} h={m.alto * C} /></svg>
                      <span><span className="block font-semibold">{m.nombre}</span>{m.ancho}×{m.alto} · {colocado ? 'colocado' : 'por ubicar'}</span>
                      {colocado && <Check aria-hidden="true" className="ml-auto size-4 shrink-0" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
          {sel ? (
            <div className="space-y-2 rounded-lg border border-border bg-background p-3">
              <p className="text-sm font-semibold">{nombreSel}: {previa?.ok ? 'se puede colocar aquí' : previa ? motivo(previa) : ''}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="rounded-full" onPress={girar}><RotateCw aria-hidden="true" /> Girar 90°</Button>
                <Button size="sm" className="rounded-full" onPress={() => confirmar()} isDisabled={!previa?.ok}><Check aria-hidden="true" /> Colocar aquí</Button>
                {dist[sel.muebleId] && <Button size="sm" variant="outline" className="rounded-full" onPress={quitar}><Trash2 aria-hidden="true" /> Retirar</Button>}
                <Button size="sm" variant="outline" className="rounded-full" onPress={() => { setSel(null); svgRef.current?.focus() }}>Cancelar</Button>
              </div>
            </div>
          ) : (
            <p className="flex items-start gap-2 text-sm text-muted"><MousePointerClick aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> Toca un mueble y luego una celda, o arrastra los que ya están en la habitación.</p>
          )}
        </div>
      </div>

      <ul aria-label="Leyenda" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-1"><DoorOpen aria-hidden="true" className="size-4" /> Entrada: mantenla libre</li>
        <li className="flex items-center gap-1"><Check aria-hidden="true" className="size-4" /> Cabe</li>
        <li className="flex items-center gap-1"><X aria-hidden="true" className="size-4" /> No cabe</li>
      </ul>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="outline" className="self-start rounded-full" onPress={reiniciar} isDisabled={Object.keys(dist).length === 0}><RotateCcw aria-hidden="true" /> Reiniciar</Button>
        <div className="flex flex-wrap gap-2">
          {!lista && Object.keys(dist).length > 0 && <Button variant="outline" className="rounded-full" onPress={onFinish}>Terminar así</Button>}
          {lista && !ultimo && <Button variant="outline" className="rounded-full" onPress={onFinish}>Terminar aquí</Button>}
          {lista && (ultimo
            ? <Button size="lg" className="rounded-full px-8 font-semibold" onPress={onFinish}>Terminar reto <ArrowRight aria-hidden="true" /></Button>
            : <Button size="lg" className="rounded-full px-8 font-semibold" onPress={siguiente}>Siguiente habitación <ArrowRight aria-hidden="true" /></Button>)}
        </div>
      </div>
    </div>
  )
}
