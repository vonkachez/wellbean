import { closeDatabase } from '../state/db'

export const APP_DATABASE = 'wellbean'
export const REMINDER_SYNC_TAG = 'wellbean-reminders'
export const WIPE_NOTE_KEY = 'wellbean-wipe-note'
export const WIPE_STEP_TIMEOUT_MS = 2000

export type WipeFailure = { step: string; reason: string }

export function wipeFailureMessage(failures: WipeFailure[]): string {
  const steps = [...new Set(failures.map((failure) => failure.step))]
  return `Couldn't clear: ${steps.join(', ')}.`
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
  clearObjectStores: () => Promise<void>
  databaseNames: () => Promise<string[]>
  deleteDatabase: (name: string) => Promise<void>
  clearLocalStorage: () => void
  clearSessionStorage: () => void
  cacheKeys: () => Promise<string[]>
  deleteCache: (name: string) => Promise<boolean>
  registrations: () => Promise<ServiceRegistration[]>
  rememberFailures?: (message: string) => void
  reload: () => void
  stepTimeoutMs?: number
}

function attempt<T>(label: string, task: () => Promise<T> | T, ms: number, failures: WipeFailure[], fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false
    const finish = (value: T) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const fail = (reason: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      failures.push({ step: label, reason })
      resolve(fallback)
    }
    const timer = setTimeout(() => fail('timed out'), ms)
    Promise.resolve()
      .then(task)
      .then((value) => finish(value))
      .catch((error: unknown) => fail(error instanceof Error ? error.message : 'failed'))
  })
}

export async function eraseDeviceData(env: WipeEnv): Promise<WipeFailure[]> {
  const ms = env.stepTimeoutMs ?? WIPE_STEP_TIMEOUT_MS
  const failures: WipeFailure[] = []
  const run = <T>(label: string, task: () => Promise<T> | T, fallback: T) => attempt(label, task, ms, failures, fallback)

  await run('database connection', () => env.closeAppDatabase(), undefined)
  const registrations = await run('service worker', () => env.registrations(), [])
  for (const registration of registrations) {
    await run('push subscription', () => registration.unsubscribePush(), undefined)
    await run('notifications', () => registration.closeNotifications(), undefined)
    await run('scheduled reminders', () => registration.cancelScheduledSync(), undefined)
  }
  const caches = await run('cache list', () => env.cacheKeys(), [])
  for (const key of caches) {
    await run(`cache ${key}`, () => env.deleteCache(key), false)
  }
  for (const registration of registrations) {
    await run('service worker', () => registration.unregister(), false)
  }
  await run('stored data', () => env.clearObjectStores(), undefined)
  const names = await run('database list', () => env.databaseNames(), [])
  for (const name of appDatabaseNames(names)) {
    await run(`database ${name}`, () => env.deleteDatabase(name), undefined)
  }
  await run('local storage', () => env.clearLocalStorage(), undefined)
  await run('session storage', () => env.clearSessionStorage(), undefined)
  if (failures.length && env.rememberFailures) {
    try {
      env.rememberFailures(wipeFailureMessage(failures))
    } catch {
      // The reload still happens. A note that cannot be saved is not a reason to stay here.
    }
  }
  try {
    env.reload()
  } catch {
    failures.push({ step: 'reload', reason: 'failed' })
  }
  return failures
}

type PeriodicRegistration = ServiceWorkerRegistration & {
  periodicSync?: { unregister: (tag: string) => Promise<void> }
}

export function appBaseHref(): string {
  const url = new URL(import.meta.env.BASE_URL, window.location.href)
  url.hash = ''
  url.search = ''
  return url.href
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
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest
    try {
      request = indexedDB.deleteDatabase(name)
    } catch (error) {
      reject(error instanceof Error ? error : new Error('failed'))
      return
    }
    request.onsuccess = () => resolve()
    request.onerror = () => resolve()
    request.onblocked = () => resolve()
  })
}

function clearNamedStores(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest
    try {
      request = indexedDB.open(name)
    } catch (error) {
      reject(error instanceof Error ? error : new Error('failed'))
      return
    }
    const giveUp = (reason: string) => {
      try {
        request.result?.close()
      } catch {
        // The connection may never have opened.
      }
      reject(new Error(reason))
    }
    request.onerror = () => giveUp('failed')
    request.onblocked = () => giveUp('blocked')
    request.onsuccess = () => {
      const db = request.result
      const names = [...db.objectStoreNames]
      if (names.length === 0) {
        db.close()
        resolve()
        return
      }
      try {
        const tx = db.transaction(names, 'readwrite')
        for (const store of names) tx.objectStore(store).clear()
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onerror = () => {
          db.close()
          resolve()
        }
        tx.onabort = () => {
          db.close()
          resolve()
        }
      } catch (error) {
        db.close()
        reject(error instanceof Error ? error : new Error('failed'))
      }
    }
  })
}

export function createBrowserWipeEnv(): WipeEnv {
  return {
    closeAppDatabase: () => closeDatabase(),
    clearObjectStores: () => clearNamedStores(APP_DATABASE),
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
    rememberFailures(message) {
      sessionStorage.setItem(WIPE_NOTE_KEY, message)
    },
    reload() {
      window.location.replace(appBaseHref())
    },
  }
}
