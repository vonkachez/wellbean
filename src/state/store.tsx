import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { IDBPDatabase } from 'idb'
import { computeBudget, type Budget } from '../lib/budget'
import { fetchCoachFeed } from '../lib/coach'
import { addDays, daysBetween, nowTime, todayKey } from '../lib/dates'
import { netOf, sumPortions, type Nutrients } from '../lib/nutrients'
import { uid } from '../lib/number'
import { deliveryLabel, makeEnvelope, postEvent } from '../lib/webhook'
import { DEFAULT_SPECIALIST_PROMPT, isAppChangeRequest, redFlagReply } from '../lib/specialist'
import { QUICK_AI_SYSTEM, streamProviderChat } from '../lib/ai'
import {
  chatEventPayload,
  coachContext,
  createReplyChannel,
  pairPayload,
  roundMacro,
  type ChatReply,
  type ReplyChannel,
} from '../lib/relay'
import { dietRules } from '../data/diets'
import { defaultEatingChoice, eatingStyleContext } from '../data/eatingStyle'
import { reviewWeek, trendSeries, type TrendPoint } from '../lib/weekly'
import { foodById } from '../data/foods'
import { RECIPES } from '../data/recipes'
import { openDatabase, readAll } from './db'
import {
  defaultAdaptation,
  defaultSettings,
  emptyCoach,
  emptyWellness,
  normalizeProfile,
  type Activity,
  type Adaptation,
  type CoachState,
  type EventName,
  type Favorite,
  type FridgeItem,
  type Lesson,
  type Meal,
  type MealItem,
  type Measurement,
  type OutboxItem,
  type Profile,
  type PushSub,
  type ChatMessage,
  type LearnedFood,
  type Question,
  type Settings,
  type WeighIn,
  type WeeklyReview,
  type Wellness,
} from '../types'

type StoreApi = {
  ready: boolean
  error: string | null
  profile: Profile | null
  settings: Settings
  meals: Meal[]
  activities: Activity[]
  weighIns: WeighIn[]
  measurements: Measurement[]
  wellness: Wellness[]
  fridge: FridgeItem[]
  favorites: Favorite[]
  lessons: Lesson[]
  questions: Question[]
  chat: ChatMessage[]
  quickChat: ChatMessage[]
  learnedFoods: LearnedFood[]
  replyChannel: ReplyChannel | null
  conversationId: string
  adaptation: Adaptation
  coach: CoachState
  budgetFor: (date: string) => Budget | null
  consumed: (date: string) => Nutrients
  mealsOn: (date: string) => Meal[]
  activitiesOn: (date: string) => Activity[]
  wellnessOn: (date: string) => Wellness
  streak: () => { current: number; best: number }
  weightTrend: () => TrendPoint[]
  review: () => WeeklyReview | null
  finishOnboarding: (profile: Profile, notifications: boolean) => Promise<void>
  updateProfile: (patch: Partial<Profile>) => Promise<void>
  setWeight: (kg: number, date: string) => Promise<void>
  deleteWeighIn: (id: string) => Promise<void>
  addMeal: (meal: Omit<Meal, 'id'>) => Promise<void>
  updateMeal: (meal: Meal) => Promise<void>
  deleteMeal: (id: string) => Promise<void>
  toggleFavorite: (meal: Meal) => Promise<void>
  logFavorite: (favorite: Favorite, date: string) => Promise<void>
  sameAsYesterday: (date: string) => Promise<number>
  addActivity: (activity: Omit<Activity, 'id'>) => Promise<void>
  updateActivity: (activity: Activity) => Promise<void>
  deleteActivity: (id: string) => Promise<void>
  saveWellness: (wellness: Wellness) => Promise<void>
  addWater: (date: string, ml: number) => Promise<void>
  addMeasurement: (measurement: Omit<Measurement, 'id'>) => Promise<void>
  deleteMeasurement: (id: string) => Promise<void>
  addFridge: (item: Omit<FridgeItem, 'id'>) => Promise<void>
  setFridgeGrams: (id: string, grams: number) => Promise<void>
  eatRecipe: (recipeId: string, date: string) => Promise<void>
  addRecipeToFridge: (recipeId: string) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  saveLesson: (lesson: Lesson) => Promise<void>
  patchLesson: (id: string, patch: Partial<Lesson>) => Promise<void>
  addQuestion: (date: string, text: string, answer: string) => Promise<void>
  ensureReplyChannel: (database: IDBPDatabase) => Promise<ReplyChannel>
  specialistContext: () => ReturnType<typeof coachContext>
  deliverSpecialist: (message: ChatMessage, askAppChange: boolean) => Promise<void>
  sendSpecialist: (text: string, askAppChange: boolean) => Promise<void>
  retrySpecialist: (id: string) => Promise<void>
  recordSpecialistReply: (input: { ntfyId: string; reply: ChatReply }) => Promise<boolean>
  resetReplyChannel: () => Promise<void>
  clearChat: (which: 'specialist' | 'quick') => Promise<void>
  saveLearnedFood: (food: LearnedFood) => Promise<void>
  deleteLearnedFood: (id: string) => Promise<void>
  sendQuick: (text: string) => Promise<void>
  requestAppChange: (text: string) => Promise<void>
  refreshCoach: () => Promise<string>
  dismissCoachMessage: (id: string) => Promise<void>
  undoAdaptation: () => Promise<void>
  setTodayNudge: (nudge: { date: string; title: string; body: string } | null) => Promise<void>
  dismissNudge: (id: string) => Promise<void>
  dismissedNudges: string[]
  exportData: (mode: 'data' | 'full') => string
  importData: (raw: string) => Promise<void>
  sendDailySummary: (date: string) => Promise<string>
  savePushSubscription: (sub: PushSub) => Promise<void>
}

const Ctx = createContext<StoreApi | null>(null)

function mealTitle(items: { name: string }[]): string {
  return items.map((item) => item.name.split(',')[0]?.trim() || item.name).join(', ')
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const dbRef = useRef<IDBPDatabase | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<Settings>(defaultSettings())
  const [meals, setMeals] = useState<Meal[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [weighIns, setWeighIns] = useState<WeighIn[]>([])
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [wellness, setWellness] = useState<Wellness[]>([])
  const [fridge, setFridge] = useState<FridgeItem[]>([])
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [quickChat, setQuickChat] = useState<ChatMessage[]>([])
  const [learnedFoods, setLearnedFoods] = useState<LearnedFood[]>([])
  const [replyChannel, setReplyChannel] = useState<ReplyChannel | null>(null)
  const [conversationId, setConversationId] = useState('')
  const [adaptation, setAdaptation] = useState<Adaptation>(defaultAdaptation())
  const [coach, setCoach] = useState<CoachState>(emptyCoach())
  const [dismissedNudges, setDismissedNudges] = useState<string[]>([])
  const latestProfile = useRef<Profile | null>(profile)
  const profileWrites = useRef(0)
  if (profileWrites.current === 0) latestProfile.current = profile
  const snap = useRef({ profile, settings, meals, activities, weighIns, wellness, adaptation, coach })
  snap.current = { profile: latestProfile.current, settings, meals, activities, weighIns, wellness, adaptation, coach }
  const profileQueue = useRef(Promise.resolve())

  async function db() {
    if (!dbRef.current) dbRef.current = await openDatabase()
    return dbRef.current
  }

  async function emit(event: EventName, payload: unknown): Promise<string> {
    const current = snap.current.settings
    const url = current.coachWebhookUrl.trim()
    if (!url) return 'Add the connection address under Advanced in Settings.'
    const envelope = makeEnvelope(event, payload)
    const database = await db()
    const item: OutboxItem = { id: envelope.id, envelope, attempts: 0 }
    await database.put('outbox', item)
    return flushOutbox()
  }

  async function flushOutbox(): Promise<string> {
    const current = snap.current.settings
    const url = current.coachWebhookUrl.trim()
    const database = await db()
    const items = (await database.getAll('outbox')) as OutboxItem[]
    if (!url) return items.length ? 'Saved on this device. Add the connection address under Advanced.' : 'Nothing waiting to send.'
    let last = 'Sent.'
    for (const item of items) {
      const result = await postEvent(url, current.coachWebhookSecret, current.webhookAuth, item.envelope)
      if (result.ok) {
        await database.delete('outbox', item.id)
        last = deliveryLabel(result)
      } else {
        const attempts = item.attempts + 1
        if (attempts >= 8) await database.delete('outbox', item.id)
        else await database.put('outbox', { ...item, attempts })
        last = `Saved on this device. Send failed (${result.error ?? 'network'}). It will retry.`
      }
    }
    return last
  }

  function budgetFor(date: string): Budget | null {
    if (!profile) return null
    return computeBudget({
      sex: profile.sex,
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      goalWeightKg: profile.goalWeightKg,
      activity: profile.activity,
      diet: profile.diet,
      netCarbCap: profile.netCarbCap,
      customProteinG: profile.customProteinG,
      customCarbG: profile.customCarbG,
      customFatG: profile.customFatG,
      customFiberG: profile.customFiberG,
      customSodiumMg: profile.customSodiumMg,
      customKcal: profile.customKcal,
      activities: activities.filter((item) => item.date === date).map((item) => ({ met: item.met, minutes: item.minutes, kcal: item.kcal })),
      tdeeOffset: adaptation.kcalOffset,
      coach: coach.adjustments,
      ignoreCoach: settings.ignoreCoachAdjustments,
    })
  }

  function consumed(date: string): Nutrients {
    return sumPortions(meals.filter((meal) => meal.date === date).flatMap((meal) => meal.items))
  }

  useEffect(() => {
    let cancel = false
    void (async () => {
      try {
        const database = await db()
        const [storedProfile, storedSettings, storedAdaptation, storedCoach, storedDismissed, storedConversation, storedChannel, mealRows, activityRows, weighRows, measureRows, wellnessRows, fridgeRows, favoriteRows, lessonRows, questionRows, chatRows, quickRows, learnedRows] = await Promise.all([
          database.get('kv', 'profile') as Promise<Profile | undefined>,
          database.get('kv', 'settings') as Promise<Settings | undefined>,
          database.get('kv', 'adaptation') as Promise<Adaptation | undefined>,
          database.get('kv', 'coach') as Promise<CoachState | undefined>,
          database.get('kv', 'dismissedNudges') as Promise<string[] | undefined>,
          database.get('kv', 'conversationId') as Promise<string | undefined>,
          database.get('kv', 'replyChannel') as Promise<ReplyChannel | undefined>,
          readAll<Meal>('meals'),
          readAll<Activity>('activities'),
          readAll<WeighIn>('weighIns'),
          readAll<Measurement>('measurements'),
          readAll<Wellness>('wellness'),
          readAll<FridgeItem>('fridge'),
          readAll<Favorite>('favorites'),
          readAll<Lesson>('lessons'),
          readAll<Question>('questions'),
          readAll<ChatMessage>('chat'),
          readAll<ChatMessage>('quickChat'),
          readAll<LearnedFood>('learnedFoods'),
        ])
        if (cancel) return
        const nextSettings = { ...defaultSettings(), ...storedSettings, reminders: { ...defaultSettings().reminders, ...storedSettings?.reminders }, hidden: { ...defaultSettings().hidden, ...storedSettings?.hidden } }
        if (!nextSettings.specialistPrompt) nextSettings.specialistPrompt = DEFAULT_SPECIALIST_PROMPT
        if (!nextSettings.webhookAuth) nextSettings.webhookAuth = 'hmac'
        const nextProfile = storedProfile ? normalizeProfile(storedProfile) : null
        const nextConversation = storedConversation || crypto.randomUUID()
        if (!storedConversation) await database.put('kv', nextConversation, 'conversationId')
        const nextAdaptation = { ...defaultAdaptation(), ...storedAdaptation }
        const nextMeals = mealRows
        const nextActivities = activityRows
        const nextWeigh = weighRows
        if (nextProfile) {
          const today = todayKey()
          const days = Array.from({ length: 14 }, (_, index) => addDays(today, index - 13)).map((date) => {
            const dayMeals = nextMeals.filter((meal) => meal.date === date)
            const totals = sumPortions(dayMeals.flatMap((meal) => meal.items))
            return { date, kcal: totals.kcal, protein: totals.protein, netCarbs: netOf(totals), sodium: totals.sodium, fiber: totals.fiber, logged: dayMeals.length > 0 }
          })
          const previewBudget = computeBudget({
            sex: nextProfile.sex,
            age: nextProfile.age,
            heightCm: nextProfile.heightCm,
            weightKg: nextProfile.weightKg,
            goalWeightKg: nextProfile.goalWeightKg,
            activity: nextProfile.activity,
            diet: nextProfile.diet,
            netCarbCap: nextProfile.netCarbCap,
            customProteinG: nextProfile.customProteinG,
            customCarbG: nextProfile.customCarbG,
            customFatG: nextProfile.customFatG,
            customFiberG: nextProfile.customFiberG,
            customSodiumMg: nextProfile.customSodiumMg,
            customKcal: nextProfile.customKcal,
            activities: [],
            tdeeOffset: nextAdaptation.kcalOffset,
            coach: storedCoach?.adjustments ?? null,
            ignoreCoach: nextSettings.ignoreCoachAdjustments,
          })
          const live = reviewWeek({
            today,
            tdee: previewBudget.tdee,
            baseTargetKcal: previewBudget.baseTargetKcal,
            offset: nextAdaptation.kcalOffset,
            weighIns: nextWeigh,
            days,
            proteinTarget: previewBudget.target.proteinG,
            netCarbCap: previewBudget.target.netCarbG,
            sodiumTarget: previewBudget.target.sodiumMg,
          })
          const suppressed = nextAdaptation.suppressedUntil && nextAdaptation.suppressedUntil >= today
          const tooSoon = nextAdaptation.lastAppliedAt && daysBetween(nextAdaptation.lastAppliedAt, today) < 7
          if (live.ready && live.suggestedOffset != null && !suppressed && !tooSoon) {
            nextAdaptation.previousOffset = nextAdaptation.kcalOffset
            nextAdaptation.kcalOffset = live.suggestedOffset
            nextAdaptation.lastAppliedAt = today
            nextAdaptation.lastReview = live
            await database.put('kv', nextAdaptation, 'adaptation')
            if (nextSettings.coachWebhookUrl.trim()) {
              const envelope = makeEnvelope('weekly_review', {
                ...live,
                new_offset: live.suggestedOffset,
                previous_offset: nextAdaptation.previousOffset,
                ...eatingStyleContext(nextProfile),
              })
              await database.put('outbox', { id: envelope.id, envelope, attempts: 0 })
            }
          }
        }
        setProfile(nextProfile)
        setSettings(nextSettings)
        setAdaptation(nextAdaptation)
        setCoach(storedCoach ?? emptyCoach())
        setDismissedNudges(storedDismissed ?? [])
        setMeals(nextMeals)
        setActivities(nextActivities)
        setWeighIns(nextWeigh)
        setMeasurements(measureRows)
        setWellness(wellnessRows)
        setFridge(fridgeRows)
        setFavorites(favoriteRows)
        setLessons(lessonRows)
        setQuestions(questionRows)
        setChat(chatRows)
        setQuickChat(quickRows)
        setLearnedFoods(learnedRows)
        setReplyChannel(storedChannel ?? null)
        setConversationId(nextConversation)
        setReady(true)
        if (nextSettings.coachWebhookUrl.trim()) void flushOutbox()
      } catch (err) {
        if (!cancel) {
          setError(err instanceof Error ? err.message : 'This browser blocked local storage.')
          setReady(true)
        }
      }
    })()
    return () => {
      cancel = true
    }
    // load once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101412' : '#efeae2')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings.theme])

  useEffect(() => {
    if (!ready || !settings.coachFeedUrl.trim()) return
    const stale = !coach.fetchedAt || Date.now() - new Date(coach.fetchedAt).getTime() > 6 * 60 * 60 * 1000
    if (!stale) return
    let cancel = false
    void (async () => {
      const result = await fetchCoachFeed(settings.coachFeedUrl.trim())
      if (cancel) return
      if ('error' in result) {
        setCoach((prev) => ({ ...prev, error: result.error }))
        return
      }
      setCoach((prev) => {
        const next = { ...result.state, dismissed: prev.dismissed.filter((id) => result.state.messages.some((message) => message.id === id)) }
        void db().then((database) => database.put('kv', next, 'coach'))
        return next
      })
    })()
    return () => {
      cancel = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, settings.coachFeedUrl])

  useEffect(() => {
    if (!ready || !settings.coachFeedUrl.trim()) return
    const pull = async () => {
      const result = await fetchCoachFeed(settings.coachFeedUrl.trim())
      if ('error' in result || result.chat.length === 0) return
      const database = await db()
      const convo = ((await database.get('kv', 'conversationId')) as string | undefined) || conversationId
      const existing = (await database.getAll('chat')) as ChatMessage[]
      const known = new Set(existing.map((message) => message.id))
      let changed = false
      for (const note of result.chat) {
        if (known.has(note.id)) continue
        await database.put('chat', { id: note.id, conversationId: convo, role: note.role, text: note.text, createdAt: note.createdAt, source: 'coach' })
        changed = true
      }
      if (changed) setChat((await database.getAll('chat')) as ChatMessage[])
    }
    const id = window.setInterval(() => void pull(), 45_000)
    return () => window.clearInterval(id)
  }, [ready, settings.coachFeedUrl, conversationId])

  const api = useMemo<StoreApi>(() => {
    const mealsOn = (date: string) => meals.filter((meal) => meal.date === date).sort((a, b) => a.time.localeCompare(b.time))
    const activitiesOn = (date: string) => activities.filter((item) => item.date === date)
    const wellnessOn = (date: string) => wellness.find((item) => item.date === date) ?? emptyWellness(date)
    const weightTrend = () => trendSeries(weighIns)
    const streak = () => {
      const dates = [...new Set(meals.map((meal) => meal.date))].sort()
      let best = 0
      let run = 0
      for (let i = 0; i < dates.length; i++) {
        const prev = dates[i - 1]
        const cur = dates[i]
        if (!cur) continue
        run = i === 0 || (prev && daysBetween(prev, cur) === 1) ? run + 1 : 1
        best = Math.max(best, run)
      }
      const today = todayKey()
      let cursor = dates.includes(today) ? today : addDays(today, -1)
      let current = 0
      const set = new Set(dates)
      while (set.has(cursor)) {
        current += 1
        cursor = addDays(cursor, -1)
      }
      return { current, best: Math.max(best, current) }
    }
    const review = (): WeeklyReview | null => {
      if (!profile) return null
      if (adaptation.lastReview && adaptation.lastAppliedAt && daysBetween(adaptation.lastAppliedAt, todayKey()) < 7) return adaptation.lastReview
      const today = todayKey()
      const budget = budgetFor(today)
      if (!budget) return null
      const days = Array.from({ length: 14 }, (_, index) => addDays(today, index - 13)).map((date) => {
        const totals = consumed(date)
        return {
          date,
          kcal: totals.kcal,
          protein: totals.protein,
          netCarbs: netOf(totals),
          sodium: totals.sodium,
          fiber: totals.fiber,
          logged: meals.some((meal) => meal.date === date),
        }
      })
      return reviewWeek({
        today,
        tdee: budget.tdee,
        baseTargetKcal: budget.baseTargetKcal,
        offset: adaptation.kcalOffset,
        weighIns,
        days,
        proteinTarget: budget.target.proteinG,
        netCarbCap: budget.target.netCarbG,
        sodiumTarget: budget.target.sodiumMg,
      })
    }

    return {
      ready,
      error,
      profile,
      settings,
      meals,
      activities,
      weighIns,
      measurements,
      wellness,
      fridge,
      favorites,
      lessons,
      questions,
      chat,
      quickChat,
      learnedFoods,
      replyChannel,
      conversationId,
      adaptation,
      coach,
      dismissedNudges,
      budgetFor,
      consumed,
      mealsOn,
      activitiesOn,
      wellnessOn,
      streak,
      weightTrend,
      review,
      async finishOnboarding(next, notifications) {
        const database = await db()
        const withStart = normalizeProfile({ ...next, startedAt: next.startedAt || todayKey() })
        const weigh: WeighIn = { id: uid(), date: todayKey(), kg: withStart.weightKg }
        const nextSettings = { ...settings, notificationsEnabled: notifications }
        await database.put('kv', withStart, 'profile')
        await database.put('kv', nextSettings, 'settings')
        await database.put('weighIns', weigh)
        setProfile(withStart)
        setSettings(nextSettings)
        setWeighIns((prev) => [...prev, weigh])
      },
      async updateProfile(patch) {
        const current = latestProfile.current
        if (!current) return
        const next = normalizeProfile({ ...current, ...patch })
        profileWrites.current += 1
        latestProfile.current = next
        snap.current = { ...snap.current, profile: next }
        profileQueue.current = profileQueue.current
          .catch(() => undefined)
          .then(async () => {
            const database = await db()
            const saving = latestProfile.current
            if (!saving) return
            await database.put('kv', saving, 'profile')
            const again = latestProfile.current
            if (again && again !== saving) await database.put('kv', again, 'profile')
          })
          .finally(() => {
            profileWrites.current = Math.max(0, profileWrites.current - 1)
            if (latestProfile.current) setProfile(latestProfile.current)
          })
        await profileQueue.current
        const saved = latestProfile.current
        if (patch.weightKg != null && saved && Math.abs(patch.weightKg - current.weightKg) > 0.01) {
          await this.setWeight(patch.weightKg, todayKey())
        }
      },
      async setWeight(kg, date) {
        const database = await db()
        const existing = weighIns.find((item) => item.date === date)
        const row: WeighIn = existing ? { ...existing, kg } : { id: uid(), date, kg }
        await database.put('weighIns', row)
        const next = existing ? weighIns.map((item) => (item.date === date ? row : item)) : [...weighIns, row]
        setWeighIns(next)
        const latest = [...next].sort((a, b) => b.date.localeCompare(a.date))[0]
        if (latest?.date === date) {
          setProfile((prev) => {
            const base = latestProfile.current ?? prev
            if (!base) return prev
            const merged = { ...base, weightKg: kg }
            latestProfile.current = merged
            void database.put('kv', merged, 'profile')
            return merged
          })
        }
        const trend = trendSeries(next)
        const point = trend.find((item) => item.date === date)
        void emit('weigh_in', { date, weight_kg: Math.round(kg * 100) / 100, trend_kg: point ? Math.round(point.trend * 100) / 100 : null })
      },
      async deleteWeighIn(id) {
        const database = await db()
        await database.delete('weighIns', id)
        const next = weighIns.filter((item) => item.id !== id)
        setWeighIns(next)
        const latest = [...next].sort((a, b) => b.date.localeCompare(a.date))[0]
        const currentProfile = latestProfile.current ?? profile
        if (latest && currentProfile) {
          const nextProfile = { ...currentProfile, weightKg: latest.kg }
          latestProfile.current = nextProfile
          await database.put('kv', nextProfile, 'profile')
          setProfile(nextProfile)
        }
      },
      async addMeal(meal) {
        const row: Meal = { ...meal, id: uid(), name: meal.name || mealTitle(meal.items) }
        const database = await db()
        await database.put('meals', row)
        setMeals((prev) => [...prev, row])
        const dayMeals = [...meals.filter((item) => item.date === row.date), row]
        const totals = sumPortions(dayMeals.flatMap((item) => item.items))
        const budget = budgetFor(row.date)
        void emit('meal_logged', { meal: row, day: { date: row.date, consumed: { ...totals, net_carbs: netOf(totals) }, target: budget?.target ?? null } })
      },
      async updateMeal(meal) {
        const database = await db()
        await database.put('meals', meal)
        setMeals((prev) => prev.map((item) => (item.id === meal.id ? meal : item)))
      },
      async deleteMeal(id) {
        const database = await db()
        await database.delete('meals', id)
        setMeals((prev) => prev.filter((item) => item.id !== id))
      },
      async toggleFavorite(meal) {
        const database = await db()
        if (meal.favoriteId) {
          await database.delete('favorites', meal.favoriteId)
          setFavorites((prev) => prev.filter((item) => item.id !== meal.favoriteId))
          const next = { ...meal, favoriteId: undefined }
          await database.put('meals', next)
          setMeals((prev) => prev.map((item) => (item.id === meal.id ? next : item)))
          return
        }
        const favorite: Favorite = { id: uid(), name: meal.name, items: meal.items, createdAt: new Date().toISOString() }
        await database.put('favorites', favorite)
        setFavorites((prev) => [favorite, ...prev])
        const next = { ...meal, favoriteId: favorite.id }
        await database.put('meals', next)
        setMeals((prev) => prev.map((item) => (item.id === meal.id ? next : item)))
      },
      async logFavorite(favorite, date) {
        await this.addMeal({ date, time: nowTime(), name: favorite.name, items: favorite.items.map((item) => ({ ...item, id: uid() })), favoriteId: favorite.id })
      },
      async sameAsYesterday(date) {
        const yesterday = addDays(date, -1)
        const prior = meals.filter((meal) => meal.date === yesterday)
        for (const meal of prior) {
          await this.addMeal({
            date,
            time: meal.time,
            name: meal.name,
            items: meal.items.map((item) => ({ ...item, id: uid() })),
          })
        }
        return prior.length
      },
      async addActivity(activity) {
        const row: Activity = { ...activity, id: uid() }
        const database = await db()
        await database.put('activities', row)
        setActivities((prev) => [...prev, row])
        const budget = budgetFor(row.date)
        void emit('activity_logged', { activity: row, budget_after: budget?.target ?? null })
      },
      async updateActivity(activity) {
        const database = await db()
        await database.put('activities', activity)
        setActivities((prev) => prev.map((item) => (item.id === activity.id ? activity : item)))
      },
      async deleteActivity(id) {
        const database = await db()
        await database.delete('activities', id)
        setActivities((prev) => prev.filter((item) => item.id !== id))
      },
      async saveWellness(entry) {
        const row = { ...entry, id: entry.date, symptoms: entry.symptoms ?? [] }
        const database = await db()
        await database.put('wellness', row)
        setWellness((prev) => {
          const rest = prev.filter((item) => item.date !== row.date)
          return [...rest, row]
        })
      },
      async addWater(date, ml) {
        const current = wellness.find((item) => item.date === date) ?? emptyWellness(date)
        await this.saveWellness({ ...current, waterMl: Math.max(0, current.waterMl + ml) })
      },
      async addMeasurement(measurement) {
        const row: Measurement = { ...measurement, id: uid() }
        const database = await db()
        await database.put('measurements', row)
        setMeasurements((prev) => [...prev, row])
      },
      async deleteMeasurement(id) {
        const database = await db()
        await database.delete('measurements', id)
        setMeasurements((prev) => prev.filter((item) => item.id !== id))
      },
      async addFridge(item) {
        const existing = fridge.find((row) => row.foodId === item.foodId)
        const database = await db()
        if (existing) {
          const next = { ...existing, grams: existing.grams + item.grams }
          await database.put('fridge', next)
          setFridge((prev) => prev.map((row) => (row.id === existing.id ? next : row)))
          return
        }
        const row: FridgeItem = { ...item, id: uid() }
        await database.put('fridge', row)
        setFridge((prev) => [...prev, row])
      },
      async setFridgeGrams(id, grams) {
        const database = await db()
        if (grams <= 0) {
          await database.delete('fridge', id)
          setFridge((prev) => prev.filter((item) => item.id !== id))
          return
        }
        const current = fridge.find((item) => item.id === id)
        if (!current) return
        const next = { ...current, grams }
        await database.put('fridge', next)
        setFridge((prev) => prev.map((item) => (item.id === id ? next : item)))
      },
      async eatRecipe(recipeId, date) {
        const recipe = RECIPES.find((item) => item.id === recipeId)
        if (!recipe) return
        const items: MealItem[] = recipe.ingredients.map((ingredient) => {
          const food = foodById(ingredient.foodId)
          return {
            id: uid(),
            foodId: ingredient.foodId,
            name: food?.name ?? ingredient.foodId,
            grams: ingredient.grams,
            per100: food?.per100 ?? { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0, potassium: 0, magnesium: 0 },
            source: 'recipe' as const,
          }
        })
        await this.addMeal({ date, time: nowTime(), name: recipe.name, items })
        for (const ingredient of recipe.ingredients) {
          const stock = fridge.find((item) => item.foodId === ingredient.foodId)
          if (stock) await this.setFridgeGrams(stock.id, stock.grams - ingredient.grams)
        }
      },
      async addRecipeToFridge(recipeId) {
        const recipe = RECIPES.find((item) => item.id === recipeId)
        if (!recipe) return
        for (const ingredient of recipe.ingredients) {
          const food = foodById(ingredient.foodId)
          if (!food) continue
          await this.addFridge({ foodId: ingredient.foodId, name: food.name, grams: ingredient.grams })
        }
      },
      async updateSettings(patch) {
        const next = { ...settings, ...patch, reminders: { ...settings.reminders, ...patch.reminders }, hidden: { ...settings.hidden, ...patch.hidden } }
        const database = await db()
        await database.put('kv', next, 'settings')
        setSettings(next)
      },
      async saveLesson(lesson) {
        const database = await db()
        await database.put('lessons', lesson)
        setLessons((prev) => {
          const rest = prev.filter((item) => item.id !== lesson.id)
          return [...rest, lesson]
        })
      },
      async patchLesson(id, patch) {
        const current = lessons.find((item) => item.id === id)
        if (!current) return
        await this.saveLesson({ ...current, ...patch })
      },
      async addQuestion(date, text, answer) {
        const row: Question = { id: uid(), date, text, answer }
        const database = await db()
        await database.put('questions', row)
        setQuestions((prev) => [...prev, row])
      },
      async ensureReplyChannel(database: IDBPDatabase): Promise<ReplyChannel> {
        let channel = ((await database.get('kv', 'replyChannel')) as ReplyChannel | undefined) ?? replyChannel ?? undefined
        if (!channel) {
          channel = await createReplyChannel()
          await database.put('kv', channel, 'replyChannel')
          setReplyChannel(channel)
        }
        if (!channel.pairedAt && settings.coachWebhookUrl.trim()) {
          const envelope = makeEnvelope('pair', pairPayload(channel))
          const result = await postEvent(settings.coachWebhookUrl.trim(), settings.coachWebhookSecret, settings.webhookAuth, envelope)
          if (result.ok) {
            channel = { ...channel, pairedAt: new Date().toISOString() }
            await database.put('kv', channel, 'replyChannel')
            setReplyChannel(channel)
          }
        }
        return channel
      },
      specialistContext() {
        const budget = profile ? budgetFor(todayKey()) : null
        const eaten = consumed(todayKey())
        const numbers = budget
          ? {
              calories: roundMacro(budget.target.kcal),
              protein_g: roundMacro(budget.target.proteinG),
              fat_g: roundMacro(budget.target.fatG),
              net_carb_g: roundMacro(budget.target.netCarbG),
            }
          : null
        const remaining = budget
          ? {
              calories: roundMacro(budget.target.kcal - eaten.kcal),
              protein_g: roundMacro(budget.target.proteinG - eaten.protein),
              fat_g: roundMacro(budget.target.fatG - eaten.fat),
              net_carb_g: roundMacro(budget.target.netCarbG - netOf(eaten)),
            }
          : null
        const lastMeals = [...meals].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(-3).map((meal) => ({ date: meal.date, name: meal.name }))
        return coachContext({
          profileSummary: profile ? `${profile.sex}, ${profile.age} years, ${dietRules(profile.diet).name}, net carb goal ${profile.netCarbCap} g` : '',
          diet: profile ? dietRules(profile.diet).name : '',
          budget: numbers,
          remaining,
          lastMeals,
          eating: eatingStyleContext(profile ?? defaultEatingChoice()),
        })
      },
      async deliverSpecialist(message: ChatMessage, askAppChange: boolean) {
        if (!profile) return
        const database = await db()
        const channel = await this.ensureReplyChannel(database)
        const kind = askAppChange || isAppChangeRequest(message.text) ? 'app_change_request' : 'chat_message'
        const payload = chatEventPayload({
          type: kind,
          messageId: message.id,
          text: message.text,
          sentAt: message.createdAt,
          context: this.specialistContext(),
          channel,
        })
        const envelope = makeEnvelope(kind, payload)
        const result = await postEvent(settings.coachWebhookUrl.trim(), settings.coachWebhookSecret, settings.webhookAuth, envelope)
        const saved: ChatMessage = { ...message, delivery: result.ok ? 'sent' : 'failed' }
        await database.put('chat', saved)
        setChat((prev) => prev.map((item) => (item.id === message.id ? saved : item)))
        const flag = redFlagReply(message.text)
        if (flag && !chat.some((item) => item.inReplyTo === message.id && item.source === 'local')) {
          const warning: ChatMessage = {
            id: crypto.randomUUID(),
            conversationId,
            role: 'assistant',
            text: flag,
            createdAt: new Date().toISOString(),
            source: 'local',
            inReplyTo: message.id,
          }
          await database.put('chat', warning)
          setChat((prev) => (prev.some((item) => item.id === warning.id) ? prev : [...prev, warning]))
        }
      },
      async sendSpecialist(text, askAppChange) {
        const trimmed = text.trim()
        if (!trimmed || !profile || !settings.coachWebhookUrl.trim() || !settings.coachWebhookSecret.trim()) return
        const message: ChatMessage = {
          id: crypto.randomUUID(),
          conversationId,
          role: 'user',
          text: trimmed,
          createdAt: new Date().toISOString(),
          source: 'local',
          delivery: 'pending',
        }
        const database = await db()
        await database.put('chat', message)
        setChat((prev) => [...prev, message])
        await this.deliverSpecialist(message, askAppChange)
      },
      async retrySpecialist(id) {
        const message = chat.find((item) => item.id === id)
        if (!message || message.role !== 'user' || !settings.coachWebhookSecret.trim()) return
        const pending = { ...message, delivery: 'pending' as const }
        const database = await db()
        await database.put('chat', pending)
        setChat((prev) => prev.map((item) => (item.id === id ? pending : item)))
        await this.deliverSpecialist(pending, isAppChangeRequest(message.text))
      },
      async recordSpecialistReply({ ntfyId, reply }) {
        if (chat.some((item) => item.ntfyId === ntfyId)) return false
        const database = await db()
        const existing = (await database.get('chat', ntfyId)) as ChatMessage | undefined
        if (existing) return false
        const row: ChatMessage = {
          id: ntfyId,
          ntfyId,
          conversationId,
          role: 'assistant',
          text: reply.text,
          createdAt: reply.ts || new Date().toISOString(),
          source: 'coach',
          inReplyTo: reply.in_reply_to,
        }
        await database.put('chat', row)
        setChat((prev) => (prev.some((item) => item.ntfyId === ntfyId) ? prev : [...prev, row]))
        if (replyChannel) {
          const next = { ...replyChannel, lastNtfyId: ntfyId }
          await database.put('kv', next, 'replyChannel')
          setReplyChannel(next)
        }
        return true
      },
      async resetReplyChannel() {
        const channel = await createReplyChannel()
        const database = await db()
        await database.put('kv', channel, 'replyChannel')
        setReplyChannel(channel)
        if (!settings.coachWebhookUrl.trim()) return
        const result = await postEvent(settings.coachWebhookUrl.trim(), settings.coachWebhookSecret, settings.webhookAuth, makeEnvelope('pair', pairPayload(channel)))
        if (!result.ok) return
        const paired = { ...channel, pairedAt: new Date().toISOString() }
        await database.put('kv', paired, 'replyChannel')
        setReplyChannel(paired)
      },
      async saveLearnedFood(food) {
        const database = await db()
        const current = learnedFoods.find((item) => item.id === food.id)
        const next = current ? { ...food, queries: [...new Set([...current.queries, ...food.queries])] } : food
        await database.put('learnedFoods', next)
        setLearnedFoods((prev) => [...prev.filter((item) => item.id !== next.id), next])
      },
      async deleteLearnedFood(id) {
        const database = await db()
        await database.delete('learnedFoods', id)
        setLearnedFoods((prev) => prev.filter((item) => item.id !== id))
      },
      async clearChat(which) {
        const database = await db()
        if (which === 'quick') {
          await database.clear('quickChat')
          setQuickChat([])
          return
        }
        await database.clear('chat')
        setChat([])
      },
      async sendQuick(text) {
        const trimmed = text.trim()
        if (!trimmed || !profile) return
        const database = await db()
        const userMessage: ChatMessage = {
          id: crypto.randomUUID(),
          conversationId,
          role: 'user',
          text: trimmed,
          createdAt: new Date().toISOString(),
          source: 'local',
        }
        const replyId = crypto.randomUUID()
        const reply: ChatMessage = {
          id: replyId,
          conversationId,
          role: 'assistant',
          text: '',
          createdAt: new Date().toISOString(),
          source: 'local',
        }
        await database.put('quickChat', userMessage)
        setQuickChat((prev) => [...prev, userMessage, reply])
        const history = [...quickChat, userMessage].filter((item) => item.role === 'user' || item.role === 'assistant').slice(-8)
        const messages = [
          { role: 'system' as const, content: `${QUICK_AI_SYSTEM}\n\nContext JSON:\n${JSON.stringify(this.specialistContext())}` },
          ...history.map((item) => ({ role: item.role as 'user' | 'assistant', content: item.text })),
        ]
        let finalText = ''
        try {
          finalText = (await streamProviderChat(settings, messages, (textSoFar) => {
            setQuickChat((prev) => prev.map((item) => (item.id === replyId ? { ...item, text: textSoFar } : item)))
          })) ?? ''
        } catch (error) {
          finalText = error instanceof Error ? error.message : 'Quick AI could not answer.'
        }
        if (!finalText) finalText = 'Add a Grok or OpenAI-compatible key in Settings. This chat is not the Wellbeing Specialist.'
        const saved = { ...reply, text: finalText }
        await database.put('quickChat', saved)
        setQuickChat((prev) => prev.map((item) => (item.id === replyId ? saved : item)))
      },
      async requestAppChange(text) {
        const database = await db()
        const sent = await emit('app_change_request', { request: text, conversation_id: conversationId })
        const note: ChatMessage = {
          id: uid(),
          conversationId,
          role: 'status',
          text: `Sent to the specialist. The update goes live after it is published.${sent.startsWith('Delivered (unverified)') ? ' Delivered (unverified).' : ''}`,
          createdAt: new Date().toISOString(),
          source: 'status',
        }
        await database.put('chat', note)
        setChat((prev) => [...prev, note])
      },
      async refreshCoach() {
        const url = settings.coachFeedUrl.trim()
        if (!url) return 'Add an updates address under Advanced first.'
        const result = await fetchCoachFeed(url)
        if ('error' in result) {
          setCoach((prev) => ({ ...prev, error: result.error }))
          return result.error
        }
        const next: CoachState = { ...result.state, dismissed: coach.dismissed.filter((id) => result.state.messages.some((message) => message.id === id)) }
        const database = await db()
        await database.put('kv', next, 'coach')
        setCoach(next)
        const known = new Set(chat.map((message) => message.id))
        const added: ChatMessage[] = []
        for (const note of result.chat) {
          if (known.has(note.id)) continue
          const row: ChatMessage = { id: note.id, conversationId, role: note.role, text: note.text, createdAt: note.createdAt, source: 'coach' }
          await database.put('chat', row)
          added.push(row)
        }
        if (added.length) setChat((prev) => [...prev, ...added])
        return added.length ? 'New messages from your specialist.' : 'Specialist updates loaded.'
      },
      async dismissCoachMessage(id) {
        const next = { ...coach, dismissed: [...coach.dismissed, id] }
        const database = await db()
        await database.put('kv', next, 'coach')
        setCoach(next)
      },
      async undoAdaptation() {
        if (!adaptation.lastAppliedAt) return
        const next: Adaptation = {
          ...adaptation,
          kcalOffset: adaptation.previousOffset,
          lastAppliedAt: null,
          suppressedUntil: addDays(todayKey(), 7),
        }
        const database = await db()
        await database.put('kv', next, 'adaptation')
        setAdaptation(next)
      },
      async setTodayNudge(nudge) {
        const database = await db()
        await database.put('kv', nudge, 'todayNudge')
      },
      async dismissNudge(id) {
        const key = `${todayKey()}:${id}`
        const next = dismissedNudges.includes(key) ? dismissedNudges : [...dismissedNudges, key]
        const database = await db()
        await database.put('kv', next, 'dismissedNudges')
        setDismissedNudges(next)
      },
      exportData(mode) {
        const safeSettings = mode === 'full' ? settings : { ...settings, grokApiKey: '', openaiApiKey: '', coachWebhookSecret: '', pushSubscription: null }
        return JSON.stringify(
          {
            schema_version: '1.0',
            exported_at: new Date().toISOString(),
            app: 'wellbean',
            profile,
            settings: mode === 'data' ? { theme: settings.theme, hidden: settings.hidden } : safeSettings,
            meals,
            activities,
            weighIns,
            measurements,
            wellness,
            fridge,
            favorites,
            lessons,
            questions,
            chat,
            quickChat,
            learnedFoods,
            replyChannel: mode === 'full' ? replyChannel : null,
            adaptation,
            coach: mode === 'full' ? coach : { ...coach, adjustments: coach.adjustments },
          },
          null,
          2,
        )
      },
      async importData(raw) {
        const data = JSON.parse(raw) as Partial<{
          profile: Profile
          settings: Settings
          meals: Meal[]
          activities: Activity[]
          weighIns: WeighIn[]
          measurements: Measurement[]
          wellness: Wellness[]
          fridge: FridgeItem[]
          favorites: Favorite[]
          lessons: Lesson[]
          questions: Question[]
          chat: ChatMessage[]
          quickChat: ChatMessage[]
          learnedFoods: LearnedFood[]
          replyChannel: ReplyChannel | null
          adaptation: Adaptation
          coach: CoachState
        }>
        if (!data.profile) throw new Error('That file is not a WellBean backup.')
        const database = await db()
        const stores = ['meals', 'activities', 'weighIns', 'measurements', 'wellness', 'fridge', 'favorites', 'lessons', 'questions', 'chat', 'quickChat', 'learnedFoods', 'outbox'] as const
        for (const name of stores) await database.clear(name)
        const putAll = async (name: (typeof stores)[number], rows: { id: string }[] | undefined) => {
          for (const row of rows ?? []) await database.put(name, row)
        }
        await putAll('meals', data.meals)
        await putAll('activities', data.activities)
        await putAll('weighIns', data.weighIns)
        await putAll('measurements', data.measurements)
        await putAll('wellness', data.wellness)
        await putAll('fridge', data.fridge)
        await putAll('favorites', data.favorites)
        await putAll('lessons', data.lessons)
        await putAll('questions', data.questions)
        await putAll('chat', data.chat)
        await putAll('quickChat', data.quickChat)
        await putAll('learnedFoods', data.learnedFoods)
        if (data.replyChannel) await database.put('kv', data.replyChannel, 'replyChannel')
        const nextSettings = { ...defaultSettings(), ...settings, ...data.settings }
        const nextAdaptation = { ...defaultAdaptation(), ...data.adaptation }
        const nextCoach = { ...emptyCoach(), ...data.coach }
        await database.put('kv', data.profile, 'profile')
        await database.put('kv', nextSettings, 'settings')
        await database.put('kv', nextAdaptation, 'adaptation')
        await database.put('kv', nextCoach, 'coach')
        setProfile(data.profile ? normalizeProfile(data.profile) : data.profile)
        setSettings(nextSettings)
        setAdaptation(nextAdaptation)
        setCoach(nextCoach)
        setMeals(data.meals ?? [])
        setActivities(data.activities ?? [])
        setWeighIns(data.weighIns ?? [])
        setMeasurements(data.measurements ?? [])
        setWellness(data.wellness ?? [])
        setFridge(data.fridge ?? [])
        setFavorites(data.favorites ?? [])
        setLessons(data.lessons ?? [])
        setQuestions(data.questions ?? [])
        setChat(data.chat ?? [])
        setQuickChat(data.quickChat ?? [])
        setLearnedFoods(data.learnedFoods ?? [])
        if (data.replyChannel) setReplyChannel(data.replyChannel)
      },
      async sendDailySummary(date) {
        const totals = consumed(date)
        const budget = budgetFor(date)
        const dayWellness = wellness.find((item) => item.date === date) ?? null
        const latest = [...weighIns].sort((a, b) => b.date.localeCompare(a.date))[0]
        const message = await emit('daily_summary', {
          date,
          consumed: { ...totals, net_carbs: netOf(totals) },
          target: budget?.target ?? null,
          meals: meals.filter((meal) => meal.date === date).map((meal) => ({ id: meal.id, name: meal.name, time: meal.time })),
          activities: activities.filter((item) => item.date === date).map((item) => ({ text: item.text, minutes: item.minutes, kcal: Math.round(item.kcal) })),
          weight_kg: latest?.kg ?? profile?.weightKg ?? null,
          wellness: dayWellness,
          ...(profile ? eatingStyleContext(profile) : {}),
        })
        if (message === 'Sent.') {
          const database = await db()
          await database.put('kv', true, `sent-daily:${date}`)
        }
        return message
      },
      async savePushSubscription(sub) {
        const next = { ...settings, pushSubscription: sub }
        const database = await db()
        await database.put('kv', next, 'settings')
        setSettings(next)
        void emit('push_subscribed', sub)
      },
    }
    // The object closes over the latest state on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, error, profile, settings, meals, activities, weighIns, measurements, wellness, fridge, favorites, lessons, questions, chat, quickChat, learnedFoods, replyChannel, conversationId, adaptation, coach, dismissedNudges])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useApp(): StoreApi {
  const value = useContext(Ctx)
  if (!value) throw new Error('Store missing')
  return value
}
