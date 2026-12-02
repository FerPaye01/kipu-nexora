import { useEffect, useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { ThemeSelector } from '@/shared/ui/ThemeSelector'
import { PERFILES_FIXTURE, type PerfilFixtureId } from '../fixtures/perfiles.fixture'
import type { PerfilVista } from '../model/perfil'
import PerfilPanel from '../ui/PerfilPanel'
import { DECLARACIONES_FIXTURE } from '../fixtures/declaraciones.fixture'
import { RECOMENDACION_DOCUMENTADA } from '@/features/orientation/fixtures/recomendacion.fixture'

const IDS = Object.keys(PERFILES_FIXTURE) as PerfilFixtureId[]
/** Caso parcial: P03 SIN fortalezas ni dos notas (se quitan campos; no se inventa nada). */
const PARCIAL: PerfilVista = (() => {
  const notas = Object.fromEntries(Object.entries(PERFILES_FIXTURE.P03.notas).filter(([curso]) => curso !== 'arte_y_cultura' && curso !== 'ingles'))
  return { ...PERFILES_FIXTURE.P03, fortalezas: [], notas }
})()

/**
 * SOLO DESARROLLO (#/dev/perfil): perfiles ficticios oficiales P01–P10 (manantial-perfiles.csv).
 * Prioridades y preocupaciones vienen de respuestas de la sesión: aquí no hay sesión, por eso aparecen vacías.
 */
export default function DevPerfilPage() {
  const [caso, setCaso] = useState<string>('P01+C27')
  useEffect(() => { const previo = document.title; document.title = 'Perfil (desarrollo) · NEXORA AI'; return () => { document.title = previo } }, [])
  // V2 solo con la pareja autorizada P01 (CSV oficial) + C27 (ejemplo del contrato); no se simula un ready.
  const perfil = caso === 'ausente' ? null : caso === 'parcial' ? PARCIAL : caso === 'P01+C27' || caso === 'P01+C27+banco' ? PERFILES_FIXTURE.P01 : PERFILES_FIXTURE[caso as PerfilFixtureId] ?? null
  const recomendaciones = caso.startsWith('P01+C27') ? [RECOMENDACION_DOCUMENTADA] : null
  // Elecciones de ejemplo (05.4): fixture de desarrollo con preguntas y opciones literales del banco oficial.
  const declaraciones = caso === 'P01+C27+banco' ? [...DECLARACIONES_FIXTURE] : []
  return (
    <main className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <a href="#inicio" className="inline-flex min-h-11 items-center text-primary underline">Volver al inicio</a>
          <ThemeSelector compact />
        </div>
        <p role="note" className="flex flex-wrap items-center gap-2 rounded-md border border-warning bg-surface p-4 text-sm">
          <FlaskConical aria-hidden="true" className="size-4 text-warning" />
          <strong>FIXTURE: perfiles ficticios oficiales P01–P10.</strong> Sin sesión, prioridades y preocupaciones aparecen vacías, salvo en el caso «elecciones de ejemplo del banco oficial» (dato de desarrollo). No se muestran edad, grado, ciudad, preferencia ni preocupación.
        </p>
        <label className="block font-semibold">Caso
          <select value={caso} onChange={e => setCaso(e.target.value)} className="mt-2 block min-h-11 w-full rounded-md border border-border-strong bg-surface px-3">
            <option value="P01+C27">P01 + C27 (gráficos: notas y presupuesto)</option>
            <option value="P01+C27+banco">P01 + C27 + elecciones de ejemplo del banco oficial (fixture)</option>
            {IDS.map(id => <option key={id} value={id}>Perfil {id}</option>)}
            <option value="parcial">Parcial (P03 sin fortalezas ni dos notas)</option>
            <option value="ausente">Sin perfil</option>
            <option value="cargando">Estado de carga</option>
          </select>
        </label>
        {caso === 'cargando'
          ? <p role="status">Cargando tu perfil…</p>
          : <PerfilPanel key={caso} perfil={perfil} declaraciones={declaraciones} recomendaciones={recomendaciones} />}
      </div>
    </main>
  )
}
