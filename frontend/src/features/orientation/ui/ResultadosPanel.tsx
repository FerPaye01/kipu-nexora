import { lazy, Suspense, useEffect, useRef } from 'react'
import { Button } from '@heroui/react'
import { RotateCcw } from 'lucide-react'
import { integridadResultados } from '../model/resultados'
import type { RecomendacionVista } from '../model/recomendacion'

// Fase 06 (Codex): explorador con detalle y comparador, cargado de forma diferida dentro de resultados válidos.
const RecomendacionesExplorador = lazy(() => import('@/features/carreras/RecomendacionesExplorador'))

// NEXI Challenges (04.5.5): activados en el recorrido público (cierre de integración). Opcionales, sin peticiones ni
// persistencia, y no modifican las recomendaciones.
const RetosEnResultados = lazy(() => import('@/features/juegos/RetosEnResultados'))

export function ResultadosPanel({ recomendaciones, onReiniciar, disabled = false, retosYaPresentados = false }: {
  recomendaciones?: RecomendacionVista[] | null; onReiniciar: () => void; disabled?: boolean
  /** La etapa `S3_reto` ya ocurrió: el selector queda como repaso explícitamente sin efecto. */
  retosYaPresentados?: boolean
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [recomendaciones])
  const integridad = integridadResultados(recomendaciones)
  if (integridad !== 'validos') return <section className="space-y-4 rounded-xl border border-border-strong bg-surface p-5 text-foreground sm:p-8">
    <h2 ref={heading} tabIndex={-1} className="text-xl font-bold">No pudimos mostrar todas tus alternativas</h2>
    <p role="status">{integridad === 'ausentes' ? 'No recibimos alternativas en esta respuesta.' : integridad === 'invalidos'
      ? 'La información recibida no permite mostrar los resultados.' : 'La respuesta está incompleta. Se necesitan al menos tres alternativas distintas con su explicación y procedencia.'}</p>
    <p className="text-sm text-muted">Puedes empezar de nuevo. No enviaremos otra solicitud automáticamente.</p>
    <Button isDisabled={disabled} className="min-h-11" variant="outline" onPress={onReiniciar}><RotateCcw aria-hidden="true" />Empezar de nuevo</Button>
  </section>
  return <section className="space-y-5">
    <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold">Caminos para explorar</h2>
    <p role="status">Alternativas recibidas. Estas opciones no deciden por ti.</p>
    <Suspense fallback={<p role="status">Preparando tus alternativas…</p>}>
      <RecomendacionesExplorador recomendaciones={recomendaciones!} disabled={disabled} />
    </Suspense>
    {/* Solo con resultados válidos: los estados ausentes, inválidos o incompletos salen antes y el aviso de riesgo sustituye este panel. */}
    <Suspense fallback={null}><RetosEnResultados disabled={disabled} repaso={retosYaPresentados} /></Suspense>
  </section>
}
