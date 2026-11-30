import { useEffect, useState } from 'react'

/** Navegación por hash: push/replace con estado opcional y notificación a los oyentes de `hashchange`. */
export function navigate(hash: string, { replace = false, state = null }: { replace?: boolean; state?: unknown } = {}) {
  const url = window.location.pathname + window.location.search + hash
  if (replace) window.history.replaceState(state, '', url)
  else window.history.pushState(state, '', url)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const update = () => setHash(window.location.hash)
    window.addEventListener('hashchange', update)
    window.addEventListener('popstate', update)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  return hash
}
