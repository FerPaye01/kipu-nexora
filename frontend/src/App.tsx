import { lazy, Suspense, useState } from 'react'
import { LandingPage } from '@/features/landing/LandingPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { isOnboardingHash, stepHash, type InicioOrientacion } from '@/features/onboarding/routes'
import { clearState } from '@/features/onboarding/storage'
import { gatewayProduccion } from '@/features/orientation/gateway/produccion'
import { SinSesion } from '@/features/orientation/ui/SinSesion'
import { navigate, useHash } from '@/shared/navigation/hash'

// El catálogo del Design System solo existe en desarrollo (#catalogo); no entra en el build de producción.
const CatalogPage = import.meta.env.DEV ? lazy(() => import('@/shared/catalog/CatalogPage')) : null
// Fixtures y recorrido simulado de la orientación: solo desarrollo; no es un servicio real.
const DevOrientationPage = import.meta.env.DEV ? lazy(() => import('@/features/orientation/dev/DevOrientationPage')) : null
// NEXI Challenges (propuesta, 04.6.1): solo desarrollo.
const DevRetosPage = import.meta.env.DEV ? lazy(() => import('@/features/juegos/dev/DevRetosPage')) : null
const DevRecommendationsPage = import.meta.env.DEV ? lazy(() => import('@/features/orientation/dev/DevRecommendationsPage')) : null
// Perfil vocacional con fixtures P01–P10 (05.2): solo desarrollo.
const DevPerfilPage = import.meta.env.DEV ? lazy(() => import('@/features/perfil/dev/DevPerfilPage')) : null
// Laboratorio con el gateway HTTP real (04.4.5): solo desarrollo; no habilita el recorrido público.
const DevOrientacionRealPage = import.meta.env.DEV ? lazy(() => import('@/features/orientation/dev/DevOrientacionRealPage')) : null
const OrientationPage = lazy(() => import('@/features/orientation/OrientationPage'))

const ORIENTACION_HASH = '#/orientacion'
const gateway = gatewayProduccion()

/** Rutas por hash: `#/onboarding/...` y `#/orientacion` son vistas; los hashes sin `/` son anclas de la Landing. */
export default function App() {
  const hash = useHash()
  // Handoff del onboarding: el `modo` vive solo en memoria; una recarga lo pierde a propósito.
  const [inicio, setInicio] = useState<InicioOrientacion | null>(null)
  const empezarDeNuevo = () => { clearState(); navigate(stepHash('bienvenida')) }

  if (CatalogPage && hash === '#catalogo') return <Suspense fallback={null}><CatalogPage /></Suspense>
  if (DevOrientationPage && hash === '#/dev/orientacion') return <Suspense fallback={null}><DevOrientationPage /></Suspense>
  if (DevRetosPage && hash === '#/dev/retos') return <Suspense fallback={null}><DevRetosPage /></Suspense>
  if (DevRecommendationsPage && hash === '#/dev/recomendaciones') return <Suspense fallback={<p role="status">Cargando tarjeta…</p>}><DevRecommendationsPage /></Suspense>
  if (DevPerfilPage && hash === '#/dev/perfil') return <Suspense fallback={null}><DevPerfilPage /></Suspense>
  if (DevOrientacionRealPage && hash === '#/dev/orientacion-real') return <Suspense fallback={null}><DevOrientacionRealPage /></Suspense>
  if (hash === ORIENTACION_HASH) {
    if (!gateway || !inicio) return <SinSesion onEmpezar={empezarDeNuevo} />
    return (
      <Suspense fallback={null}>
        <OrientationPage gateway={gateway} modo={inicio.modo} codigosRetorno={false} onSalir={() => { setInicio(null); navigate('#inicio') }} />
      </Suspense>
    )
  }
  // Sin gateway de producción (VITE_API_BASE_URL ausente o inválida) no se pasa `onComplete`: el CTA final queda deshabilitado.
  const onComplete = gateway ? (nuevo: InicioOrientacion) => { setInicio(nuevo); navigate(ORIENTACION_HASH) } : undefined
  if (isOnboardingHash(hash)) return <OnboardingPage onComplete={onComplete} />
  // El CTA de la Landing reinicia la experiencia: borra el avance previo.
  return <LandingPage onStart={empezarDeNuevo} />
}
