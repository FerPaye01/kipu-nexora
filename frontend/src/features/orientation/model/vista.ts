/**
 * Modelos de vista INTERNOS de la orientación (no son los tipos del contrato).
 * El adaptador de 04.4 los construirá desde los tipos generados de OpenAPI.
 */
import type { RecomendacionVista } from './recomendacion'
import type { AvisoVista } from './resultados'
import type { PerfilVista } from '@/features/perfil/model/perfil'

export const TIPOS_PREGUNTA = [
  'opcion_unica', 'opcion_multiple', 'escala_5', 'rango_presupuesto', 'notas_cursos',
  'dilema', 'texto_corto', 'feedback', 'swipe',
] as const
export type TipoPregunta = (typeof TIPOS_PREGUNTA)[number]

export type Etapa = 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8'

export type OpcionVista = {
  codigo: string
  etiqueta: string
  descripcion: string | null
  /** Solo en `feedback`: si el motivo exige elegir carrera (pendiente de confirmar cómo lo expone OpenAPI). */
  requiereCarrera?: boolean
}

export type PreguntaVista = {
  id: string
  tipo: TipoPregunta
  texto: string
  ayuda: string | null
  opciones: OpcionVista[]
  minSelecciones: number
  maxSelecciones: number
  permiteSaltar: boolean
  permiteTexto: boolean
}

/** Carreras a las que se refiere una pregunta `feedback` (vienen de las recomendaciones del turno). */
export type CarreraFeedbackVista = { careerId: string; nombre: string }

export const NOTAS = ['AD', 'A', 'B', 'C', 'no_se'] as const
export type Nota = (typeof NOTAS)[number]

/** Lo que produce un renderizador; el adaptador lo traducirá a `Respuesta` / `message`. */
export type RespuestaVista = {
  preguntaId: string
  codigos: string[]
  valor: Partial<Record<string, Nota>> | null
  careerId: string | null
  message: string | null
  omitida: boolean
}

export type MensajeVista = { id: string; emisor: 'nexi' | 'user'; texto: string }

export type TurnoVista = {
  /** `status` del turno: `questioning` trae pregunta; `ready` trae recomendaciones (04.5). */
  status: 'questioning' | 'ready'
  etapa: Etapa
  /** `profile_completeness` tal como llegue; null si no hay dato. Nunca se calcula en el cliente. */
  completitud: number | null
  mensajeNexi: string
  pregunta: PreguntaVista | null
  carrerasFeedback: CarreraFeedbackVista[]
  /** Presentación interna: campos derivados de recommendations y aviso, no DTO. */
  recomendaciones?: RecomendacionVista[] | null
  aviso?: AvisoVista | null
  /** Perfil vocacional (fase 05): lo llenará el adaptador de 04.4 desde `updated_profile`. */
  perfil?: PerfilVista | null
  /** `codigo_retorno` tal como lo entrega el backend (04.4.6.1); nunca se genera en el cliente. */
  codigoRetorno?: string | null
  /** `family_comparison_note` tal como lo entrega el backend (04.4.7); nunca se redacta en el cliente. */
  notaFamilia?: string | null
  /** Marca obligatoria de los datos de ejemplo. */
  __fixture?: true
}
