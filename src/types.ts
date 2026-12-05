import type { DietId } from './data/diets'
import { choiceFromProfile, type EatingStyleBase, type EatingStyleId, type FoodGroupMap } from './data/eatingStyle'
import type { Nutrients } from './lib/nutrients'

export type { DietId, MacroKey } from './data/diets'

export type Sex = 'female' | 'male'
export type Units = 'lb' | 'kg'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very'
export type ThemeChoice = 'system' | 'light' | 'dark'
export type AiProvider = 'none' | 'grok' | 'openai' | 'webhook'
export type FoodSource = 'offline' | 'usda' | 'manual' | 'recipe' | 'ai'

export type HiddenTracker =
  | 'water'
  | 'sleep'
  | 'mood'
  | 'energy'
  | 'symptoms'
  | 'measurements'
  | 'electrolytes'
  | 'fiber'
  | 'lessons'
  | 'weight'
  | 'activity'

export type ReminderId =
  | 'weighIn'
  | 'meal'
  | 'electrolytes'
  | 'lesson'
  | 'water'
  | 'breakfast'
  | 'dinner'
  | 'nudges'

export type Reminder = { enabled: boolean; time: string }

export type Profile = {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  goalWeightKg: number
  units: Units
  activity: ActivityLevel
  diet: DietId
  /** Named eating style, or custom. Separate from the macro preset. */
  eatingStyle: EatingStyleId
  /** Style the custom switches started from. Same as eatingStyle when it is not custom. */
  eatingStyleBase: EatingStyleBase
  /** On/off for each food group. Named styles store the canonical map too. */
  foodGroups: FoodGroupMap
  netCarbCap: number
  customProteinG: number
  customCarbG: number
  customFatG: number
  customFiberG: number
  customSodiumMg: number
  customKcal: number
  startedAt: string
}

export type Settings = {
  theme: ThemeChoice
  usdaKey: string
  aiProvider: AiProvider
  grokApiKey: string
  grokModel: string
  openaiBaseUrl: string
  openaiApiKey: string
  openaiModel: string
  lessonWebhookUrl: string
  coachWebhookUrl: string
  coachWebhookSecret: string
  /** hmac sends X-Hub-Signature-256. bearer sends Authorization. */
  webhookAuth: 'hmac' | 'bearer'
  coachFeedUrl: string
  specialistPrompt: string
  installDismissed: boolean
  ignoreCoachAdjustments: boolean
  vapidPublicKey: string
  pushSubscription: PushSub | null
  notificationsEnabled: boolean
  quietStart: string
  quietEnd: string
  reminders: Record<ReminderId, Reminder>
  hidden: Record<HiddenTracker, boolean>
}

export type PushSub = {
  endpoint: string
  expirationTime: number | null
  keys: { p256dh: string; auth: string }
}

export type LearnedPortion = { label: string; grams: number }

export type LearnedFood = {
  id: string
  name: string
  queries: string[]
  per100: Nutrients
  sugar: number
  netCarbs: number
  densityGPerMl: number | null
  portions: LearnedPortion[]
  unitKind: 'mass' | 'volume' | 'count' | 'serving'
  sanity: { minKcal: number; maxKcal: number }
  confidence: number
  nutritionSource: 'ai' | 'usda' | 'offline'
  updatedAt: string
}

export type MealItem = {
  id: string
  foodId: string | null
  name: string
  grams: number
  per100: Nutrients
  source: FoodSource
}

export type Meal = {
  id: string
  date: string
  time: string
  name: string
  items: MealItem[]
  favoriteId?: string
}

export type Activity = {
  id: string
  date: string
  time: string
  text: string
  label: string
  met: number
  minutes: number
  kcal: number
}

export type WeighIn = { id: string; date: string; kg: number }

export type Measurement = {
  id: string
  date: string
  waistCm?: number
  hipsCm?: number
  chestCm?: number
  neckCm?: number
}

export type Wellness = {
  id: string
  date: string
  waterMl: number
  sleepHours?: number
  mood?: number
  energy?: number
  symptoms: string[]
}

export type FridgeItem = { id: string; foodId: string; name: string; grams: number }

export type Favorite = {
  id: string
  name: string
  items: MealItem[]
  createdAt: string
}

export type Lesson = {
  id: string
  date: string
  topicId: string | null
  topic: string
  why: string
  body: string
  tldr: string[]
  source: 'offline' | 'grok' | 'openai' | 'webhook'
  read: boolean
  favorite: boolean
  requestedNext: string
}

export type Question = { id: string; date: string; text: string; answer: string }

export type CoachAdjustments = {
  calorie_offset?: number
  net_carb_cap_g?: number
  protein_g?: number
  note?: string
}

export type CoachMessage = { id: string; title?: string; body: string }

export type CoachState = {
  fetchedAt: string | null
  messages: CoachMessage[]
  dismissed: string[]
  adjustments: CoachAdjustments | null
  error: string | null
}

export type WeeklyReview = {
  ready: boolean
  reason: string
  loggedDays: number
  spanDays: number
  actualDeltaKg: number | null
  predictedDeltaKg: number | null
  avgIntake: number | null
  impliedExpenditure: number | null
  suggestedOffset: number | null
  offsetDelta: number | null
  suggestions: string[]
  trendStartKg: number | null
  trendEndKg: number | null
}

export type Adaptation = {
  kcalOffset: number
  previousOffset: number
  lastAppliedAt: string | null
  lastReview: WeeklyReview | null
  suppressedUntil: string | null
}

export type EventName =
  | 'meal_logged'
  | 'activity_logged'
  | 'weigh_in'
  | 'daily_summary'
  | 'weekly_review'
  | 'push_subscribed'
  | 'chat_message'
  | 'app_change_request'
  | 'pair'

export type ChatDelivery = 'pending' | 'sent' | 'failed'

export type ChatMessage = {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'status'
  text: string
  createdAt: string
  source: 'local' | 'coach' | 'status'
  delivery?: ChatDelivery
  ntfyId?: string
  inReplyTo?: string
}

export type Envelope = {
  type: EventName
  schema_version: '1.0'
  id: string
  sent_at: string
  app: 'wellbean'
  payload: unknown
}

export type OutboxItem = { id: string; envelope: Envelope; attempts: number }

export const HIDDEN_LABELS: { key: HiddenTracker; label: string }[] = [
  { key: 'electrolytes', label: 'Electrolytes' },
  { key: 'fiber', label: 'Fiber' },
  { key: 'water', label: 'Water' },
  { key: 'weight', label: 'Weight' },
  { key: 'activity', label: 'Activity' },
  { key: 'sleep', label: 'Sleep' },
  { key: 'mood', label: 'Mood' },
  { key: 'energy', label: 'Energy' },
  { key: 'symptoms', label: 'Symptoms' },
  { key: 'measurements', label: 'Body measurements' },
  { key: 'lessons', label: 'Daily lesson' },
]

export const REMINDER_LABELS: { id: ReminderId; label: string }[] = [
  { id: 'weighIn', label: 'Morning weigh-in' },
  { id: 'lesson', label: 'Daily lesson' },
  { id: 'breakfast', label: 'Breakfast log' },
  { id: 'meal', label: 'Midday meal log' },
  { id: 'dinner', label: 'Dinner log' },
  { id: 'electrolytes', label: 'Electrolytes' },
  { id: 'water', label: 'Water' },
  { id: 'nudges', label: 'One smart nudge' },
]

export function defaultReminders(): Record<ReminderId, Reminder> {
  return {
    weighIn: { enabled: true, time: '07:30' },
    meal: { enabled: true, time: '12:30' },
    electrolytes: { enabled: true, time: '16:00' },
    lesson: { enabled: true, time: '09:00' },
    water: { enabled: false, time: '11:00' },
    breakfast: { enabled: false, time: '08:30' },
    dinner: { enabled: false, time: '18:30' },
    nudges: { enabled: true, time: '17:00' },
  }
}

export function defaultHidden(): Record<HiddenTracker, boolean> {
  return {
    water: false,
    sleep: false,
    mood: false,
    energy: false,
    symptoms: false,
    measurements: false,
    electrolytes: false,
    fiber: false,
    lessons: false,
    weight: false,
    activity: false,
  }
}

export function defaultSettings(): Settings {
  return {
    theme: 'system',
    usdaKey: 'DEMO_KEY',
    aiProvider: 'none',
    grokApiKey: '',
    grokModel: 'grok-4.7',
    openaiBaseUrl: 'https://api.openai.com/v1',
    openaiApiKey: '',
    openaiModel: 'gpt-4o-mini',
    lessonWebhookUrl: '',
    coachWebhookUrl: 'https://api2.cursor.sh/automations/webhook/bc6363b4-5ce3-5a80-8324-e703dbcddfdd',
    coachWebhookSecret: '',
    webhookAuth: 'hmac',
    coachFeedUrl: '',
    specialistPrompt: '',
    installDismissed: false,
    ignoreCoachAdjustments: false,
    vapidPublicKey: '',
    pushSubscription: null,
    notificationsEnabled: false,
    quietStart: '21:00',
    quietEnd: '07:00',
    reminders: defaultReminders(),
    hidden: defaultHidden(),
  }
}

export function defaultAdaptation(): Adaptation {
  return {
    kcalOffset: 0,
    previousOffset: 0,
    lastAppliedAt: null,
    lastReview: null,
    suppressedUntil: null,
  }
}

export function emptyCoach(): CoachState {
  return { fetchedAt: null, messages: [], dismissed: [], adjustments: null, error: null }
}

export function emptyWellness(date: string): Wellness {
  return { id: date, date, waterMl: 0, symptoms: [] }
}

export function normalizeProfile(profile: Profile): Profile {
  const choice = choiceFromProfile(profile)
  return {
    ...profile,
    diet: profile.diet ?? 'keto',
    eatingStyle: choice.eatingStyle,
    eatingStyleBase: choice.eatingStyleBase,
    foodGroups: choice.foodGroups,
    customProteinG: profile.customProteinG ?? 120,
    customCarbG: profile.customCarbG ?? 200,
    customFatG: profile.customFatG ?? 0,
    customFiberG: profile.customFiberG ?? 28,
    customSodiumMg: profile.customSodiumMg ?? 2300,
    customKcal: profile.customKcal ?? 0,
    netCarbCap: profile.netCarbCap ?? 20,
  }
}
