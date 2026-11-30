import { lazy, Suspense, useEffect, useState } from 'react'
import { LandingPage } from '@/features/landing/LandingPage'

// El catálogo del Design System solo existe en desarrollo (#catalogo); no entra en el build de producción.
const CatalogPage = import.meta.env.DEV ? lazy(() => import('@/shared/catalog/CatalogPage')) : null

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const update = () => setHash(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  if (CatalogPage && hash === '#catalogo') return <Suspense fallback={null}><CatalogPage /></Suspense>
  return <LandingPage />
}
