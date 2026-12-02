import { useReducedMotion } from 'motion/react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { LETRAS, type NotaLetra } from '../../model/perfil'
import type { PuntoNota } from '../../model/graficos'

/**
 * V1 · Notas autodeclaradas (Recharts, chunk diferido). Gráfico de puntos sobre una escala ordinal C → AD.
 * En Recharts 3.10.1 un eje de categorías no admite un orden fijo, así que la POSICIÓN de cada letra en el eje
 * es su índice en LETRAS: solo sirve para dibujar, nunca se muestra, ni se calcula con él, ni sale de este componente.
 */
const posicion = (l: NotaLetra) => LETRAS.indexOf(l)
const etiqueta = (v: number) => LETRAS[v] ?? ''

export default function NotasChart({ puntos }: { puntos: PuntoNota[] }) {
  const reduce = useReducedMotion()
  const datos = puntos.map(p => ({ curso: p.curso, letra: p.letra, x: posicion(p.letra) }))
  const alto = Math.max(160, datos.length * 44 + 60)
  return (
    <div aria-hidden="true" data-testid="grafico-notas" style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: alto }}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid stroke="var(--nx-border)" />
          <XAxis type="number" dataKey="x" domain={[-0.5, LETRAS.length - 0.5]} ticks={LETRAS.map((_, i) => i)}
            tickFormatter={etiqueta} allowDecimals={false} stroke="var(--nx-muted)" tick={{ fill: 'var(--nx-foreground)' }} />
          <YAxis type="category" dataKey="curso" width={150} allowDuplicatedCategory={false} stroke="var(--nx-muted)"
            tick={{ fill: 'var(--nx-foreground)', fontSize: 12 }} />
          <Tooltip cursor={false} formatter={(_v, _n, item) => [(item?.payload as { letra?: string })?.letra ?? '', 'Nota declarada']}
            labelFormatter={() => ''} contentStyle={{ background: 'var(--nx-surface)', border: '1px solid var(--nx-border)', color: 'var(--nx-foreground)' }} />
          <Scatter data={datos} fill="var(--nx-primary)" stroke="var(--nx-primary-foreground)" strokeWidth={2} isAnimationActive={!reduce} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}
