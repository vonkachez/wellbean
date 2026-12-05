import { openDB, type IDBPDatabase } from 'idb'

const LISTS = ['meals', 'activities', 'weighIns', 'measurements', 'wellness', 'fridge', 'favorites', 'lessons', 'questions', 'chat', 'quickChat', 'learnedFoods', 'outbox'] as const

let promise: Promise<IDBPDatabase> | null = null

export function openDatabase(): Promise<IDBPDatabase> {
  if (!promise) {
    promise = openDB('wellbean', 3, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
        for (const name of LISTS) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' })
        }
      },
    })
  }
  return promise
}

export async function closeDatabase(): Promise<void> {
  if (!promise) return
  const db = await promise
  db.close()
  promise = null
}

export async function readAll<T>(store: (typeof LISTS)[number]): Promise<T[]> {
  const db = await openDatabase()
  return (await db.getAll(store)) as T[]
}
