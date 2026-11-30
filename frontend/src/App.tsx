import { lazy, Suspense } from 'react'
import { LandingPage } from '@/features/landing/LandingPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { isOnboardingHash, stepHash } from '@/features/onboarding/routes'
import { clearState } from '@/features/onboarding/storage'
import { navigate, useHash } from '@/shared/navigation/hash'

// El catálogo del Design System solo existe en desarrollo (#catalogo); no entra en el build de producción.
const CatalogPage = import.meta.env.DEV ? lazy(() => import('@/shared/catalog/CatalogPage')) : null

/** Rutas por hash: `#/onboarding/...` son vistas; los hashes sin `/` son anclas de la Landing. */
export default function App() {
  const hash = useHash()
  if (CatalogPage && hash === '#catalogo') return <Suspense fallback={null}><CatalogPage /></Suspense>
  if (isOnboardingHash(hash)) return <OnboardingPage />
  // El CTA de la Landing reinicia la experiencia: borra el avance previo.
  return <LandingPage onStart={() => { clearState(); navigate(stepHash('bienvenida')) }} />
}
