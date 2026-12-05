import type { ReminderId, Settings } from '../types'
import { minutesOfDay, todayKey } from './dates'

export type NudgeNote = { date: string; title: string; body: string }

const WINDOW_MINUTES = 90

export function inQuietHours(now: Date, start: string, end: string): boolean {
  const mins = now.getHours() * 60 + now.getMinutes()
  const from = minutesOfDay(start)
  const to = minutesOfDay(end)
  if (from === to) return false
  if (from < to) return mins >= from && mins < to
  return mins >= from || mins < to
}

export function dueReminders(now: Date, settings: Settings, fired: Set<string>, nudge: NudgeNote | null): ReminderId[] {
  if (!settings.notificationsEnabled) return []
  if (inQuietHours(now, settings.quietStart, settings.quietEnd)) return []
  const today = todayKey(now)
  const nowM = now.getHours() * 60 + now.getMinutes()
  const due: ReminderId[] = []
  for (const id of Object.keys(settings.reminders) as ReminderId[]) {
    const reminder = settings.reminders[id]
    if (!reminder?.enabled) continue
    if (id === 'weighIn' && settings.hidden.weight) continue
    if (id === 'electrolytes' && settings.hidden.electrolytes) continue
    if (id === 'lesson' && settings.hidden.lessons) continue
    if (id === 'water' && settings.hidden.water) continue
    if (id === 'nudges' && (!nudge || nudge.date !== today)) continue
    if (fired.has(id)) continue
    const scheduled = minutesOfDay(reminder.time)
    const late = nowM - scheduled
    if (late >= 0 && late <= WINDOW_MINUTES) due.push(id)
  }
  return due
}

export function reminderCopy(id: ReminderId, nudge: NudgeNote | null): { title: string; body: string } | null {
  switch (id) {
    case 'weighIn':
      return { title: 'Weigh-in', body: 'Same time of day is enough.' }
    case 'meal':
      return { title: 'Midday log', body: 'One sentence is enough if lunch is not logged yet.' }
    case 'breakfast':
      return { title: 'Breakfast', body: 'Log it when you are ready.' }
    case 'dinner':
      return { title: 'Dinner', body: 'Log it when you are ready.' }
    case 'electrolytes':
      return { title: 'Electrolytes', body: 'A cup of broth, or a pinch of salt in water, covers a lot of sodium.' }
    case 'lesson':
      return { title: "Today's lesson", body: 'A short read is on the home screen.' }
    case 'water':
      return { title: 'Water', body: 'A glass now counts.' }
    case 'nudges':
      return nudge ? { title: nudge.title, body: nudge.body } : null
    default:
      return null
  }
}
