import { describe, expect, it } from 'vitest'
import { defaultCapFor } from '../data/diets'
import { NET_CARB_GOAL_HELP, NET_CARB_GOAL_LABEL, netCarbSliderRange, rangeTickLeft } from './netCarbGoal'
import { appDatabaseNames, eraseDeviceData, wipePhraseAccepted, type ServiceRegistration, type WipeEnv } from './wipe'

describe('delete all data', () => {
  it('enables the final button only when the typed phrase is DELETE', () => {
    expect(wipePhraseAccepted('DELETE')).toBe(true)
    expect(wipePhraseAccepted('delete')).toBe(false)
    expect(wipePhraseAccepted(' DELETE')).toBe(false)
    expect(wipePhraseAccepted('DELETE ')).toBe(false)
  })

  it('clears this app, push, notifications, and every cache, then reloads', async () => {
    const log: string[] = []
    const deleted: string[] = []
    const cachesDeleted: string[] = []
    const registration: ServiceRegistration = {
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
    const env: WipeEnv = {
      closeAppDatabase: async () => {
        log.push('close')
      },
      databaseNames: async () => ['wellbean', 'other-site'],
      deleteDatabase: async (name) => {
        deleted.push(name)
        log.push(`db:${name}`)
      },
      clearLocalStorage: () => {
        log.push('local')
      },
      clearSessionStorage: () => {
        log.push('session')
      },
      cacheKeys: async () => ['workbox-precache', 'pages'],
      deleteCache: async (name) => {
        cachesDeleted.push(name)
        log.push(`cache:${name}`)
        return true
      },
      registrations: async () => [registration],
      reload: () => {
        log.push('reload')
      },
    }
    await eraseDeviceData(env)
    expect(deleted).toEqual(['wellbean'])
    expect(cachesDeleted).toEqual(['workbox-precache', 'pages'])
    expect(log).toEqual(['close', 'unsubscribe', 'notifications', 'sync', 'cache:workbox-precache', 'cache:pages', 'unregister', 'db:wellbean', 'local', 'session', 'reload'])
  })

  it('still deletes the app database when the browser cannot list databases', () => {
    expect(appDatabaseNames([])).toEqual(['wellbean'])
    expect(appDatabaseNames(['wellbean-beta', 'notes'])).toEqual(['wellbean', 'wellbean-beta'])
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
