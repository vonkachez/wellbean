import { useState } from 'react'
import { ChevronLeft, ChevronRight, Star, Trash2 } from 'lucide-react'
import { foodAllowed } from '../data/eatingStyle'
import { foodById, searchFoods } from '../data/foods'
import { addDays, formatShort, todayKey } from '../lib/dates'
import { fmtNum } from '../lib/format'
import { netOf, scalePer100 } from '../lib/nutrients'
import { portionFit } from '../lib/portion'
import { activityKcal } from '../lib/budget'
import { Sheet, Stepper } from '../components/ui'
import { useApp } from '../state/store'
import type { Activity, Meal, MealItem } from '../types'

export function LogScreen({ date, onDate }: { date: string; onDate: (date: string) => void }) {
  const app = useApp()
  const meals = app.mealsOn(date)
  const activities = app.activitiesOn(date)
  const budget = app.budgetFor(date)
  const consumed = app.consumed(date)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [portionOpen, setPortionOpen] = useState(false)
  const [activityEdit, setActivityEdit] = useState<Activity | null>(null)
  const hiddenActivity = app.settings.hidden.activity

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" className="min-h-12 min-w-12 rounded-full bg-card" aria-label="Previous day" onClick={() => onDate(addDays(date, -1))}>
          <ChevronLeft className="mx-auto" />
        </button>
        <h1 id="screen-title" tabIndex={-1} className="text-2xl font-bold">
          {date === todayKey() ? 'Today' : formatShort(date)}
        </h1>
        <button type="button" className="min-h-12 min-w-12 rounded-full bg-card" aria-label="Next day" onClick={() => onDate(addDays(date, 1))} disabled={date >= todayKey()}>
          <ChevronRight className="mx-auto" />
        </button>
      </div>
      {budget ? (
        <p className="text-lg">
          {fmtNum(netOf(consumed))} g net of {budget.target.netCarbG} · {Math.round(consumed.kcal)} / {budget.target.kcal} kcal
        </p>
      ) : null}
      <button type="button" className="min-h-14 w-full rounded-2xl bg-card text-lg font-bold" onClick={() => setPortionOpen(true)}>
        How much fits?
      </button>
      {meals.length === 0 ? <p className="rounded-3xl bg-card p-4 text-lg">Nothing logged. Type a meal in the bar, like “2 eggs and bacon”.</p> : null}
      {meals.map((meal) => {
        const totals = scaleSum(meal.items)
        return (
          <button key={meal.id} type="button" className="block w-full rounded-3xl bg-card p-4 text-left" onClick={() => setEditing(meal)}>
            <div className="flex items-center justify-between gap-2">
              <div className="text-xl font-bold">{meal.name}</div>
              <span className="text-sm text-muted">{meal.time}</span>
            </div>
            <p className="mt-1 text-muted">
              {Math.round(totals.kcal)} kcal · {fmtNum(netOf(totals))} g net · {fmtNum(totals.protein)} g protein
            </p>
          </button>
        )
      })}
      {!hiddenActivity && activities.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-xl font-bold">Activity</h2>
          {activities.map((item) => (
            <button key={item.id} type="button" className="block w-full rounded-3xl bg-card p-4 text-left" onClick={() => setActivityEdit(item)}>
              <div className="text-lg font-bold">{item.label}</div>
              <p className="text-muted">
                {item.minutes} min · {Math.round(item.kcal)} kcal extra
              </p>
            </button>
          ))}
        </div>
      ) : null}
      {!app.settings.hidden.water ? <WaterRow date={date} /> : null}
      <Sheet open={!!editing} title="Edit meal" onClose={() => setEditing(null)}>
        {editing ? <MealEditor meal={editing} onClose={() => setEditing(null)} /> : null}
      </Sheet>
      <Sheet open={portionOpen} title="How much fits" onClose={() => setPortionOpen(false)}>
        {budget ? (
          <PortionPicker
            left={{ kcal: budget.target.kcal - consumed.kcal, proteinG: budget.target.proteinG - consumed.protein, fatG: budget.target.fatG - consumed.fat, netCarbG: budget.target.netCarbG - netOf(consumed) }}
            onAdd={async (item) => {
              await app.addMeal({ date, time: new Date().toTimeString().slice(0, 5), name: item.name, items: [item] })
              setPortionOpen(false)
            }}
          />
        ) : null}
      </Sheet>
      <Sheet open={!!activityEdit} title="Edit activity" onClose={() => setActivityEdit(null)}>
        {activityEdit && app.profile ? (
          <div className="space-y-4">
            <Stepper
              label="Minutes"
              value={activityEdit.minutes}
              min={5}
              max={240}
              step={5}
              onChange={(minutes) => {
                const kcal = activityKcal(activityEdit.met, app.profile?.weightKg ?? 70, minutes)
                const next = { ...activityEdit, minutes, kcal }
                setActivityEdit(next)
                void app.updateActivity(next)
              }}
            />
            <button type="button" className="min-h-12 font-bold text-over" onClick={() => { void app.deleteActivity(activityEdit.id); setActivityEdit(null) }}>
              Delete activity
            </button>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}

function scaleSum(items: MealItem[]) {
  return items.reduce(
    (sum, item) => {
      const part = scalePer100(item.per100, item.grams)
      return { kcal: sum.kcal + part.kcal, protein: sum.protein + part.protein, fat: sum.fat + part.fat, carbs: sum.carbs + part.carbs, fiber: sum.fiber + part.fiber, sodium: sum.sodium + part.sodium, potassium: sum.potassium + part.potassium, magnesium: sum.magnesium + part.magnesium }
    },
    { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0, potassium: 0, magnesium: 0 },
  )
}

function MealEditor({ meal, onClose }: { meal: Meal; onClose: () => void }) {
  const app = useApp()
  const current = app.meals.find((item) => item.id === meal.id) ?? meal
  return (
    <div className="space-y-3">
      {current.items.map((item) => {
        const portion = scalePer100(item.per100, item.grams)
        return (
          <div key={item.id} className="rounded-2xl bg-paper p-3">
            <div className="font-bold">{item.name} {item.source === 'ai' ? <span className="ml-1 rounded-full bg-card px-2 py-0.5 text-xs font-bold text-muted">AI</span> : null}</div>
            <input type="range" min={0} max={Math.max(400, item.grams)} value={item.grams} className="w-full accent-action" aria-label={`${item.name} grams`} onChange={(event) => {
              const grams = Number(event.target.value)
              const items = current.items.map((row) => (row.id === item.id ? { ...row, grams } : row))
              void app.updateMeal({ ...current, items })
            }} />
            <div className="text-2xl font-bold tabular-nums">{Math.round(item.grams)} g</div>
            <p className="text-sm text-muted">{Math.round(portion.kcal)} kcal · {fmtNum(netOf(portion))} g net</p>
            <button type="button" className="mt-1 text-sm font-bold text-over" onClick={() => void app.updateMeal({ ...current, items: current.items.filter((row) => row.id !== item.id) })}>
              Remove item
            </button>
          </div>
        )
      })}
      <div className="flex gap-2">
        <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => void app.toggleFavorite(current)}>
          <Star className="mr-1 inline" /> {current.favoriteId ? 'Unfavorite' : 'Save favorite'}
        </button>
        <button type="button" className="min-h-12 rounded-2xl bg-paper px-4" aria-label="Delete meal" onClick={() => { void app.deleteMeal(current.id); onClose() }}>
          <Trash2 />
        </button>
      </div>
    </div>
  )
}

function PortionPicker({
  left,
  onAdd,
}: {
  left: { kcal: number; proteinG: number; fatG: number; netCarbG: number }
  onAdd: (item: MealItem) => void
}) {
  const app = useApp()
  const [query, setQuery] = useState('')
  const [foodId, setFoodId] = useState<string | null>(null)
  const food = foodById(foodId)
  const outside = food && app.profile ? !foodAllowed(food.id, app.profile.foodGroups) : false
  const matches = searchFoods(query, 6)
  const fit = food ? portionFit(food.per100, left, food.serving) : null
  const [grams, setGrams] = useState(0)
  useEffectGrams(fit?.grams ?? 0, foodId, setGrams)
  return (
    <div className="space-y-3">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Food" className="min-h-14 w-full rounded-2xl border border-line px-3 text-lg" aria-label="Search food" />
      {matches.map((match) => (
        <button key={match.food.id} type="button" className={`min-h-12 w-full rounded-2xl px-3 text-left font-bold ${foodId === match.food.id ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => setFoodId(match.food.id)}>
          {match.food.name}
        </button>
      ))}
      {food && fit ? (
        <div>
          {outside ? <p className="text-sm text-muted">Outside your eating style. It still logs.</p> : null}
          <p className="text-lg">{fit.over ? `${capitalize(fit.limit)} is used up. A serving still logs if you want it.` : `${fit.grams} g fits. ${capitalize(fit.limit)} runs out first.`}</p>
          <input type="range" min={0} max={Math.max(fit.grams, food.serving, 20)} value={grams} className="w-full accent-action" aria-label="Grams" onChange={(event) => setGrams(Number(event.target.value))} />
          <div className="text-4xl font-bold tabular-nums">{grams} g</div>
          <button
            type="button"
            className="mt-3 min-h-14 w-full rounded-2xl bg-action font-bold text-on-action"
            onClick={() =>
              onAdd({ id: crypto.randomUUID(), foodId: food.id, name: food.name, grams, per100: food.per100, source: 'offline' })
            }
          >
            Log {grams} g
          </button>
        </div>
      ) : null}
    </div>
  )
}

function useEffectGrams(grams: number, foodId: string | null, setGrams: (grams: number) => void) {
  const [seen, setSeen] = useState<string | null>(null)
  if (foodId !== seen) {
    setSeen(foodId)
    setGrams(grams)
  }
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function WaterRow({ date }: { date: string }) {
  const app = useApp()
  const wellness = app.wellnessOn(date)
  const budget = app.budgetFor(date)
  return (
    <div className="rounded-3xl bg-card p-4">
      <div className="text-lg font-bold">Water {wellness.waterMl} ml</div>
      {budget ? <p className="text-sm text-muted">Target about {budget.target.waterMl} ml</p> : null}
      <div className="mt-3 flex gap-2">
        <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => void app.addWater(date, 250)}>+250</button>
        <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => void app.addWater(date, 500)}>+500</button>
      </div>
    </div>
  )
}
