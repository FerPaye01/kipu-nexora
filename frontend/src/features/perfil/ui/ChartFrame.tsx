import { Component, Suspense, useId, useState, type ReactNode } from 'react'
import { BarChart3, Table2 } from 'lucide-react'

/** Si el chunk del gráfico falla, se muestra la tabla equivalente (nunca se pierde la información). */
class LimiteGrafico extends Component<{ fallback: ReactNode; children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }
  static getDerivedStateFromError() { return { fallo: true } }
  render() { return this.state.fallo ? this.props.fallback : this.props.children }
}

type Props = {
  titulo: string
  /** Descripción breve y resumen textual del contenido (lectores de pantalla y contexto visual). */
  descripcion: ReactNode
  grafico: ReactNode
  tabla: ReactNode
  /** Notas adicionales (datos no disponibles, origen), siempre visibles. */
  pie?: ReactNode
}

/** Marco de visualización: figure con título y descripción, conmutador gráfico/tabla y respaldo ante fallos de carga. */
export function ChartFrame({ titulo, descripcion, grafico, tabla, pie }: Props) {
  const tituloId = useId()
  const descId = useId()
  const [verTabla, setVerTabla] = useState(false)
  const tablaRespaldo = <div data-testid="tabla-respaldo"><p role="status" className="mb-2 text-sm text-muted">No pudimos cargar el gráfico; aquí tienes la misma información en tabla.</p>{tabla}</div>
  return (
    <figure aria-labelledby={tituloId} aria-describedby={descId} className="space-y-4 rounded-xl border border-border bg-surface p-5 text-foreground">
      <figcaption className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={tituloId} className="text-xl font-bold">{titulo}</h3>
          <div id={descId} className="mt-1 text-sm text-muted">{descripcion}</div>
        </div>
        <button type="button" onClick={() => setVerTabla(v => !v)} aria-pressed={verTabla}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong px-4 text-sm font-semibold hover:bg-secondary">
          {verTabla ? <><BarChart3 aria-hidden="true" className="size-4" /> Ver gráfico</> : <><Table2 aria-hidden="true" className="size-4" /> Ver tabla</>}
        </button>
      </figcaption>
      {verTabla ? tabla : (
        <LimiteGrafico fallback={tablaRespaldo}>
          <Suspense fallback={<p role="status" className="flex h-64 items-center justify-center text-sm text-muted">Cargando gráfico…</p>}>{grafico}</Suspense>
        </LimiteGrafico>
      )}
      {pie}
    </figure>
  )
}
