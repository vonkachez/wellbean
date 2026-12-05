import type { DietId } from '../data/diets'
import { lessonAllowed } from '../data/diets'
import { eatingStyleContext } from '../data/eatingStyle'
import { LESSON_ORDER, matchTopicId, offlineLesson } from '../data/lessons'
import type { Lesson, Profile, Question, Settings } from '../types'
import { generateLesson, type LessonContext, type LessonDraft } from './ai'
import type { Targets } from './budget'
import { daysBetween } from './dates'

export type TopicChoice = {
  topicId: string | null
  customTopic: string | null
  why: string
}

export function chooseTopic(input: {
  daysOnPlan: number
  requested: string | null
  questions: Question[]
  lessons: Lesson[]
  nudgeId: string | null
  today: string
  diet: DietId
}): TopicChoice {
  const order = LESSON_ORDER.filter((id) => lessonAllowed(id, input.diet))
  const recentIds = new Set(
    input.lessons
      .filter((lesson) => daysBetween(lesson.date, input.today) <= 6 && daysBetween(lesson.date, input.today) >= 0)
      .map((lesson) => lesson.topicId)
      .filter((id): id is string => !!id),
  )
  if (input.requested && input.requested.trim()) {
    const custom = input.requested.trim()
    const topicId = matchTopicId(custom)
    return {
      topicId,
      customTopic: custom,
      why: `You asked for this yesterday: "${custom}".`,
    }
  }
  const recentQuestions = input.questions
    .filter((question) => daysBetween(question.date, input.today) > 0 && daysBetween(question.date, input.today) <= 3)
    .slice()
    .reverse()
  for (const question of recentQuestions) {
    const topicId = matchTopicId(question.text)
    if (topicId && !recentIds.has(topicId)) {
      return { topicId, customTopic: null, why: `You asked "${question.text}" and that question is still the useful one.` }
    }
  }
  const nudgeMap: Record<string, string> = {
    sodium: 'electrolytes',
    symptoms: 'electrolytes',
    'keto-flu': 'electrolytes',
    protein: 'protein',
    fiber: 'fiber',
    water: 'water-sleep',
  }
  if (input.nudgeId && nudgeMap[input.nudgeId] && !recentIds.has(nudgeMap[input.nudgeId])) {
    return {
      topicId: nudgeMap[input.nudgeId] ?? null,
      customTopic: null,
      why: 'Today\'s nudge pointed here, so the lesson stays on the same problem.',
    }
  }
  if (lessonAllowed('electrolytes', input.diet) && input.daysOnPlan <= 7 && !input.lessons.some((lesson) => lesson.topicId === 'electrolytes')) {
    return { topicId: 'electrolytes', customTopic: null, why: `You are on day ${input.daysOnPlan}. Salt and water matter more on this preset.` }
  }
  const unread = order.find((id) => !input.lessons.some((lesson) => lesson.topicId === id))
  if (unread) return { topicId: unread, customTopic: null, why: 'You have not opened this one yet.' }
  const oldest = order.find((id) => !recentIds.has(id)) ?? order[0] ?? 'how-budget-works'
  return { topicId: oldest, customTopic: null, why: 'It has been a few days since this came up, and the numbers still depend on it.' }
}

export function lessonFromOffline(date: string, choice: TopicChoice): Lesson {
  const offline = offlineLesson(choice.topicId ?? 'how-budget-works')
  const topic = choice.customTopic && !choice.topicId ? choice.customTopic : offline.topic
  const why = choice.customTopic && !choice.topicId
    ? `${choice.why} There is no saved essay under that exact title, so this is the nearest offline lesson.`
    : choice.why || offline.defaultWhy
  return {
    id: date,
    date,
    topicId: offline.id,
    topic,
    why,
    body: offline.body,
    tldr: offline.tldr,
    source: 'offline',
    read: false,
    favorite: false,
    requestedNext: '',
  }
}

function applyDraft(date: string, choice: TopicChoice, draft: LessonDraft, source: Lesson['source']): Lesson {
  return {
    id: date,
    date,
    topicId: choice.topicId,
    topic: draft.topic,
    why: draft.why,
    body: draft.body,
    tldr: draft.tldr,
    source,
    read: false,
    favorite: false,
    requestedNext: '',
  }
}

const inflight = new Map<string, Promise<Lesson>>()

export function ensureLesson(date: string, factory: () => Promise<Lesson>): Promise<Lesson> {
  const existing = inflight.get(date)
  if (existing) return existing
  const pending = factory().finally(() => inflight.delete(date))
  inflight.set(date, pending)
  return pending
}

export async function buildLesson(input: {
  date: string
  settings: Settings
  choice: TopicChoice
  context: LessonContext
}): Promise<Lesson> {
  const ai = await generateLesson(input.settings, input.context)
  if (ai) return applyDraft(input.date, input.choice, ai.lesson, ai.source)
  return lessonFromOffline(input.date, input.choice)
}

export function lessonContext(input: {
  date: string
  profile: Profile
  daysOnPlan: number
  target: Targets
  choice: TopicChoice
  recentDays: LessonContext['recent_days']
  questions: string[]
  nudges: string[]
  seen: string[]
  symptoms: string[]
}): LessonContext {
  return {
    schema_version: '1.0',
    kind: 'lesson',
    date: input.date,
    requested_topic: input.choice.customTopic,
    suggested_topic_id: input.choice.topicId,
    why_hint: input.choice.why,
    profile: {
      sex: input.profile.sex,
      age: input.profile.age,
      height_cm: Math.round(input.profile.heightCm),
      weight_kg: Math.round(input.profile.weightKg * 10) / 10,
      goal_weight_kg: Math.round(input.profile.goalWeightKg * 10) / 10,
      activity: input.profile.activity,
      net_carb_cap_g: input.profile.netCarbCap,
      days_on_plan: input.daysOnPlan,
    },
    budget: {
      calories: input.target.kcal,
      protein_g: input.target.proteinG,
      fat_g: input.target.fatG,
      net_carb_g: input.target.netCarbG,
      sodium_mg: input.target.sodiumMg,
      potassium_mg: input.target.potassiumMg,
      magnesium_mg: input.target.magnesiumMg,
      fiber_g: input.target.fiberG,
    },
    recent_days: input.recentDays,
    recent_questions: input.questions,
    recent_nudges: input.nudges,
    lessons_already_seen: input.seen,
    symptoms: input.symptoms,
    ...eatingStyleContext(input.profile),
  }
}
