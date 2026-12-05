type Listener = (ready: boolean) => void

let refreshReady = false
let updater: ((reloadPage?: boolean) => Promise<void>) | null = null
const listeners = new Set<Listener>()

export function setPwaUpdater(update: (reloadPage?: boolean) => Promise<void>): void {
  updater = update
}

export function markNeedRefresh(): void {
  refreshReady = true
  listeners.forEach((listener) => listener(true))
}

export function subscribeRefresh(listener: Listener): () => void {
  listeners.add(listener)
  listener(refreshReady)
  return () => listeners.delete(listener)
}

export function applyUpdate(): Promise<void> {
  return updater?.(true) ?? Promise.resolve()
}
