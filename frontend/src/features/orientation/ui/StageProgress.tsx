import { Label, ProgressBar } from '@heroui/react'
import type { Etapa } from '../model/vista'
import { ETAPAS, ETAPAS_VISIBLES } from './etapas'

/** Etapa actual (de `estado`) y `profile_completeness` tal como llega; sin dato no se muestra porcentaje. */
export function StageProgress({ etapa, completitud }: { etapa: Etapa; completitud: number | null }) {
  const actual = ETAPAS[etapa].etiqueta
  const indice = ETAPAS_VISIBLES.indexOf(actual)
  return (
    <div className="space-y-3">
      <ol aria-label="Etapas de la orientación" className="flex flex-wrap gap-1.5">
        {ETAPAS_VISIBLES.map((nombre, i) => (
          <li key={nombre} aria-current={nombre === actual ? 'step' : undefined}
            className={'rounded-full px-2.5 py-1 text-xs font-semibold ' +
              (nombre === actual ? 'bg-primary text-primary-foreground' : i < indice ? 'bg-secondary text-secondary-foreground' : 'border border-border text-muted')}>
            {nombre}
          </li>
        ))}
      </ol>
      {completitud === null
        ? <p className="text-xs text-muted">Información reunida: sin dato.</p>
        : (
          <ProgressBar value={completitud}>
            <Label className="text-xs">Información reunida</Label>
            <ProgressBar.Output className="text-xs" />
            <ProgressBar.Track><ProgressBar.Fill /></ProgressBar.Track>
          </ProgressBar>
        )}
    </div>
  )
}
