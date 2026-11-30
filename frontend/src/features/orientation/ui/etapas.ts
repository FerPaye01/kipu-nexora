import type { NexiState } from '@/shared/assets/nexi/nexi-assets'
import type { Etapa } from '../model/vista'

export const ETAPAS_VISIBLES = ['Inicio', 'Contexto', 'Explorar', 'Prioridades', 'Opciones', 'Ajustes', 'Familia', 'Cierre'] as const
export type EtapaVisible = (typeof ETAPAS_VISIBLES)[number]

/** Presentación local de `estado` (S0–S8): etiqueta simple y expresión de NEXI (orientation.md §7). */
export const ETAPAS: Record<Etapa, { etiqueta: EtapaVisible; nexi: NexiState }> = {
  S0: { etiqueta: 'Inicio', nexi: 'bienvenida' },
  S1: { etiqueta: 'Contexto', nexi: 'conversación' },
  S2: { etiqueta: 'Contexto', nexi: 'conversación' },
  S3: { etiqueta: 'Explorar', nexi: 'conversación' },
  S4: { etiqueta: 'Prioridades', nexi: 'análisis' },
  S5: { etiqueta: 'Opciones', nexi: 'descubrimiento' },
  S6: { etiqueta: 'Ajustes', nexi: 'acompañamiento' },
  S7: { etiqueta: 'Familia', nexi: 'acompañamiento' },
  S8: { etiqueta: 'Cierre', nexi: 'celebración' },
}

/** Preguntas del protocolo de riesgo (`R_…`) usan una expresión de acompañamiento. */
export const nexiPara = (etapa: Etapa, preguntaId?: string): NexiState =>
  preguntaId?.startsWith('R_') ? 'acompañamiento' : ETAPAS[etapa].nexi
