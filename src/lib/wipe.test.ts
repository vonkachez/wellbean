import { describe, expect, it } from 'vitest'
import { defaultCapFor } from '../data/diets'
import { NET_CARB_GOAL_HELP, NET_CARB_GOAL_LABEL, netCarbSliderRange, rangeTickLeft } from './netCarbGoal'
import { appDatabaseNames, eraseDeviceData, wipeFailureMessage, type ServiceRegistration, type WipeEnv, type WipeFailure } from './wipe'

function registration(log: string[]): ServiceRegistration {
  return {
    unsubscribePush: async () => {
      log.push('unsubscribe')
    },
    closeNotifications: async () => {
      log.push('notifications')
    },
    cancelScheduledSync: async () => {
      log.push('sync')
    },
    unregister: async () => {
      log.push('unregister')
      return true
    },
  }
}

function env(log: string[], overrides: Partial<WipeEnv> = {}): WipeEnv {
  return {
    closeAppDatabase: async () => {
      log.push('close')
    },
    clearObjectStores: async () => {
      log.push('stores')
    },
    databaseNames: async () => ['wellbean', 'other-site'],
    deleteDatabase: async (name) => {
      log.push(`db:${name}`)
    },
    clearLocalStorage: () => {
      log.push('local')
    },
    clearSessionStorage: () => {
      log.push('session')
    },
    cacheKeys: async () => ['workbox-precache'],
    deleteCache: async (name) => {
      log.push(`cache:${name}`)
      return true
    },
    registrations: async () => [registration(log)],
    reload: () => {
      log.push('reload')
    },
    stepTimeoutMs: 50,
    ...overrides,
  }
}

describe('delete all data', () => {
  it('clears stores before deleting the database, then reloads', async () => {
    const log: string[] = []
    const failures = await eraseDeviceData(env(log))
    expect(failures).toEqual([])
    expect(log).toEqual(['close', 'unsubscribe', 'notifications', 'sync', 'cache:workbox-precache', 'unregister', 'stores', 'db:wellbean', 'local', 'session', 'reload'])
    expect(log.indexOf('stores')).toBeLessThan(log.indexOf('db:wellbean'))
    expect(log.at(-1)).toBe('reload')
  })

  it('still deletes the app database when the browser cannot list databases', () => {
    expect(appDatabaseNames([])).toEqual(['wellbean'])
    expect(appDatabaseNames(['wellbean-beta', 'notes'])).toEqual(['wellbean', 'wellbean-beta'])
  })

  it('reloads when a step hangs and records what timed out', async () => {
    const log: string[] = []
    let note = ''
    const failures = await eraseDeviceData(
      env(log, {
        deleteDatabase: () => new Promise(() => {}),
        rememberFailures: (message) => {
          note = message
        },
        stepTimeoutMs: 30,
      }),
    )
    expect(log).toContain('stores')
    expect(log).toContain('reload')
    expect(failures.map((failure) => failure.step)).toContain('database wellbean')
    expect(note).toBe('Couldn\'t clear: database wellbean.')
  })

  it('keeps going when push and caches throw', async () => {
    const log: string[] = []
    const failures = await eraseDeviceData(
      env(log, {
        registrations: async () => [
          {
            ...registration(log),
            unsubscribePush: async () => {
              throw new Error('push blocked')
            },
          },
        ],
        deleteCache: async () => {
          throw new Error('cache blocked')
        },
      }),
    )
    expect(failures.map((failure: WipeFailure) => failure.step)).toEqual(['push subscription', 'cache workbox-precache'])
    expect(log.at(-1)).toBe('reload')
    expect(wipeFailureMessage(failures)).toBe("Couldn't clear: push subscription, cache workbox-precache.")
  })
})

describe('net carb goal', () => {
  it('uses the owner label and goal wording', () => {
    expect(NET_CARB_GOAL_LABEL).toBe('Net carb goal')
    expect(NET_CARB_GOAL_HELP).toBe(
      'Net carbs = total carbs minus fiber. This is your daily goal to stay at or under. Keto: 20 g is the classic start (20-30 g works for most). Low-carb: 50-100 g.',
    )
  })

  it('keeps keto at 20 g and low-carb at 75 g, with a recommended tick at 20 g for keto', () => {
    expect(defaultCapFor('keto')).toBe(20)
    expect(defaultCapFor('low-carb')).toBe(75)
    expect(netCarbSliderRange('keto')).toEqual({ min: 10, max: 50, recommended: 20 })
    expect(netCarbSliderRange('low-carb').recommended).toBeNull()
    expect(rangeTickLeft(10, 50, 20, 16)).toBe('calc(25% + 4px)')
  })
})
