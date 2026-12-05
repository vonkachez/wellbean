import { useState } from 'react'
import { foodAllowed } from '../data/eatingStyle'
import { searchFoods } from '../data/foods'
import { ingredientLine, scoreRecipes } from '../data/recipes'
import { todayKey } from '../lib/dates'
import { fmtNum } from '../lib/format'
import { netOf } from '../lib/nutrients'
import { GhostButton, PrimaryButton, Sheet } from '../components/ui'
import { useApp } from '../state/store'
import type { Recipe } from '../data/recipes'

export function PlanScreen() {
  const app = useApp()
  const today = todayKey()
  const budget = app.budgetFor(today)
  const consumed = app.consumed(today)
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  if (!budget) return null
  const left = {
    kcal: budget.target.kcal - consumed.kcal,
    netCarbG: budget.target.netCarbG - netOf(consumed),
    proteinG: budget.target.proteinG - consumed.protein,
  }
  const style = app.profile ? { id: app.profile.eatingStyle, groups: app.profile.foodGroups } : undefined
  const ideas = scoreRecipes(app.fridge, { ...left, carbG: budget.target.carbG - consumed.carbs }, app.profile?.diet ?? 'keto', style)
  const matches = query.trim()
    ? searchFoods(query, 8).filter((match) => !style || foodAllowed(match.food.id, style.groups)).slice(0, 5)
    : []
  const blocked = query.trim().length > 0 && matches.length === 0 && searchFoods(query, 5).length > 0
  const yesterdayCount = app.meals.filter((meal) => meal.date === addDaysSafe(today)).length

  return (
    <div className="space-y-4">
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Plan</h1>
      <p className="text-lg text-muted">{fmtNum(Math.max(0, left.netCarbG))} g net carbs left · {Math.round(Math.max(0, left.kcal))} kcal left</p>
      {message ? <p className="rounded-2xl bg-card px-4 py-3">{message}</p> : null}
      <PrimaryButton
        className="w-full"
        onClick={() =>
          void app.sameAsYesterday(today).then((count) => setMessage(count ? `Logged ${count} meal${count === 1 ? '' : 's'} from yesterday.` : 'Yesterday has no meals.'))
        }
      >
        Same as yesterday{yesterdayCount ? '' : ''}
      </PrimaryButton>
      {app.favorites.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">Favorites</h2>
          {app.favorites.map((favorite) => (
            <button key={favorite.id} type="button" className="min-h-14 w-full rounded-2xl bg-card px-4 text-left text-lg font-bold" onClick={() => void app.logFavorite(favorite, today).then(() => setMessage(`Logged ${favorite.name}.`))}>
              {favorite.name}
            </button>
          ))}
        </section>
      ) : null}
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Fridge</h2>
        {app.fridge.length === 0 ? <p className="text-muted">Nothing stored yet. Add what you bought and meal ideas will use it.</p> : null}
        {app.fridge.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-card px-3 py-2">
            <div>
              <div className="font-bold">{item.name}</div>
              <div className="text-sm text-muted">{Math.round(item.grams)} g</div>
            </div>
            <button type="button" className="min-h-12 rounded-xl bg-paper px-3 font-bold" onClick={() => void app.setFridgeGrams(item.id, 0)}>
              Remove
            </button>
          </div>
        ))}
        <GhostButton className="w-full" onClick={() => setAdding(true)}>Add groceries</GhostButton>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">{app.fridge.length ? 'From the fridge' : 'Fits the budget'}</h2>
        {ideas.length === 0 ? <p className="text-muted">No saved meals match this diet and eating style.</p> : null}
        {ideas.slice(0, 6).map((idea) => (
          <button key={idea.recipe.id} type="button" className="block w-full rounded-3xl bg-card p-4 text-left" onClick={() => setRecipe(idea.recipe)}>
            <div className="text-xl font-bold">{idea.recipe.name}</div>
            <p className="text-muted">
              {Math.round(idea.totals.protein)} g protein · {fmtNum(idea.net)} g net · {Math.round(idea.totals.kcal)} kcal · {idea.fits ? 'Fits today' : 'Tight today'}
              {app.fridge.length ? ` · ${Math.round(idea.match * 100)}% in the fridge` : ''}
            </p>
          </button>
        ))}
      </section>
      <Sheet open={adding} title="Add groceries" onClose={() => setAdding(false)}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a food" className="min-h-14 w-full rounded-2xl border border-line px-3 text-lg" aria-label="Grocery search" />
        <div className="mt-3 space-y-2">
          {blocked ? <p className="text-sm text-muted">That food is outside your eating style. You can still log it from the meal screen.</p> : null}
          {matches.map((match) => (
            <button key={match.food.id} type="button" className="min-h-12 w-full rounded-2xl bg-paper px-3 text-left font-bold" onClick={() => { void app.addFridge({ foodId: match.food.id, name: match.food.name, grams: match.food.serving }); setQuery(''); setAdding(false) }}>
              Add {match.food.servingLabel} of {match.food.name}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={!!recipe} title={recipe?.name ?? 'Meal'} onClose={() => setRecipe(null)}>
        {recipe ? (
          <div className="space-y-3">
            <p className="text-muted">{recipe.minutes} min</p>
            <ul className="space-y-1">
              {recipe.ingredients.map((item) => (
                <li key={`${item.foodId}-${item.grams}`}>{ingredientLine(item.foodId, item.grams)}</li>
              ))}
            </ul>
            <ol className="list-decimal space-y-1 pl-5">
              {recipe.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <PrimaryButton className="w-full" onClick={() => void app.eatRecipe(recipe.id, today).then(() => { setMessage(`Logged ${recipe.name}.`); setRecipe(null) })}>
              I ate this
            </PrimaryButton>
            <GhostButton className="w-full" onClick={() => void app.addRecipeToFridge(recipe.id).then(() => setMessage('Ingredients added to the fridge.'))}>
              Put ingredients in the fridge
            </GhostButton>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}

function addDaysSafe(today: string): string {
  const [y, m, d] = today.split('-').map(Number)
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, 12)
  date.setDate(date.getDate() - 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
