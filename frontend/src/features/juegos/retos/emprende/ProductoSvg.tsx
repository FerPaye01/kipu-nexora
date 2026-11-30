import type { TipoProducto } from './negocio'

const trazo = { stroke: 'var(--nx-foreground)', strokeOpacity: 0.55, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Ilustraciones vectoriales originales y simples de los productos (64 × 64). Decorativas. */
export function ProductoSvg({ tipo, className }: { tipo: TipoProducto; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="30" style={{ fill: 'var(--nx-secondary)', opacity: 0.6 }} />
      {(() => {
        switch (tipo) {
          case 'jugo': return <>
            <path d="M22 22h20l-3 28H25z" style={{ fill: 'var(--nx-brand-accent)', ...trazo }} />
            <path d="M36 22l4-10h5" fill="none" style={trazo} /><path d="M23 30h18" style={trazo} />
          </>
          case 'galletas': return <>
            <circle cx="32" cy="32" r="15" style={{ fill: 'var(--nx-brand-accent)', ...trazo }} />
            {[[26, 27], [36, 26], [30, 37], [38, 36]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" style={{ fill: 'var(--nx-foreground)', opacity: 0.6 }} />)}
          </>
          case 'fruta': return <>
            <path d="M16 32h32a16 14 0 0 1-32 0z" style={{ fill: 'var(--nx-surface)', ...trazo }} />
            <circle cx="26" cy="28" r="5" style={{ fill: 'var(--nx-danger)', opacity: 0.75 }} /><circle cx="36" cy="27" r="5" style={{ fill: 'var(--nx-warning)', opacity: 0.8 }} />
            <circle cx="31" cy="23" r="4" style={{ fill: 'var(--nx-success)', opacity: 0.8 }} />
          </>
          case 'pulsera': return <>
            <circle cx="32" cy="32" r="14" fill="none" style={trazo} />
            {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={32 + 14 * Math.cos(a)} cy={32 + 14 * Math.sin(a)} r="3.6" style={{ fill: i % 2 ? 'var(--nx-primary)' : 'var(--nx-brand-accent)' }} /> })}
          </>
          case 'llavero': return <>
            <circle cx="24" cy="22" r="7" fill="none" style={trazo} />
            <rect x="28" y="28" width="16" height="20" rx="4" style={{ fill: 'var(--nx-brand-accent)', ...trazo }} /><path d="M29 27l-3-3" style={trazo} />
          </>
          case 'stickers': return <path d="M32 14l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" style={{ fill: 'var(--nx-warning)', ...trazo }} />
          case 'cuaderno': return <>
            <rect x="20" y="15" width="24" height="34" rx="3" style={{ fill: 'var(--nx-brand-accent)', ...trazo }} />
            <path d="M26 24h12M26 30h12M26 36h8" style={trazo} />
          </>
          case 'tarjeta': return <>
            <rect x="16" y="20" width="32" height="24" rx="3" style={{ fill: 'var(--nx-surface)', ...trazo }} />
            <path d="M32 38c-6-4-8-7-6-9 2-2 4-1 6 1 2-2 4-3 6-1 2 2 0 5-6 9z" style={{ fill: 'var(--nx-danger)', opacity: 0.75 }} />
          </>
        }
      })()}
    </svg>
  )
}
