import type { ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'

/** NEXI Challenges: PROPUESTA pendiente de backend (docs/features/challenges.md). Sin efecto en recomendaciones. */
export type RetoId = 'logica_conecta' | 'espacial_disena' | 'emprende_primer'

/** Lo que entrega un reto al terminar: interacción, no rendimiento (sin aciertos, tiempos ni puntajes). */
export type FinReto = { pasosRealizados: number }

/**
 * Contrato interno de cada reto (04.6.2–04.6.4). Cada reto es independiente de la orientación y de la API.
 * El marco común (`ChallengeFrame`) ofrece siempre «Salir del reto»; el reto solo informa pasos y fin.
 */
export type RetoProps = { onPaso: () => void; onFinish: () => void }

export type RetoMeta = {
  id: RetoId
  titulo: string
  tipoTarea: string
  descripcion: string
  instrucciones: string[]
  /** Duración orientativa: objetivo de diseño, no medido. */
  duracionMin: number
  icono: LucideIcon
  /** Clases de fondo con tokens existentes. */
  tono: string
  /** Espacio para una futura ilustración original (URL local importada); sin ella se usa el icono. */
  ilustracion?: string
  /** `pendiente`: aún no implementado; no se puede iniciar ni se simula. */
  estado: 'pendiente' | 'disponible'
  subfase: string
  cargar?: () => Promise<{ default: ComponentType<RetoProps> }>
}

export const GUSTOS_RETO = [
  { codigo: 'resolver', etiqueta: 'Resolver' },
  { codigo: 'crear', etiqueta: 'Crear' },
  { codigo: 'decidir', etiqueta: 'Decidir' },
  { codigo: 'planificar', etiqueta: 'Planificar' },
  { codigo: 'nada_especial', etiqueta: 'Nada en especial' },
] as const
export type GustoReto = (typeof GUSTOS_RETO)[number]['codigo']

export type ReflexionReto = {
  disfrute: 1 | 2 | 3 | 4 | 5 | null
  gustoMas: GustoReto[]
  repetiria: 'si' | 'tal_vez' | 'no' | null
}

export type ResultadoReto = {
  retoId: RetoId
  estado: 'completado' | 'abandonado'
  pasosRealizados: number
  reflexion: ReflexionReto | null
}
