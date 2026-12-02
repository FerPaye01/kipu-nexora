import { useReducedMotion } from 'motion/react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { soles, type RangoPension } from '../../model/graficos'

/**
 * V2 · Presupuesto mensual frente a rango de pensión mensual referencial (Recharts, chunk diferido).
 * Barras de rango mínimo–máximo y línea de referencia en el presupuesto. No califica ni infiere asequibilidad.
 */
export default function PresupuestoChart({ rangos, presupuesto }: { rangos: RangoPension[]; presupuesto: number }) {
  const reduce = useReducedMotion()
  const datos = rangos.map(r => ({ nombre: r.nombre, rango: [r.min, r.max] as [number, number] }))
  const alto = Math.max(160, datos.length * 52 + 70)
  return (
    <div aria-hidden="true" data-testid="grafico-presupuesto" style={{ height: alto }} className="w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: alto }}>
        <BarChart data={datos} layout="vertical" margin={{ top: 24, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid stroke="var(--nx-border)" horizontal={false} />
          <XAxis type="number" tickFormatter={soles} stroke="var(--nx-muted)" tick={{ fill: 'var(--nx-foreground)', fontSize: 12 }} />
          <YAxis type="category" dataKey="nombre" width={160} stroke="var(--nx-muted)" tick={{ fill: 'var(--nx-foreground)', fontSize: 12 }} />
          <Tooltip cursor={false} formatter={v => { const [min, max] = v as [number, number]; return [`${soles(min)} – ${soles(max)}`, 'Pensión mensual referencial'] }}
            contentStyle={{ background: 'var(--nx-surface)', border: '1px solid var(--nx-border)', color: 'var(--nx-foreground)' }} />
          <Bar dataKey="rango" fill="var(--nx-secondary)" stroke="var(--nx-primary)" strokeWidth={2} radius={6} isAnimationActive={!reduce} />
          <ReferenceLine x={presupuesto} stroke="var(--nx-foreground)" strokeWidth={2} strokeDasharray="6 4"
            label={{ value: `Tu presupuesto: ${soles(presupuesto)}`, position: 'top', fill: 'var(--nx-foreground)', fontSize: 12 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
