import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@heroui/react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Minus, Plus, RotateCcw, Store } from 'lucide-react'
import { NexiAvatar } from '@/shared/ui/NexiAvatar'
import type { RetoProps } from '../../tipos'
import {
  ESCENARIOS, MAX_UNIDADES, inversion, leerCantidad, maximoComprable, relato, simular, totalUnidades, validarPedido,
  type Escenario, type Pedido, type ResultadoSimulacion,
} from './negocio'
import { ProductoSvg } from './ProductoSvg'

const soles = (n: number) => `S/ ${n}`
const ERRORES = { no_entero: 'Usa cantidades enteras.', negativo: 'No puede ser negativa.', excede_unidades: `Máximo ${MAX_UNIDADES} unidades.` } as const
const NEXI_INICIO = 'Decide qué comprar con tu presupuesto. Conoces la demanda: piensa qué te conviene tener y qué dejar.'

/** Reto 04.6.4 · «Tu primer emprendimiento». Dinero ficticio; sin tiempo, puntaje ni estrategia correcta. */
export default function EmprendePrimer({ onPaso, onFinish }: RetoProps) {
  const reduce = useReducedMotion()
  const base = useId()
  const [indice, setIndice] = useState(0)
  const esc: Escenario = ESCENARIOS[indice]!
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [resultado, setResultado] = useState<ResultadoSimulacion | null>(null)
  const [simulaciones, setSimulaciones] = useState(0)
  const [anuncio, setAnuncio] = useState('')
  // Al cambiar entre pedido y resultado el botón pulsado desaparece: el foco va al encabezado de la vista nueva (04.6.5).
  const enfocar = useRef<'resultado' | 'tienda' | null>(null)
  const tituloResultado = useRef<HTMLHeadingElement>(null)
  const tituloTienda = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const destino = enfocar.current === 'resultado' ? tituloResultado.current : enfocar.current === 'tienda' ? tituloTienda.current : null
    enfocar.current = null
    destino?.focus()
  }, [resultado, indice])

  const lecturas = Object.fromEntries(esc.productos.map(p => [p.id, leerCantidad(textos[p.id] ?? '')]))
  const pedido: Pedido = Object.fromEntries(esc.productos.map(p => { const l = lecturas[p.id]!; return [p.id, l.ok ? l.valor : 0] }))
  const camposValidos = Object.values(lecturas).every(l => l.ok)
  const invertido = inversion(esc, pedido)
  const exceso = validarPedido(esc, pedido).find(e => e.tipo === 'excede_presupuesto')
  const puedeAbrir = camposValidos && !exceso && totalUnidades(pedido) > 0
  const ultimo = indice === ESCENARIOS.length - 1

  const fijar = (id: string, valor: number) => setTextos(t => ({ ...t, [id]: String(valor) }))
  const abrir = () => {
    if (!puedeAbrir) return
    const r = simular(esc, pedido)
    enfocar.current = 'resultado'
    setResultado(r); setSimulaciones(n => n + 1); onPaso()
    setAnuncio(`Resultado: inversión ${soles(r.inversion)}, ingresos ${soles(r.ingresos)}, saldo final ${soles(r.saldoFinal)}. ${relato(esc, r)}`)
  }
  const reiniciar = () => { setTextos({}); setResultado(null); setAnuncio('Pedido vacío de nuevo.') }
  const siguiente = () => {
    enfocar.current = 'tienda'
    setIndice(indice + 1); setTextos({}); setResultado(null)
    setAnuncio(`Escenario ${indice + 2} de ${ESCENARIOS.length}: ${ESCENARIOS[indice + 1]!.titulo}.`)
  }

  const nexi = resultado ? relato(esc, resultado) : NEXI_INICIO
  const pct = Math.min(100, (invertido / esc.presupuesto) * 100)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">Escenario {indice + 1} de {ESCENARIOS.length} · {esc.titulo}</p>
        <p className="text-sm text-muted">Dinero ficticio. Sin tiempo ni puntaje.</p>
      </div>
      <div className="flex items-start gap-3">
        <NexiAvatar state={resultado ? 'descubrimiento' : 'conversación'} caption={false} />
        <p className="rounded-xl rounded-tl-sm bg-secondary p-3 text-sm text-secondary-foreground"><span className="block font-semibold">NEXI</span>{nexi}</p>
      </div>
      <p aria-live="polite" className="sr-only">{anuncio}</p>

      {!resultado ? (
        <>
          <p className="leading-relaxed">{esc.descripcion}</p>
          <div className="rounded-xl border border-border bg-background p-4" aria-live="polite">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span><strong className="text-lg">{soles(esc.presupuesto - invertido)}</strong> disponibles de {soles(esc.presupuesto)}</span>
              <span className="text-muted">Invertido: {soles(invertido)}</span>
            </div>
            <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-border">
              <motion.div className="h-full rounded-full" style={{ background: exceso ? 'var(--nx-danger)' : 'var(--nx-primary)' }}
                animate={{ width: `${pct}%` }} transition={{ duration: reduce ? 0 : 0.25 }} />
            </div>
            {exceso && <p role="alert" className="mt-2 text-sm font-semibold">Te pasas del presupuesto por {soles(exceso.exceso)}.</p>}
          </div>

          <section aria-labelledby={`${base}-tienda`} className="overflow-hidden rounded-xl border border-border">
            <svg aria-hidden="true" viewBox="0 0 400 28" preserveAspectRatio="none" className="block h-7 w-full">
              {Array.from({ length: 10 }, (_, i) => (
                <path key={i} d={`M${i * 40} 0h40v16a20 12 0 0 1-40 0z`} style={{ fill: i % 2 ? 'var(--nx-brand-accent)' : 'var(--nx-primary)' }} />
              ))}
            </svg>
            <h3 id={`${base}-tienda`} ref={tituloTienda} tabIndex={-1} className="flex items-center gap-2 px-4 pt-3 font-semibold outline-none"><Store aria-hidden="true" className="size-4" /> Tu tienda</h3>
            <ul className="grid gap-3 p-4 sm:grid-cols-2">
              {esc.productos.map(p => {
                const lectura = lecturas[p.id]!
                const cantidad = pedido[p.id]!
                const max = maximoComprable(esc, pedido, p.id)
                const infoId = `${base}-${p.id}-info`
                const errorId = `${base}-${p.id}-error`
                return (
                  <li key={p.id} className="flex gap-3 rounded-lg border border-border bg-surface p-3">
                    <ProductoSvg tipo={p.tipo} className="size-16 shrink-0" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="font-semibold">{p.nombre}</p>
                      <p id={infoId} className="text-xs text-muted">Costo {soles(p.costo)} · Precio {soles(p.precio)} · Quieren comprar: {p.demanda}</p>
                      <div className="flex items-center gap-2">
                        <Button isIconOnly size="sm" variant="outline" aria-label={`Quitar una unidad de ${p.nombre}`}
                          isDisabled={!lectura.ok || cantidad <= 0} onPress={() => fijar(p.id, cantidad - 1)}><Minus aria-hidden="true" /></Button>
                        <label className="sr-only" htmlFor={`${base}-${p.id}`}>Cantidad de {p.nombre}</label>
                        <input id={`${base}-${p.id}`} inputMode="numeric" value={textos[p.id] ?? ''} placeholder="0"
                          onChange={e => setTextos(t => ({ ...t, [p.id]: e.target.value }))}
                          aria-describedby={`${infoId}${lectura.ok ? '' : ' ' + errorId}`} aria-invalid={!lectura.ok}
                          className="h-11 w-16 rounded-md border border-border-strong bg-surface text-center font-semibold" />
                        <Button isIconOnly size="sm" variant="outline" aria-label={`Agregar una unidad de ${p.nombre}`}
                          isDisabled={!lectura.ok || cantidad >= max} onPress={() => fijar(p.id, cantidad + 1)}><Plus aria-hidden="true" /></Button>
                      </div>
                      {!lectura.ok && <p id={errorId} className="text-xs font-semibold">{ERRORES[lectura.motivo]}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="rounded-full" onPress={reiniciar} isDisabled={Object.keys(textos).length === 0}><RotateCcw aria-hidden="true" /> Reiniciar pedido</Button>
              {simulaciones > 0 && <Button variant="outline" className="rounded-full" onPress={onFinish}>Terminar así</Button>}
            </div>
            <Button size="lg" className="rounded-full px-8 font-semibold" isDisabled={!puedeAbrir} onPress={abrir}>
              <Store aria-hidden="true" /> Abrir la tienda
            </Button>
          </div>
        </>
      ) : (
        <section aria-labelledby={`${base}-resultado`} className="space-y-4">
          <h3 id={`${base}-resultado`} ref={tituloResultado} tabIndex={-1} className="text-lg font-bold outline-none">Así fue el día de ventas</h3>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Inversión', resultado.inversion], ['Ingresos', resultado.ingresos], ['Saldo final', resultado.saldoFinal], ['Diferencia', resultado.diferencia]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border bg-background p-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="text-lg font-bold">{k === 'Diferencia' && Number(v) > 0 ? '+' : ''}{soles(Number(v))}</dd>
              </div>
            ))}
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <caption className="sr-only">Ventas por producto</caption>
              <thead><tr className="text-left text-muted">
                <th scope="col" className="py-2">Producto</th><th scope="col">Compraste</th><th scope="col">Vendiste</th>
                <th scope="col">Sobró</th><th scope="col">Faltó</th><th scope="col">Ingresos</th>
              </tr></thead>
              <tbody>
                {resultado.lineas.map(l => {
                  const p = esc.productos.find(x => x.id === l.productoId)!
                  return (
                    <tr key={l.productoId} className="border-t border-border">
                      <th scope="row" className="py-2 pr-2 text-left font-semibold">
                        <span className="flex items-center gap-2"><ProductoSvg tipo={p.tipo} className="size-8 shrink-0" /> {p.nombre}</span>
                        <span aria-hidden="true" className="mt-1 block h-1.5 w-full max-w-32 overflow-hidden rounded-full bg-border">
                          <motion.span className="block h-full rounded-full" style={{ background: 'var(--nx-primary)' }}
                            initial={reduce ? false : { width: 0 }} animate={{ width: `${l.comprados ? (l.vendidos / l.comprados) * 100 : 0}%` }}
                            transition={{ duration: reduce ? 0 : 0.6 }} />
                        </span>
                      </th>
                      <td>{l.comprados}</td><td>{l.vendidos}</td><td>{l.sobrantes}</td><td>{l.sinAtender}</td><td>{soles(l.ingresos)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="outline" className="rounded-full" onPress={() => { enfocar.current = 'tienda'; setResultado(null); setAnuncio('Ajusta tu pedido y vuelve a abrir la tienda.') }}>
              <ArrowLeft aria-hidden="true" /> Probar otra estrategia
            </Button>
            <div className="flex flex-wrap gap-2">
              {!ultimo && <Button variant="outline" className="rounded-full" onPress={onFinish}>Terminar aquí</Button>}
              {ultimo
                ? <Button size="lg" className="rounded-full px-8 font-semibold" onPress={onFinish}>Terminar reto <ArrowRight aria-hidden="true" /></Button>
                : <Button size="lg" className="rounded-full px-8 font-semibold" onPress={siguiente}>Siguiente escenario <ArrowRight aria-hidden="true" /></Button>}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
