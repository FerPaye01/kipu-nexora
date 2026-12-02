import { EXPERIENCIAS } from './experiencias'
import type { Modo, OnboardingState } from './routes'

/** Persistencia temporal del onboarding (especificación §6): solo progreso y `modo`; sin PII, texto libre ni ids. */
export const STORAGE_KEY = 'nexora-onboarding'
export const STORAGE_VERSION = 1
type Stored = { v: typeof STORAGE_VERSION } & OnboardingState

export const INITIAL_STATE: OnboardingState = { privacidadVista: false, modo: null }

const isAvailableModo = (value: unknown): value is Modo =>
  EXPERIENCIAS.some(e => e.disponible && e.modo === value)

/** Valida en tiempo de ejecución. Devuelve null si la forma o la versión no sirven. */
export function parseStored(raw: string | null): OnboardingState | null {
  if (raw === null) return null
  let data: unknown
  try { data = JSON.parse(raw) } catch { return null }
  if (typeof data !== 'object' || data === null) return null
  const { v, privacidadVista, modo } = data as Record<string, unknown>
  if (v !== STORAGE_VERSION || typeof privacidadVista !== 'boolean') return null
  if (modo !== null && typeof modo !== 'string') return null
  // Un modo desconocido o no disponible (p. ej. familiar) se descarta, conservando el resto del avance.
  return { privacidadVista, modo: isAvailableModo(modo) ? modo : null }
}

export function loadState(): OnboardingState {
  let raw: string | null
  try { raw = window.sessionStorage.getItem(STORAGE_KEY) } catch { return INITIAL_STATE }
  const state = parseStored(raw)
  if (!state && raw !== null) clearState()
  return state ?? INITIAL_STATE
}

export function saveState(state: OnboardingState) {
  const data: Stored = { v: STORAGE_VERSION, privacidadVista: state.privacidadVista, modo: state.modo }
  try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* almacenamiento bloqueado: sigue en memoria */ }
}

export function clearState() {
  try { window.sessionStorage.removeItem(STORAGE_KEY) } catch { /* almacenamiento bloqueado: nada que limpiar */ }
}
