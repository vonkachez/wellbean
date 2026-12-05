import { parseActivity, type ActivityDraft } from './activity'
import { classifyIntent, extractList, foodQueryFromAsk, splitClauses } from './intent'
import { parseClause, parseMealText, type DraftItem } from './parseFood'

export type Resolution =
  | { kind: 'food'; items: DraftItem[] }
  | { kind: 'activity'; activities: ActivityDraft[] }
  | { kind: 'ask'; question: string; foodQuery: string | null }
  | { kind: 'plan'; queries: string[] }
  | { kind: 'mixed'; activities: ActivityDraft[]; items: DraftItem[] }

export function resolveLocal(text: string): Resolution {
  const intent = classifyIntent(text)
  if (intent === 'ask') return { kind: 'ask', question: text.trim(), foodQuery: foodQueryFromAsk(text) }
  if (intent === 'plan') return { kind: 'plan', queries: extractList(text) }
  const clauses = splitClauses(text)
  const activities: ActivityDraft[] = []
  const items: DraftItem[] = []
  clauses.forEach((clause, index) => {
    const activity = parseActivity(clause)
    const foodish = /\b(ate|eaten|egg|eggs|salad|coffee|cheese|avocado)\b/i.test(clause)
    if (activity && !foodish && (!activity.assumedDuration || clauses.length === 1)) {
      activities.push(activity)
      return
    }
    const cleaned = clause.replace(/^(i\s+)?(just\s+)?(ate|eaten|had)\s+/i, '').trim()
    if (cleaned) items.push(parseClause(cleaned, `c${index}`))
  })
  if (activities.length && items.length) return { kind: 'mixed', activities, items }
  if (activities.length) return { kind: 'activity', activities }
  return { kind: 'food', items: items.length ? items : parseMealText(text) }
}
