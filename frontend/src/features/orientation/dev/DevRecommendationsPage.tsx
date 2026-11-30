import { useEffect, useMemo, useState } from 'react'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import { RecommendationCard } from '../ui/RecommendationCard'
import { RecommendationsHeader } from '../ui/RecommendationsHeader'
import { GaleriaCarreras } from './GaleriaCarreras'
import RetosEnResultados from '@/features/juegos/RetosEnResultados'
import { RECOMENDACION_DOCUMENTADA } from '../fixtures/recomendacion.fixture'
import type { RecomendacionVista } from '../model/recomendacion'

import OrientationPage from '../OrientationPage'
import { RESULTADOS_ESPECIALES } from '../fixtures/resultados.fixture'
import type { OrientationGateway } from '../gateway/OrientationGateway'

export default function DevRecommendationsPage() {
  const [variant, setVariant] = useState('documentada')
  useEffect(() => { const previous = document.title; document.title = 'Tarjeta aislada · NEXORA AI'; return () => { document.title = previous } }, [])
  const especial = RESULTADOS_ESPECIALES[variant]
  const gateway = useMemo<OrientationGateway>(() => ({
    iniciar: async () => ({ sessionId: 'fixture-resultados', turno: RESULTADOS_ESPECIALES[variant]! }),
    responder: async () => { throw new Error('Caso negativo: no admite respuestas') },
  }), [variant])
  const selector = <label className="block font-semibold">Estado de la tarjeta
    <select value={variant} onChange={e => setVariant(e.target.value)} className="mt-2 block min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-foreground">
      <option value="galeria">Recursos visuales de las 40 carreras</option><option value="retos">NEXI Challenges bajo resultados (composición aislada)</option><option value="documentada">Ejemplo documentado C27</option><option value="parcial">Datos parciales (prueba negativa)</option><option value="ausente">Datos ausentes (prueba negativa)</option>
      <option value="ready-vacio">Ready vacío (inválido)</option><option value="ready-insuficiente">Ready insuficiente (inválido)</option>
      <option value="ready-duplicado">Ready duplicado (inválido)</option><option value="ready-feedback">Ready insuficiente con feedback bloqueado</option>
      <option value="aviso-ausente">Aviso sin contenido ni pregunta</option><option value="aviso-feedback">Aviso con feedback incompatible</option>
    </select>
  </label>
  if (especial) return <OrientationPage key={variant} gateway={gateway} modo="solo" onSalir={() => setVariant('documentada')}
    banner={<div className="relative z-10 mx-auto max-w-4xl space-y-3 bg-surface p-5"><p role="note">FIXTURE NEGATIVO: prueba de estructura, no es una respuesta válida ni un aviso oficial.</p>{selector}</div>} />
  const card: RecomendacionVista = variant === 'ausente' ? { id: 'C27' } : variant === 'parcial'
    ? { ...RECOMENDACION_DOCUMENTADA, pensionMax: null, razon: null, fuente: null, familia: null } : RECOMENDACION_DOCUMENTADA
  return <main className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4"><a href="#inicio" className="inline-flex min-h-11 items-center text-primary underline">Volver al inicio</a><ThemeSelector /></div>
      <p role="note" className="rounded-md border border-warning p-4 text-sm"><strong>FIXTURE: tarjeta aislada del contrato.</strong> No es una sesión ni un resultado ready. No se simulan tres alternativas.</p>
      <RecommendationsHeader />
      {selector}
      {variant === 'galeria' ? <GaleriaCarreras /> : variant === 'retos' ? <>
        <p role="note" className="rounded-md border border-warning p-4 text-sm"><strong>Composición aislada.</strong> No hay un ready válido aprobado (al menos tres carreras completas), así que no se simula: aquí se revisa solo el selector. En la orientación real aparece debajo de resultados válidos.</p>
        <RetosEnResultados />
      </> : <RecommendationCard key={variant} recomendacion={card} />}
    </div>
  </main>
}
