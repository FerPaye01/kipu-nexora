export const NEXI_STATES = ['bienvenida', 'conversación', 'análisis', 'descubrimiento', 'celebración', 'acompañamiento'] as const
export type NexiState = (typeof NEXI_STATES)[number]

export type NexiAsset = { file: string; src?: string }
export type NexiAssetKey = NexiState | 'hero' | 'heroMobile'
export type NexiManifest = Record<NexiAssetKey, NexiAsset>

/** Nombres esperados (sin tildes). Sustituir un archivo no requiere cambiar la lógica. */
export const NEXI_FILES: Record<NexiAssetKey, string> = {
  bienvenida: 'bienvenida.webp',
  conversación: 'conversacion.webp',
  análisis: 'analisis.webp',
  descubrimiento: 'descubrimiento.webp',
  celebración: 'celebracion.webp',
  acompañamiento: 'acompanamiento.webp',
  hero: 'hero.webp', // 1024×1024, escritorio
  heroMobile: 'hero-mobile.webp', // 640×640, móvil
}

/** Asocia nombres esperados con las URL encontradas; los ausentes quedan sin `src`. */
export function buildNexiManifest(urls: Record<string, string>): NexiManifest {
  const entries = Object.entries(NEXI_FILES).map(([key, file]) => [key, { file, src: urls[`./${file}`] }])
  return Object.fromEntries(entries) as NexiManifest
}

// La glob solo incluye archivos existentes: no se importan assets inexistentes.
const found = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' })
export const nexiManifest = buildNexiManifest(found)
