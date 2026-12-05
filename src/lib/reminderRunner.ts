import type { NudgeNote } from './reminders'
import { dueReminders, reminderCopy } from './reminders'
import { todayKey } from './dates'
import type { Settings } from '../types'
import { openDatabase } from '../state/db'

export async function runReminderCheck(notify: (title: string, body: string, tag: string) => Promise<void>): Promise<void> {
  const db = await openDatabase()
  const settings = (await db.get('kv', 'settings')) as Settings | undefined
  if (!settings?.notificationsEnabled) return
  const nudge = (await db.get('kv', 'todayNudge')) as NudgeNote | null
  const today = todayKey()
  const fired = new Set<string>()
  let cursor = await db.transaction('kv').store.openCursor()
  while (cursor) {
    const key = String(cursor.key)
    if (key.startsWith(`fired:${today}:`)) fired.add(key.slice(`fired:${today}:`.length))
    cursor = await cursor.continue()
  }
  for (const id of dueReminders(new Date(), settings, fired, nudge)) {
    const copy = reminderCopy(id, nudge)
    if (!copy) continue
    const claim = `fired:${today}:${id}`
    if (await db.get('kv', claim)) continue
    await db.put('kv', Date.now(), claim)
    await notify(copy.title, copy.body, `wellbean-${id}-${today}`)
  }
}
