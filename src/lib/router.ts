import { useEffect, useState } from 'react'

export function normalizeRoute(hash: string): string {
  const raw = hash.replace(/^#/, '') || '/'
  return raw.startsWith('/') ? raw : `/${raw}`
}

export function useRoute(): string {
  const [route, setRoute] = useState(() => normalizeRoute(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(normalizeRoute(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function go(path: string): void {
  const next = path.startsWith('#') ? path : `#${path}`
  if (window.location.hash !== next) window.location.hash = next
}
