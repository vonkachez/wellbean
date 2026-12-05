import { useEffect, useMemo, useState } from 'react'
import { defaultEatingChoice, eatingStyleContext, foodAllowed } from '../data/eatingStyle'
import { foodById, searchFoods, type Food } from '../data/foods'
import { scoreRecipes } from '../data/recipes'
import { activityKcal } from '../lib/budget'
import { explainActivity, type ActivityDraft } from '../lib/activity'
import { netOf, scalePer100, type Nutrients } from '../lib/nutrients'
import { fmtNum } from '../lib/format'
import { answerQuestion, ruleAnswer, type QuestionContext } from '../lib/ai'
import { portionFit } from '../lib/portion'
import { parseClause, type DraftItem } from '../lib/parseFood'
import { hasParserKey, parseMealWithAi } from '../lib/aiParse'
import { clarificationChips, gramsFromMeasure, unitChoices, unitKindFor } from '../lib/portionUnits'
import { resolveLocal } from '../lib/resolve'
import { searchUsda } from '../lib/usda'
import { foodKey, lookupFood, requestGrokFood, usdaIsConfident } from '../lib/foodLookup'
import { nowTime } from '../lib/dates'
import { uid } from '../lib/number'
import { GhostButton, PrimaryButton, Sheet } from '../components/ui'
import { useApp } from '../state/store'
import type { MealItem } from '../types'

const ZERO: Nutrients = { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0, potassium: 0, magnesium: 0 }

export function ResolveSheet({ text, date, onClose, onDone }: { text: string; date: string; onClose: () => void; onDone: (message: string) => void }) {
  const app = useApp()
  const initial = useMemo(() => resolveLocal(text), [text])
  const [items, setItems] = useState<DraftItem[]>(initial.kind === 'food' || initial.kind === 'mixed' ? initial.items : [])
  const [activities, setActivities] = useState<ActivityDraft[]>(initial.kind === 'activity' || initial.kind === 'mixed' ? initial.activities : [])
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [parseNote, setParseNote] = useState('')
  const budget = app.budgetFor(date)
  const consumed = app.consumed(date)
  const weight = app.profile?.weightKg ?? 70

  useEffect(() => {
    if (initial.kind !== 'food' && initial.kind !== 'mixed') return
    let cancel = false
    void (async () => {
      let working = initial.items
      if (!hasParserKey(app.settings)) setParseNote('Add your Grok key in Settings for smarter logging.')
      else {
        setReading(true)
        const parsed = await parseMealWithAi(text, app.settings)
        if (cancel) return
        if (parsed?.length) working = parsed
        else setParseNote('Add your Grok key in Settings for smarter logging.')
        setItems(working)
        setReading(false)
      }
      for (const item of working) {
        if (item.per100 && item.source === 'offline' && item.confidence >= 0.72) continue
        const hit = await lookupFood(item.query || item.name, {
          learned: (query) => app.learnedFoods.find((food) => food.id === foodKey(query) || food.queries.some((entry) => foodKey(entry) === foodKey(query))) ?? null,
          offline: (query) => {
            const top = searchFoods(query, 1)[0]
            if (!top) return null
            return { id: top.food.id, name: top.food.name, per100: top.food.per100, score: top.score, hasPortions: Object.keys(top.food.units).length > 0 }
          },
          usda: async (query) => {
            const found = await searchUsda(query, app.settings.usdaKey)
            if (!found) return null
            return { name: found.name, per100: found.per100, confident: usdaIsConfident(query, found.name) }
          },
          grok: (query, correction) => requestGrokFood(app.settings, query, correction),
          hasKey: hasParserKey(app.settings),
        })
        if (cancel || !hit) continue
        if (hit.save) await app.saveLearnedFood(hit.save)
        setItems((prev) => prev.map((row) => row.key === item.key ? {
          ...row,
          name: hit.name,
          per100: hit.per100,
          source: hit.source === 'ai' ? 'ai' : hit.source === 'usda' ? 'usda' : 'offline',
          estimate: hit.source === 'ai',
          confidence: hit.confidence,
          portions: hit.portions,
          densityGPerMl: hit.densityGPerMl,
          foodId: hit.source === 'offline' ? row.foodId : null,
        } : row))
      }
    })()
    return () => {
      cancel = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  useEffect(() => {
    if (initial.kind !== 'ask') return
    const remaining = budget
      ? { kcal: budget.target.kcal - consumed.kcal, proteinG: budget.target.proteinG - consumed.protein, fatG: budget.target.fatG - consumed.fat, netCarbG: budget.target.netCarbG - netOf(consumed) }
      : { kcal: 0, proteinG: 0, fatG: 0, netCarbG: 0 }
    const fallback = ruleAnswer(initial.question, remaining, app.profile?.foodGroups)
    setAnswer(fallback)
    const style = eatingStyleContext(app.profile ?? defaultEatingChoice())
    const context: QuestionContext = {
      schema_version: '1.0',
      kind: 'question',
      question: initial.question,
      remaining: { calories: Math.round(remaining.kcal), protein_g: Math.round(remaining.proteinG), fat_g: Math.round(remaining.fatG), net_carb_g: Math.round(remaining.netCarbG) },
      profile_summary: app.profile ? `${app.profile.sex}, ${app.profile.age}, cap ${app.profile.netCarbCap}g net carbs` : '',
      ...style,
    }
    void answerQuestion(app.settings, context).then((ai) => {
      if (ai) setAnswer(ai)
    })
    void app.addQuestion(date, initial.question, fallback)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const askFood = initial.kind === 'ask' && initial.foodQuery ? searchFoods(initial.foodQuery, 1)[0]?.food : undefined

  async function logFood(list: DraftItem[]) {
    const ready = list.filter((item) => item.per100)
    if (!ready.length) return
    setBusy(true)
    const mealItems: MealItem[] = ready.map((item) => ({
      id: uid(),
      foodId: item.foodId,
      name: item.estimate ? `${item.name} (estimate)` : item.name,
      grams: item.grams,
      per100: item.per100 ?? ZERO,
      source: item.source,
    }))
    await app.addMeal({ date, time: nowTime(), name: '', items: mealItems })
    const totals = mealItems.reduce((sum, item) => sum + scalePer100(item.per100, item.grams).kcal, 0)
    onDone(`Logged ${mealItems.length} item${mealItems.length === 1 ? '' : 's'}, about ${Math.round(totals)} kcal.`)
    setBusy(false)
    onClose()
  }

  async function logActivity(list: ActivityDraft[]) {
    setBusy(true)
    for (const draft of list) {
      const kcal = activityKcal(draft.met, weight, draft.minutes)
      await app.addActivity({ date, time: nowTime(), text: draft.text, label: draft.label, met: draft.met, minutes: draft.minutes, kcal })
    }
    const added = Math.round(list.reduce((sum, draft) => sum + activityKcal(draft.met, weight, draft.minutes), 0))
    onDone(`Added about ${added} kcal. Net carbs stay capped.`)
    setBusy(false)
    onClose()
  }

  return (
    <Sheet open title={titleFor(initial.kind)} onClose={onClose}>
      {initial.kind === 'ask' ? (
        <div className="space-y-4">
          <p className="text-lg leading-relaxed">{answer || 'Checking the budget…'}</p>
          {askFood && budget ? (
            <PortionBlock
              food={askFood}
              left={{
                kcal: budget.target.kcal - consumed.kcal,
                proteinG: budget.target.proteinG - consumed.protein,
                fatG: budget.target.fatG - consumed.fat,
                netCarbG: budget.target.netCarbG - netOf(consumed),
              }}
              onAdd={(grams) => void logFood([{ ...parseClause(askFood.name, 'ask'), grams, per100: askFood.per100, foodId: askFood.id, name: askFood.name, source: 'offline', confidence: 1 }])}
            />
          ) : null}
          <GhostButton className="w-full" onClick={onClose}>
            Close
          </GhostButton>
        </div>
      ) : null}

      {initial.kind === 'plan' ? (
        <PlanResult queries={initial.queries} date={date} onClose={onClose} onDone={onDone} />
      ) : null}

      {(initial.kind === 'food' || initial.kind === 'mixed') && (
        <div className="space-y-4">
          {parseNote ? <p className="rounded-2xl bg-paper px-3 py-2 text-sm text-muted">{parseNote}</p> : null}
          {reading ? <p className="text-sm font-bold text-muted">Reading the meal…</p> : null}
          {items.map((item) => (
            <ItemEditor key={item.key} item={item} onChange={(next) => setItems((prev) => prev.map((row) => (row.key === item.key ? next : row)))} onRemove={() => setItems((prev) => prev.filter((row) => row.key !== item.key))} />
          ))}
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl bg-paper font-bold"
            onClick={() => setItems((prev) => [...prev, { ...parseClause('food', `add${prev.length}`), name: '', query: '', foodId: null, per100: null, confidence: 0, assumptions: [], question: null }])}
          >
            Add an item
          </button>
          {activities.map((draft, index) => (
            <ActivityEditor key={`${draft.label}-${index}`} draft={draft} weightKg={weight} onChange={(next) => setActivities((prev) => prev.map((row, rowIndex) => (rowIndex === index ? next : row)))} />
          ))}
          <PrimaryButton className="w-full" disabled={busy || !items.some((item) => item.per100)} onClick={() => void saveAll()}>
            {initial.kind === 'mixed' ? 'Log both' : 'Log everything'}
          </PrimaryButton>
        </div>
      )}

      {initial.kind === 'activity' ? (
        <div className="space-y-4">
          {activities.map((draft, index) => (
            <ActivityEditor key={`${draft.label}-${index}`} draft={draft} weightKg={weight} onChange={(next) => setActivities((prev) => prev.map((row, rowIndex) => (rowIndex === index ? next : row)))} />
          ))}
          <PrimaryButton className="w-full" disabled={busy} onClick={() => void logActivity(activities)}>
            Add to today
          </PrimaryButton>
        </div>
      ) : null}
    </Sheet>
  )

  async function saveAll() {
    if (items.length) await logFood(items)
    if (activities.length && initial.kind === 'mixed') await logActivity(activities)
  }
}

function titleFor(kind: string): string {
  if (kind === 'ask') return 'Answer'
  if (kind === 'plan') return 'Meals from this'
  if (kind === 'activity') return 'Activity'
  return 'Check this'
}

function withMeasure(item: DraftItem, quantity: number, unit: string, assumption?: string): DraftItem {
  const food = foodById(item.foodId)
  return {
    ...item,
    quantity,
    unit,
    unitKind: unitKindFor(item.name, unit),
    grams: gramsFromMeasure({ quantity, unit, name: item.name, food: food ?? null }),
    question: null,
    confidence: Math.max(item.confidence, 0.9),
    assumptions: assumption ? [assumption] : item.assumptions,
  }
}

function ItemEditor({ item, onChange, onRemove }: { item: DraftItem; onChange: (item: DraftItem) => void; onRemove: () => void }) {
  const [query, setQuery] = useState('')
  const matches = query.trim() ? searchFoods(query, 5) : []
  const portion = item.per100 ? scalePer100(item.per100, item.grams) : null
  const choices = unitChoices(item.unitKind, foodById(item.foodId) ?? null)
  const chips = clarificationChips(item)
  const unitLabel = choices.find((choice) => choice.unit === item.unit)?.label ?? item.unit
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor={`name-${item.key}`}>Food name</label>
          <input id={`name-${item.key}`} value={item.name} className="w-full bg-transparent text-lg font-bold outline-none" onChange={(event) => onChange({ ...item, name: event.target.value })} />
          <div className="text-sm text-muted">{item.source === 'ai' ? 'AI' : item.estimate ? 'Estimate' : item.source === 'usda' ? 'USDA' : item.source === 'offline' ? 'Offline table' : 'Needs numbers'}</div>
        </div>
        <button type="button" className="min-h-10 px-2 text-sm font-bold text-over" onClick={onRemove}>
          Remove
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label className="sr-only" htmlFor={`amount-${item.key}`}>Amount</label>
        <input id={`amount-${item.key}`} inputMode="decimal" value={item.quantity} className="min-h-12 w-24 rounded-2xl border border-line bg-card px-3 text-2xl font-bold" onChange={(event) => onChange(withMeasure(item, Number(event.target.value) || 0, item.unit))} />
        <div className="text-lg font-bold">{unitLabel}</div>
      </div>
      {item.portions && item.portions.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {item.portions.map((portion) => (
            <button key={portion.label} type="button" className="min-h-10 rounded-full bg-card px-3 text-sm font-bold" onClick={() => onChange({ ...item, grams: portion.grams, quantity: portion.grams, unit: 'g', unitKind: 'mass' })}>
              {portion.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {choices.map((choice) => (
          <button key={choice.unit} type="button" className={`min-h-10 rounded-full px-3 text-sm font-bold ${item.unit === choice.unit ? 'bg-action text-on-action' : 'bg-card'}`} onClick={() => onChange(withMeasure(item, item.quantity, choice.unit))}>
            {choice.label}
          </button>
        ))}
      </div>
      {item.question && chips.length > 0 ? <p className="mt-3 text-sm font-bold">{item.question}</p> : null}
      {chips.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button key={chip.label} type="button" className="min-h-10 rounded-full bg-card px-3 text-sm font-bold" onClick={() => onChange(chip.assumption ? { ...withMeasure(item, item.quantity, item.unit, chip.assumption), question: null } : withMeasure(item, chip.quantity, chip.unit))}>
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
      {!item.question && item.assumptions[0] ? (
        <label className="mt-3 block text-sm font-bold text-muted">
          Assumption
          <input className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-card px-3 text-base text-ink" value={item.assumptions[0]} onChange={(event) => onChange({ ...item, assumptions: [event.target.value] })} />
        </label>
      ) : null}
      {item.unit !== 'g' ? <p className="mt-2 text-sm text-muted">About {fmtNum(item.grams)} g for the nutrition math.</p> : null}
      {portion ? (
        <p className="mt-1 text-sm text-muted">
          {Math.round(portion.kcal)} kcal · {fmtNum(netOf(portion))} g net · {fmtNum(portion.protein)} g protein · {fmtNum(portion.fat)} g fat
        </p>
      ) : (
        <ManualBits item={item} onChange={onChange} />
      )}
      <label className="mt-3 block text-sm font-bold text-muted" htmlFor={`swap-${item.key}`}>
        Change food
      </label>
      <input id={`swap-${item.key}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search foods" className="min-h-12 w-full rounded-2xl border border-line bg-card px-3" />
      {matches.map((match) => (
        <button
          key={match.food.id}
          type="button"
          className="mt-2 min-h-12 w-full rounded-2xl bg-card px-3 text-left font-bold"
          onClick={() => {
            onChange({ ...item, foodId: match.food.id, name: match.food.name, per100: match.food.per100, source: 'offline', confidence: 1, alternatives: [] })
            setQuery('')
          }}
        >
          {match.food.name}
        </button>
      ))}
      {item.alternatives.length > 0 && !query ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {item.alternatives.map((alt) => (
            <button
              key={alt.id}
              type="button"
              className="min-h-10 rounded-full bg-card px-3 text-sm font-bold"
              onClick={() => {
                const food = foodById(alt.id)
                if (!food) return
                onChange({ ...item, foodId: food.id, name: food.name, per100: food.per100, source: 'offline', confidence: 1, alternatives: [] })
              }}
            >
              {alt.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ManualBits({ item, onChange }: { item: DraftItem; onChange: (item: DraftItem) => void }) {
  const per = item.per100 ?? ZERO
  function setField(field: keyof Nutrients, value: number) {
    const next = { ...per, [field]: item.grams > 0 ? (value / item.grams) * 100 : value }
    onChange({ ...item, per100: next, source: 'manual' })
  }
  const shown = scalePer100(per, item.grams || 100)
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {([
        ['kcal', 'Calories'],
        ['carbs', 'Carbs'],
        ['fiber', 'Fiber'],
        ['protein', 'Protein'],
        ['fat', 'Fat'],
      ] as const).map(([field, label]) => (
        <label key={field} className="text-sm font-bold text-muted">
          {label}
          <input
            inputMode="decimal"
            className="mt-1 min-h-12 w-full rounded-xl border border-line bg-card px-2 text-lg text-ink"
            value={field === 'kcal' ? Math.round(shown.kcal) : shown[field]}
            onChange={(event) => setField(field, Number(event.target.value) || 0)}
          />
        </label>
      ))}
    </div>
  )
}

function ActivityEditor({ draft, weightKg, onChange }: { draft: ActivityDraft; weightKg: number; onChange: (draft: ActivityDraft) => void }) {
  const explained = explainActivity(draft, weightKg)
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="text-lg font-bold">{draft.label}</div>
      <label className="mt-2 block text-sm font-bold text-muted" htmlFor={`min-${draft.label}`}>
        Minutes
      </label>
      <input id={`min-${draft.label}`} type="range" min={5} max={180} value={draft.minutes} className="w-full accent-action" onChange={(event) => onChange({ ...draft, minutes: Number(event.target.value), assumedDuration: false })} />
      <div className="text-3xl font-bold tabular-nums">{draft.minutes} min</div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{explained.sentence}</p>
    </div>
  )
}

function PortionBlock({ food, left, onAdd }: { food: Food; left: { kcal: number; proteinG: number; fatG: number; netCarbG: number }; onAdd: (grams: number) => void }) {
  const app = useApp()
  const outside = app.profile ? !foodAllowed(food.id, app.profile.foodGroups) : false
  const fit = portionFit(food.per100, left, food.serving)
  const [grams, setGrams] = useState(fit.over ? 0 : fit.grams)
  const portion = scalePer100(food.per100, grams)
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="text-lg font-bold">{food.name}</div>
      {outside ? <p className="mt-1 text-sm text-muted">Outside your eating style. The grams still log if you ate it.</p> : null}
      <p className="mt-1 text-lg">
        {fit.over ? `The ${fit.limit} budget is used up.` : `${fit.grams} g fits. ${fit.limit === 'a usual serving' ? 'Nothing else is tight.' : `${capitalize(fit.limit)} runs out first.`}`}
      </p>
      <input type="range" min={0} max={Math.max(fit.grams, food.serving, 30)} value={grams} className="mt-3 w-full accent-action" aria-label="Portion grams" onChange={(event) => setGrams(Number(event.target.value))} />
      <div className="text-3xl font-bold tabular-nums">{grams} g</div>
      <p className="text-sm text-muted">
        {Math.round(portion.kcal)} kcal · {fmtNum(netOf(portion))} g net · {fmtNum(portion.fat)} g fat · {fmtNum(portion.protein)} g protein
      </p>
      <PrimaryButton className="mt-3 w-full" onClick={() => onAdd(grams)} disabled={grams <= 0}>
        Log this amount
      </PrimaryButton>
    </div>
  )
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function PlanResult({ queries, date, onClose, onDone }: { queries: string[]; date: string; onClose: () => void; onDone: (message: string) => void }) {
  const app = useApp()
  const foods = queries
    .map((query) => ({ query, match: searchFoods(query, 1)[0]?.food }))
    .filter((row): row is { query: string; match: Food } => !!row.match)
  const budget = app.budgetFor(date)
  const consumed = app.consumed(date)
  const ideas = budget
    ? scoreRecipes(
        app.fridge,
        {
          kcal: budget.target.kcal - consumed.kcal,
          netCarbG: budget.target.netCarbG - netOf(consumed),
          proteinG: budget.target.proteinG - consumed.protein,
        },
        app.profile?.diet ?? 'keto',
        app.profile ? { id: app.profile.eatingStyle, groups: app.profile.foodGroups } : undefined,
      ).slice(0, 4)
    : []
  return (
    <div className="space-y-3">
      <p className="text-muted">Matched {foods.length} of {queries.length}. Add them to the fridge, or log a meal that fits.</p>
      {foods.map((row) => (
        <div key={row.match.id} className="flex items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2">
          <span className="font-bold">
            {row.match.name}
            {app.profile && !foodAllowed(row.match.id, app.profile.foodGroups) ? <span className="ml-2 text-sm font-normal text-muted">Outside your eating style</span> : null}
          </span>
          <button type="button" className="min-h-12 rounded-xl bg-card px-3 font-bold" onClick={() => void app.addFridge({ foodId: row.match.id, name: row.match.name, grams: row.match.serving })}>
            Add {Math.round(row.match.serving)} g
          </button>
        </div>
      ))}
      {ideas.map((idea) => (
        <button key={idea.recipe.id} type="button" className="block w-full rounded-2xl bg-paper px-3 py-3 text-left" onClick={() => void app.eatRecipe(idea.recipe.id, date).then(() => { onDone(`Logged ${idea.recipe.name}.`); onClose() })}>
          <div className="text-lg font-bold">{idea.recipe.name}</div>
          <div className="text-sm text-muted">
            {Math.round(idea.totals.kcal)} kcal · {fmtNum(idea.net)} g net · {idea.fits ? 'Fits today' : 'Tight for today'}
          </div>
        </button>
      ))}
      <GhostButton className="w-full" onClick={onClose}>
        Done
      </GhostButton>
    </div>
  )
}
