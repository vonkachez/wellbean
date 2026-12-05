import { closeDatabase } from '../state/db'

export const WIPE_PHRASE = 'DELETE'
export const APP_DATABASE = 'wellbean'
export const REMINDER_SYNC_TAG = 'wellbean-reminders'

export function wipePhraseAccepted(phrase: string): boolean {
  return phrase === WIPE_PHRASE
}

/** IndexedDB is per origin. On github.io that origin is shared, so only this app's databases go. */
export function appDatabaseNames(names: string[]): string[] {
  const found = new Set<string>([APP_DATABASE])
  for (const name of names) {
    if (name === APP_DATABASE || name.startsWith(`${APP_DATABASE}-`)) found.add(name)
  }
  return [...found]
}

export type ServiceRegistration = {
  unsubscribePush: () => Promise<void>
  closeNotifications: () => Promise<void>
  cancelScheduledSync: () => Promise<void>
  unregister: () => Promise<boolean>
}

export type WipeEnv = {
  closeAppDatabase: () => Promise<void>
  databaseNames: () => Promise<string[]>
  deleteDatabase: (name: string) => Promise<void>
  clearLocalStorage: () => void
  clearSessionStorage: () => void
  cacheKeys: () => Promise<string[]>
  deleteCache: (name: string) => Promise<boolean>
  registrations: () => Promise<ServiceRegistration[]>
  reload: () => void
}

export async function eraseDeviceData(env: WipeEnv): Promise<void> {
  await env.closeAppDatabase()
  const registrations = await env.registrations()
  for (const registration of registrations) {
    await registration.unsubscribePush()
    await registration.closeNotifications()
    await registration.cancelScheduledSync()
  }
  for (const key of await env.cacheKeys()) {
    await env.deleteCache(key)
  }
  for (const registration of registrations) {
    await registration.unregister()
  }
  for (const name of appDatabaseNames(await env.databaseNames())) {
    await env.deleteDatabase(name)
  }
  env.clearLocalStorage()
  env.clearSessionStorage()
  env.reload()
}

type PeriodicRegistration = ServiceWorkerRegistration & {
  periodicSync?: { unregister: (tag: string) => Promise<void> }
}

function appScopePrefix(): string {
  const base = new URL(import.meta.env.BASE_URL, window.location.href)
  const path = base.pathname.endsWith('/') ? base.pathname : `${base.pathname}/`
  return `${base.origin}${path}`
}

function belongsToApp(scope: string): boolean {
  return scope === appScopePrefix() || scope.startsWith(appScopePrefix())
}

async function toRegistration(registration: ServiceWorkerRegistration): Promise<ServiceRegistration> {
  const periodic = registration as PeriodicRegistration
  return {
    async unsubscribePush() {
      const subscription = await registration.pushManager.getSubscription()
      await subscription?.unsubscribe()
    },
    async closeNotifications() {
      const notes = await registration.getNotifications()
      for (const note of notes) note.close()
    },
    async cancelScheduledSync() {
      await periodic.periodicSync?.unregister(REMINDER_SYNC_TAG)
    },
    unregister: () => registration.unregister(),
  }
}

function deleteNamedDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(name)
    const timer = window.setTimeout(resolve, 1500)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    request.onsuccess = done
    request.onerror = done
    request.onblocked = () => {
      // Another tab may still hold the database. Reload anyway after the timeout.
    }
  })
}

export function createBrowserWipeEnv(): WipeEnv {
  return {
    closeAppDatabase: () => closeDatabase(),
    async databaseNames() {
      if (!indexedDB.databases) return []
      const rows = await indexedDB.databases()
      return rows.flatMap((row) => (row.name ? [row.name] : []))
    },
    deleteDatabase: deleteNamedDatabase,
    clearLocalStorage() {
      localStorage.clear()
    },
    clearSessionStorage() {
      sessionStorage.clear()
    },
    async cacheKeys() {
      if (!('caches' in window)) return []
      return caches.keys()
    },
    async deleteCache(name) {
      if (!('caches' in window)) return false
      return caches.delete(name)
    },
    async registrations() {
      if (!('serviceWorker' in navigator)) return []
      const all = await navigator.serviceWorker.getRegistrations()
      const ours = all.filter((registration) => belongsToApp(registration.scope))
      return Promise.all(ours.map((registration) => toRegistration(registration)))
    },
    reload() {
      window.location.reload()
    },
  }
}
