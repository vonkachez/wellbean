import { parseActivity } from './activity'
import { protectedPhrases } from '../data/foods'

export type Intent = 'food' | 'activity' | 'ask' | 'plan'

export function classifyIntent(text: string): Intent {
  const t = text.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!t) return 'food'
  if (/^(i have eaten|i ate|i just ate|i had|i just had)\b/.test(t)) return 'food'
  if (/\b(what can i (make|cook)|make with|cook with|plan dinner|plan lunch|plan breakfast|what should i cook)\b/.test(t)) return 'plan'
  if (/^(i have|i've got|ive got|we have)\b/.test(t) && (t.includes(',') || /\band\b/.test(t))) return 'plan'
  if (/[?]/.test(t) || /^(how|what|why|when|where|can i|should i|could i|do i|am i|is there|will i)\b/.test(t)) return 'ask'
  const activity = parseActivity(t)
  if (activity && !activity.assumedDuration && !/\b(ate|eaten|eggs|salad)\b/.test(t)) return 'activity'
  return 'food'
}

export function splitClauses(text: string): string[] {
  let working = text.trim().replace(/[ \t]+/g, ' ').replace(/\s*\n+\s*/g, '\n')
  const masks: string[] = []
  for (const phrase of protectedPhrases()) {
    const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig')
    working = working.replace(re, (match) => {
      const token = `__P${masks.length}__`
      masks.push(match)
      return token
    })
  }
  const parts = working
    .split(/\n+|,\s*|\s+with\s+|\s+plus\s+|\s+and\s+|\s+then\s+|\s+fried in\s+|\s+cooked in\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => masks.reduce((acc, phrase, index) => acc.replace(`__P${index}__`, phrase), part))
  return parts.length ? parts : [text.trim()]
}

export function extractList(text: string): string[] {
  const cleaned = text
    .replace(/^(i have|i've got|ive got|we have|what can i make with|what can i cook with|make with|cook with)\s+/i, '')
    .replace(/[?]/g, '')
  return splitClauses(cleaned)
    .map((part) => part.replace(/^(some|a|an|the)\s+/i, '').trim())
    .filter((part) => part.length > 1)
}

const ASK_STOP = new Set([
  'how', 'much', 'many', 'can', 'i', 'have', 'should', 'eat', 'of', 'a', 'an', 'the', 'left', 'today', 'my', 'is',
  'there', 'room', 'for', 'some', 'any', 'could', 'do', 'what', 'whats', 'about', 'still', 'fit', 'fits', 'me',
])

export function foodQueryFromAsk(text: string): string | null {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !ASK_STOP.has(word))
  const query = words.join(' ').trim()
  return query.length > 1 ? query : null
}
