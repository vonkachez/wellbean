import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { BeanMark } from '../components/BeanMark'
import { EatingStyleEditor } from '../components/EatingStyleEditor'
import { dietRules } from '../data/diets'
import { eatingStyleHint, eatingStyleName } from '../data/eatingStyle'
import { InstallCard } from '../components/InstallCard'
import { MiniBar, MacroRings } from '../components/Rings'
import { Sheet } from '../components/ui'
import { useApp } from '../state/store'
import { addDays, daysBetween, formatPretty, todayKey } from '../lib/dates'
import { formatWeight } from '../lib/format'
import { netOf } from '../lib/nutrients'
import { pickNudge } from '../lib/nudges'
import { scoreRecipes } from '../data/recipes'
import { buildLesson, chooseTopic, ensureLesson, lessonContext } from '../lib/lessonEngine'
import { go } from '../lib/router'

export function Home({ onOpenLesson }: { onOpenLesson: () => void }) {
  const app = useApp()
  const profile = app.profile
  const today = todayKey()
  const budget = app.budgetFor(today)
  const consumed = app.consumed(today)
  const lesson = app.lessons.find((item) => item.date === today)
  const [electrolytesOpen, setElectrolytesOpen] = useState(false)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [writing, setWriting] = useState(false)
  const [styleOpen, setStyleOpen] = useState(false)

  useEffect(() => {
    const on = () => setOffline(!navigator.onLine)
    window.addEventListener('online', on)
    window.addEventListener('offline', on)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', on)
    }
  }, [])

  const dayOfPlan = profile ? Math.max(1, daysBetween(profile.startedAt, today) + 1) : 1
  const wellness = app.wellnessOn(today)
  const nudge = budget
    ? pickNudge({
        now: new Date(),
        dayOfPlan,
        consumed,
        waterMl: wellness.waterMl,
        target: budget.target,
        symptoms: wellness.symptoms,
        hiddenElectrolytes: app.settings.hidden.electrolytes,
        hiddenFiber: app.settings.hidden.fiber,
        hiddenWater: app.settings.hidden.water,
        dismissed: app.dismissedNudges.filter((key) => key.startsWith(`${today}:`)).map((key) => key.slice(today.length + 1)),
        diet: profile?.diet ?? 'keto',
      })
    : null

  useEffect(() => {
    void app.setTodayNudge(nudge ? { date: today, title: nudge.title, body: nudge.body } : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nudge?.id, nudge?.body, today])

  useEffect(() => {
    if (!profile || !budget || lesson || app.settings.hidden.lessons) return
    const yesterday = app.lessons.find((item) => item.date === addDays(today, -1))
    const choice = chooseTopic({
      daysOnPlan: dayOfPlan,
      requested: yesterday?.requestedNext?.trim() || null,
      questions: app.questions,
      lessons: app.lessons,
      nudgeId: nudge?.id ?? null,
      today,
      diet: profile.diet,
    })
    const recent = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)).map((date) => {
      const totals = app.consumed(date)
      return { date, kcal: Math.round(totals.kcal), protein_g: Math.round(totals.protein), net_carb_g: Math.round(netOf(totals)), sodium_mg: Math.round(totals.sodium), logged: app.meals.some((meal) => meal.date === date) }
    })
    setWriting(app.settings.aiProvider !== 'none')
    void ensureLesson(today, () =>
      buildLesson({
        date: today,
        settings: app.settings,
        choice,
        context: lessonContext({
          date: today,
          profile,
          daysOnPlan: dayOfPlan,
          target: budget.target,
          choice,
          recentDays: recent,
          questions: app.questions.slice(-5).map((item) => item.text),
          nudges: nudge ? [nudge.title] : [],
          seen: app.lessons.map((item) => item.topic),
          symptoms: wellness.symptoms,
        }),
      }),
    ).then((row) => {
      setWriting(false)
      if (!app.lessons.some((item) => item.date === today)) void app.saveLesson(row)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, lesson, today, app.settings.aiProvider])

  if (!profile || !budget) return null
  const darkNow = app.settings.theme === 'dark' || (app.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  const streak = app.streak()
  const trend = app.weightTrend()
  const latest = trend[trend.length - 1]
  const weekAgo = trend.find((point) => point.date <= addDays(today, -7)) ?? trend[0]
  const coachMessage = app.coach.messages.find((message) => !app.coach.dismissed.includes(message.id))
  const ideas = scoreRecipes(app.fridge, {
    kcal: budget.target.kcal - consumed.kcal,
    netCarbG: budget.target.netCarbG - netOf(consumed),
    carbG: budget.target.carbG - consumed.carbs,
    proteinG: budget.target.proteinG - consumed.protein,
  }, profile.diet, { id: profile.eatingStyle, groups: profile.foodGroups })
  const nextMeal = ideas.find((idea) => idea.fits) ?? ideas[0]

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 id="screen-title" tabIndex={-1} className="flex items-center gap-2 text-3xl font-bold">
            <BeanMark size={40} />
            WellBean
          </h1>
          <p className="text-muted">{formatPretty(today)}</p>
          {streak.current > 0 ? <p className="text-sm font-bold text-carb">{streak.current}-day log streak</p> : <p className="text-sm text-muted">Log a meal to start a streak.</p>}
        </div>
        <button
          type="button"
          className="min-h-12 min-w-12 rounded-full bg-card"
          aria-label="Toggle color theme"
          onClick={() => void app.updateSettings({ theme: darkNow ? 'light' : 'dark' })}
        >
          {darkNow ? <Sun className="mx-auto" /> : <Moon className="mx-auto" />}
        </button>
      </header>
      {offline ? <p className="rounded-2xl bg-card px-4 py-3 text-sm">Offline. Logging still works.</p> : null}
      <MacroRings consumed={consumed} target={budget.target} />
      {nextMeal ? (
        <div className="rounded-3xl bg-card p-4">
          <div className="text-sm font-bold uppercase tracking-wide text-muted">Next meal</div>
          <div className="mt-1 text-xl font-bold">{nextMeal.recipe.name}</div>
          <p className="text-muted">
            {Math.round(nextMeal.totals.protein)} g protein · {Math.round(nextMeal.net)} g net · {nextMeal.fits ? 'Fits what is left' : 'Tight for what is left'}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="min-h-12 flex-1 rounded-2xl bg-action font-bold text-on-action" onClick={() => void app.eatRecipe(nextMeal.recipe.id, today)}>
              I ate this
            </button>
            <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => go('/plan')}>
              Plan
            </button>
          </div>
        </div>
      ) : null}
      {!app.settings.hidden.lessons ? (
        <button type="button" className="w-full rounded-3xl bg-card p-4 text-left" onClick={onOpenLesson}>
          <div className="text-sm font-bold uppercase tracking-wide text-muted">Today's lesson</div>
          <div className="mt-1 text-2xl font-bold">{writing && !lesson ? 'Writing today’s lesson…' : lesson?.topic ?? 'Preparing today’s lesson'}</div>
          {lesson ? <p className="mt-1 text-muted">{lesson.why}</p> : null}
        </button>
      ) : null}
      <details className="rounded-3xl bg-card p-4">
        <summary className="min-h-12 cursor-pointer text-lg font-bold">More today</summary>
        <div className="mt-3 space-y-3">
          {!app.settings.hidden.weight && latest ? (
            <p className="text-lg">
              Trend {formatWeight(latest.trend, profile.units)}
              {weekAgo && latest.date !== weekAgo.date ? ` · ${formatWeight(latest.trend - weekAgo.trend, profile.units)} vs the earlier trend` : ''}
            </p>
          ) : null}
          <button type="button" className="w-full rounded-2xl bg-paper px-4 py-3 text-left" onClick={() => setStyleOpen(true)}>
            <span className="text-sm font-bold uppercase tracking-wide text-muted">
              {dietRules(profile.diet).name} · {eatingStyleName(profile.eatingStyle)}
            </span>
            <span className="mt-1 block text-sm text-ink">{eatingStyleHint(profile)}</span>
            <span className="mt-1 block text-sm font-bold text-carb">Tap to change eating style</span>
          </button>
          <InstallCard />
          {!app.settings.hidden.electrolytes && dietRules(profile.diet).showSodiumOnHome ? (
            <button type="button" className="w-full rounded-3xl bg-paper p-4 text-left" onClick={() => setElectrolytesOpen((open) => !open)}>
              <MiniBar label="Sodium" value={consumed.sodium} max={budget.target.sodiumMg} color="var(--carb)" />
              {electrolytesOpen ? (
                <div className="mt-3 space-y-3">
                  <MiniBar label="Potassium" value={consumed.potassium} max={budget.target.potassiumMg} color="var(--protein)" />
                  <MiniBar label="Magnesium" value={consumed.magnesium} max={budget.target.magnesiumMg} color="var(--fat)" />
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted">Tap for potassium and magnesium.</p>
              )}
            </button>
          ) : null}
          <button type="button" className="w-full rounded-3xl bg-paper p-4 text-left" onClick={() => go('/chat')}>
            <div className="text-sm font-bold uppercase tracking-wide text-muted">Wellbeing Specialist</div>
            <div className="mt-1 text-xl font-bold">Ask in a sentence</div>
          </button>
          {coachMessage ? (
            <div className="rounded-3xl bg-paper p-4">
              <div className="text-sm font-bold uppercase tracking-wide text-muted">From your specialist</div>
              {coachMessage.title ? <div className="mt-1 text-xl font-bold">{coachMessage.title}</div> : null}
              <p className="mt-1">{coachMessage.body}</p>
              <button type="button" className="mt-3 min-h-12 font-bold text-carb" onClick={() => void app.dismissCoachMessage(coachMessage.id)}>
                Dismiss
              </button>
            </div>
          ) : null}
          {nudge ? (
            <div className="rounded-3xl bg-paper p-4">
              <div className="text-xl font-bold">{nudge.title}</div>
              <p className="mt-1 text-muted">{nudge.body}</p>
              <button type="button" className="mt-3 min-h-12 font-bold text-carb" onClick={() => void app.dismissNudge(nudge.id)}>
                Got it
              </button>
            </div>
          ) : null}
        </div>
      </details>
      <Sheet open={styleOpen} title="Eating style" onClose={() => setStyleOpen(false)}>
        <EatingStyleEditor
          style={profile.eatingStyle}
          base={profile.eatingStyleBase}
          groups={profile.foodGroups}
          onChange={(next) => void app.updateProfile(next)}
        />
      </Sheet>
    </div>
  )
}
