import { useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { Button } from '@heroui/react'
import { Copy, KeyRound } from 'lucide-react'

type Copia = 'inactivo' | 'copiado' | 'fallo'

/**
 * Código de retorno entregado por el backend (04.4.6.1). Solo se muestra si llega en el turno; nunca se genera,
 * persiste, registra ni incluye en URLs. La copia requiere una acción explícita.
 */
export function CodigoRetornoPanel({ codigo }: { codigo: string }) {
  const tituloId = useId()
  const [copia, setCopia] = useState<Copia>('inactivo')
  const reduce = useReducedMotion()
  const titulo = useRef<HTMLHeadingElement>(null)
  // Al llegar un código nuevo, se lleva a la vista y recibe el foco (un fotograma después, para que el foco de la
  // pregunta nueva no lo desplace). Antes quedaba fuera de la pantalla en páginas largas (E2E 04.4.7).
  useEffect(() => {
    const marco = requestAnimationFrame(() => {
      titulo.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
      titulo.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(marco)
  }, [codigo, reduce])
  const copiar = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(codigo)
      setCopia('copiado')
    } catch {
      setCopia('fallo')
    }
  }
  return (
    <section aria-labelledby={tituloId} className="rounded-xl border border-border bg-surface p-5 text-foreground">
      <h2 id={tituloId} ref={titulo} tabIndex={-1} className="flex items-center gap-2 font-semibold outline-none"><KeyRound aria-hidden="true" className="size-5 text-primary" /> Tu código para volver</h2>
      <p className="mt-2 text-sm text-muted">Con este código puedes retomar esta orientación más adelante. Vence a los 7 días y no se guarda en este dispositivo.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <output aria-label="Código de retorno" className="rounded-lg border border-border-strong bg-background px-4 py-2 font-mono text-xl font-bold tracking-[0.3em]">{codigo}</output>
        <Button variant="outline" className="rounded-full" onPress={() => { void copiar() }}><Copy aria-hidden="true" /> Copiar código</Button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm">
        {copia === 'copiado' ? 'Código copiado.' : copia === 'fallo' ? 'No pudimos copiarlo automáticamente; anótalo en un lugar seguro.' : ''}
      </p>
    </section>
  )
}

/**
 * Recorrido público: retomar con código no está habilitado, porque reanudar puede reiniciar el avance familiar
 * parcial (pendiente del backend). El código no se muestra, para no ofrecer una continuidad que no se puede usar.
 */
export function RetornoNoDisponible() {
  return (
    <section aria-label="Retomar más tarde" className="rounded-xl border border-border bg-surface p-5 text-foreground">
      <h2 className="flex items-center gap-2 font-semibold"><KeyRound aria-hidden="true" className="size-5 text-primary" /> Retomar más tarde aún no está disponible</h2>
      <p className="mt-2 text-sm text-muted">En esta versión tu avance vive solo en esta pestaña. Si la cierras, podrás empezar de nuevo cuando quieras.</p>
    </section>
  )
}
