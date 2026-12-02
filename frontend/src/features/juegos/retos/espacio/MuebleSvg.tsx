import type { TipoMueble } from './habitacion'

const linea = { stroke: 'var(--nx-secondary-foreground)', strokeOpacity: 0.55, strokeWidth: 2, fill: 'none' } as const

/** Ilustraciones vectoriales originales y simples de cada mueble, dibujadas dentro de su caja (w × h). */
export function MuebleSvg({ tipo, w, h }: { tipo: TipoMueble; w: number; h: number }) {
  const horizontal = w >= h
  const p = 6
  const cuerpo = <rect x={p} y={p} width={w - 2 * p} height={h - 2 * p} rx={10} style={{ fill: 'var(--nx-secondary)' }} />
  switch (tipo) {
    case 'cama':
      return <>{cuerpo}
        {horizontal
          ? <rect x={p + 6} y={p + 6} width={Math.min(36, w / 4)} height={h - 2 * p - 12} rx={6} style={{ fill: 'var(--nx-surface)' }} />
          : <rect x={p + 6} y={p + 6} width={w - 2 * p - 12} height={Math.min(36, h / 4)} rx={6} style={{ fill: 'var(--nx-surface)' }} />}
        {horizontal
          ? <line x1={w * 0.45} y1={p + 4} x2={w * 0.45} y2={h - p - 4} style={linea} />
          : <line x1={p + 4} y1={h * 0.45} x2={w - p - 4} y2={h * 0.45} style={linea} />}
      </>
    case 'escritorio':
    case 'mesa':
      return <>{cuerpo}
        <rect x={p + 8} y={p + 8} width={w - 2 * p - 16} height={h - 2 * p - 16} rx={6} style={linea} />
        {tipo === 'escritorio' && <rect x={w / 2 - 10} y={h / 2 - 7} width={20} height={14} rx={2} style={{ fill: 'var(--nx-primary)', opacity: 0.6 }} />}
      </>
    case 'estante':
      return <>{cuerpo}
        {Array.from({ length: 3 }, (_, i) => horizontal
          ? <line key={i} x1={p + ((w - 2 * p) * (i + 1)) / 4} y1={p + 4} x2={p + ((w - 2 * p) * (i + 1)) / 4} y2={h - p - 4} style={linea} />
          : <line key={i} x1={p + 4} y1={p + ((h - 2 * p) * (i + 1)) / 4} x2={w - p - 4} y2={p + ((h - 2 * p) * (i + 1)) / 4} style={linea} />)}
      </>
    case 'sofa':
      return <>{cuerpo}
        {horizontal
          ? <><line x1={w / 3} y1={p + 4} x2={w / 3} y2={h - p - 4} style={linea} /><line x1={(2 * w) / 3} y1={p + 4} x2={(2 * w) / 3} y2={h - p - 4} style={linea} /></>
          : <><line x1={p + 4} y1={h / 3} x2={w - p - 4} y2={h / 3} style={linea} /><line x1={p + 4} y1={(2 * h) / 3} x2={w - p - 4} y2={(2 * h) / 3} style={linea} /></>}
      </>
    case 'silla':
      return <><circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - 10} style={{ fill: 'var(--nx-secondary)' }} />
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - 18} style={linea} /></>
    case 'lampara':
      return <><circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - 12} style={{ fill: 'var(--nx-brand-accent)' }} />
        <circle cx={w / 2} cy={h / 2} r={5} style={{ fill: 'var(--nx-warning)' }} /></>
    case 'planta':
      return <><circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2 - 12} style={{ fill: 'var(--nx-brand-accent)' }} />
        {[0, 72, 144, 216, 288].map(a => (
          <ellipse key={a} cx={w / 2} cy={h / 2 - 9} rx={5} ry={10} transform={`rotate(${a} ${w / 2} ${h / 2})`} style={{ fill: 'var(--nx-success)', opacity: 0.85 }} />
        ))}</>
  }
}
