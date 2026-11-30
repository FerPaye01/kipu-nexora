export const STEPS = ['bienvenida', 'privacidad', 'experiencia', 'comenzar'] as const
export type Step = (typeof STEPS)[number]
/** Códigos de `modo` del contrato v0.2 y de `S0_modo`. */
export type Modo = 'solo' | 'familia_vivo' | 'familia_diferida'
export type OnboardingState = { privacidadVista: boolean; modo: Modo | null }

export const ONBOARDING_PREFIX = '#/onboarding'
export const stepHash = (step: Step) => `${ONBOARDING_PREFIX}/${step}`
export const isOnboardingHash = (hash: string) => hash === ONBOARDING_PREFIX || hash.startsWith(ONBOARDING_PREFIX + '/')

export function parseStep(hash: string): Step | null {
  const step = hash.slice(ONBOARDING_PREFIX.length + 1)
  return (STEPS as readonly string[]).includes(step) ? step as Step : null
}

/** Guardas de la especificación §4: devuelve el paso permitido para el hash pedido. */
export function resolveStep(hash: string, state: OnboardingState): Step {
  const step = parseStep(hash)
  if (!step) return 'bienvenida'
  if ((step === 'experiencia' || step === 'comenzar') && !state.privacidadVista) return 'privacidad'
  if (step === 'comenzar' && !state.modo) return 'experiencia'
  return step
}

export const previousStep = (step: Step): Step | null => STEPS[STEPS.indexOf(step) - 1] ?? null

/** Entrega tipada a la fase 04: el primer `POST /orientation/turn` enviará `session_id: null` y este `modo`. */
export type InicioOrientacion = { modo: Modo }
