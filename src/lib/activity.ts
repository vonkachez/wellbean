import { activityKcal } from './budget'

export type ActivityDraft = {
  text: string
  label: string
  met: number
  minutes: number
  assumedDuration: boolean
}

type MetEntry = { phrases: string[]; met: number; label: string; speedKmh?: number }

const METS: MetEntry[] = [
  { phrases: ['brisk walk', 'walked briskly', 'power walk'], met: 5, label: 'Brisk walk', speedKmh: 6.4 },
  { phrases: ['walked', 'walking', 'walk'], met: 3.5, label: 'Walk', speedKmh: 5 },
  { phrases: ['ran', 'running', 'run', 'jogged', 'jogging', 'jog'], met: 8.3, label: 'Run', speedKmh: 10 },
  { phrases: ['hiked', 'hiking', 'hike'], met: 6, label: 'Hike', speedKmh: 4 },
  { phrases: ['cycled', 'cycling', 'biked', 'biking', 'bike'], met: 6.8, label: 'Bike', speedKmh: 16 },
  { phrases: ['swam', 'swimming', 'swim'], met: 6, label: 'Swim' },
  { phrases: ['cleaned house', 'cleaning house', 'housework', 'cleaned', 'cleaning'], met: 3.3, label: 'Housework' },
  { phrases: ['vacuumed', 'vacuuming', 'vacuum'], met: 3.5, label: 'Vacuuming' },
  { phrases: ['mopped', 'mopping', 'mop'], met: 3.5, label: 'Mopping' },
  { phrases: ['gardened', 'gardening', 'yard work'], met: 3.8, label: 'Gardening' },
  { phrases: ['shoveled', 'shoveling', 'shovel'], met: 6, label: 'Shoveling' },
  { phrases: ['lifted weights', 'weight lifting', 'weightlifting', 'lifted', 'weights', 'strength'], met: 5, label: 'Weights' },
  { phrases: ['yoga'], met: 2.5, label: 'Yoga' },
  { phrases: ['pilates'], met: 3, label: 'Pilates' },
  { phrases: ['hiit', 'intervals', 'interval'], met: 8, label: 'Intervals' },
  { phrases: ['elliptical'], met: 5, label: 'Elliptical' },
  { phrases: ['rowed', 'rowing', 'row'], met: 7, label: 'Rowing' },
  { phrases: ['danced', 'dancing', 'dance'], met: 5, label: 'Dancing' },
  { phrases: ['stairs', 'stair'], met: 8, label: 'Stairs' },
  { phrases: ['stretched', 'stretching', 'stretch'], met: 2.3, label: 'Stretching' },
  { phrases: ['soccer'], met: 7, label: 'Soccer' },
  { phrases: ['basketball'], met: 6.5, label: 'Basketball' },
  { phrases: ['tennis'], met: 7.3, label: 'Tennis' },
  { phrases: ['laundry'], met: 2.3, label: 'Laundry' },
  { phrases: ['cooked', 'cooking', 'cook'], met: 2.5, label: 'Cooking' },
]

const PHRASES = METS.flatMap((entry) => entry.phrases.map((phrase) => ({ phrase, entry }))).sort(
  (a, b) => b.phrase.length - a.phrase.length,
)

export function parseDurationMinutes(text: string): number | null {
  const t = text.toLowerCase()
  if (/\b(an|a) half hour\b|\bhalf an hour\b|\b1\/2 hour\b/.test(t)) return 30
  if (/\b(an|one|a) hour\b/.test(t)) return 60
  const match = t.match(/(\d+(?:\.\d+)?)\s*(hours|hour|hrs|hr|h|minutes|minute|mins|min)\b/)
  if (!match) return null
  const n = Number(match[1])
  if (!Number.isFinite(n) || n <= 0) return null
  return match[2].startsWith('h') ? n * 60 : n
}

export function parseDistanceKm(text: string): number | null {
  const t = text.toLowerCase()
  const km = t.match(/(\d+(?:\.\d+)?)\s*(km|kilometers|kilometres)\b/)
  if (km) return Number(km[1])
  const miles = t.match(/(\d+(?:\.\d+)?)\s*(miles|mile|mi)\b/)
  if (miles) return Number(miles[1]) * 1.60934
  const k = t.match(/\b(\d+(?:\.\d+)?)\s*k\b/)
  if (k) return Number(k[1])
  return null
}

export function parseActivity(text: string): ActivityDraft | null {
  const raw = text.trim()
  const t = raw.toLowerCase().replace(/\s+/g, ' ')
  if (!t) return null
  const found = PHRASES.find((item) => t.includes(item.phrase))
  if (!found) return null
  let minutes = parseDurationMinutes(t)
  let assumed = false
  if (minutes == null) {
    const km = parseDistanceKm(t)
    if (km && found.entry.speedKmh) {
      minutes = (km / found.entry.speedKmh) * 60
    }
  }
  if (minutes == null) {
    minutes = 30
    assumed = true
  }
  minutes = Math.max(5, Math.min(360, Math.round(minutes)))
  return {
    text: raw,
    label: found.entry.label,
    met: found.entry.met,
    minutes,
    assumedDuration: assumed,
  }
}

export function explainActivity(draft: ActivityDraft, weightKg: number): { kcal: number; sentence: string } {
  const kcal = Math.round(activityKcal(draft.met, weightKg, draft.minutes))
  const hours = draft.minutes / 60
  const sentence = assumedText(draft, kcal, hours)
  return { kcal, sentence }
}

function assumedText(draft: ActivityDraft, kcal: number, hours: number): string {
  const time = draft.minutes >= 60 ? `${Math.round(hours * 10) / 10} hr` : `${draft.minutes} min`
  const guess = draft.assumedDuration ? ' Time was not in the sentence, so this uses 30 minutes.' : ''
  return `${draft.label}, ${time}, is about ${kcal} kcal above resting at your weight. Resting calories are already in the day, so only the extra is added. Net carbs stay capped.${guess}`
}
