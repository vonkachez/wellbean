import type { DietId } from './diets'
import { foodAllowed, foodGroupsOf, type EatingStyleId, type FoodGroupMap } from './eatingStyle'
import { foodById } from './foods'
import { netOf, scalePer100, sumPortions, type Nutrients } from '../lib/nutrients'

export type Recipe = {
  id: string
  name: string
  minutes: number
  tags: string[]
  steps: string[]
  ingredients: { foodId: string; grams: number }[]
}

export const RECIPES: Recipe[] = [
  { id: 'bacon-eggs', name: 'Bacon and eggs', minutes: 15, tags: ['breakfast'], steps: ['Cook the bacon.', 'Fry the eggs in a spoon of the fat.', 'Salt to taste.'], ingredients: [{ foodId: 'egg-whole', grams: 100 }, { foodId: 'bacon-cooked', grams: 16 }, { foodId: 'butter', grams: 5 }] },
  { id: 'eggs-avocado', name: 'Eggs and avocado', minutes: 10, tags: ['breakfast'], steps: ['Fry or scramble the eggs in butter.', 'Add half an avocado and a pinch of salt.'], ingredients: [{ foodId: 'egg-whole', grams: 100 }, { foodId: 'avocado', grams: 75 }, { foodId: 'butter', grams: 5 }, { foodId: 'salt', grams: 0.3 }] },
  { id: 'cheese-omelet', name: 'Cheese and spinach omelet', minutes: 12, tags: ['breakfast'], steps: ['Wilt the spinach in butter.', 'Add eggs and cheddar, then fold.'], ingredients: [{ foodId: 'egg-whole', grams: 100 }, { foodId: 'cheddar', grams: 28 }, { foodId: 'spinach', grams: 40 }, { foodId: 'butter', grams: 10 }] },
  { id: 'feta-omelet', name: 'Spinach feta omelet', minutes: 12, tags: ['breakfast'], steps: ['Soften spinach in olive oil.', 'Add eggs and feta and fold.'], ingredients: [{ foodId: 'egg-whole', grams: 100 }, { foodId: 'spinach', grams: 40 }, { foodId: 'feta', grams: 28 }, { foodId: 'olive-oil', grams: 7 }] },
  { id: 'yogurt-berries', name: 'Yogurt with raspberries', minutes: 3, tags: ['breakfast', 'snack'], steps: ['Stir berries and a few almonds into the yogurt.'], ingredients: [{ foodId: 'greek-yogurt', grams: 100 }, { foodId: 'raspberries', grams: 40 }, { foodId: 'almonds', grams: 10 }] },
  { id: 'coffee-cream', name: 'Coffee with heavy cream', minutes: 2, tags: ['snack'], steps: ['Pour hot coffee and stir in the cream.'], ingredients: [{ foodId: 'coffee', grams: 240 }, { foodId: 'heavy-cream', grams: 30 }] },
  { id: 'bunless-burger', name: 'Bunless cheeseburger', minutes: 15, tags: ['dinner'], steps: ['Brown the beef.', 'Top with cheddar.', 'Serve on lettuce with tomato, pickle, and mayo.'], ingredients: [{ foodId: 'ground-beef-80', grams: 113 }, { foodId: 'cheddar', grams: 28 }, { foodId: 'lettuce', grams: 30 }, { foodId: 'tomato', grams: 30 }, { foodId: 'mayo', grams: 14 }, { foodId: 'pickle', grams: 20 }] },
  { id: 'chicken-broccoli', name: 'Chicken thigh and broccoli', minutes: 30, tags: ['dinner'], steps: ['Roast or pan-cook the thigh.', 'Cook broccoli in olive oil and salt.'], ingredients: [{ foodId: 'chicken-thigh', grams: 140 }, { foodId: 'broccoli', grams: 150 }, { foodId: 'olive-oil', grams: 10 }, { foodId: 'salt', grams: 0.4 }] },
  { id: 'salmon-asparagus', name: 'Salmon and asparagus', minutes: 20, tags: ['dinner'], steps: ['Roast salmon and asparagus.', 'Finish with butter and lemon.'], ingredients: [{ foodId: 'salmon', grams: 150 }, { foodId: 'asparagus', grams: 134 }, { foodId: 'butter', grams: 10 }, { foodId: 'lemon', grams: 10 }] },
  { id: 'tuna-salad', name: 'Tuna salad', minutes: 8, tags: ['lunch'], steps: ['Mix tuna, mayo, celery, and a pinch of salt.'], ingredients: [{ foodId: 'tuna-canned', grams: 112 }, { foodId: 'mayo', grams: 20 }, { foodId: 'celery', grams: 40 }, { foodId: 'salt', grams: 0.3 }] },
  { id: 'cobb-salad', name: 'Cobb-style salad', minutes: 15, tags: ['lunch'], steps: ['Slice chicken, bacon, egg, and avocado over romaine.', 'Add cheddar and olive oil.'], ingredients: [{ foodId: 'chicken-breast', grams: 100 }, { foodId: 'bacon-cooked', grams: 16 }, { foodId: 'egg-whole', grams: 50 }, { foodId: 'avocado', grams: 50 }, { foodId: 'cheddar', grams: 20 }, { foodId: 'lettuce', grams: 47 }, { foodId: 'olive-oil', grams: 7 }] },
  { id: 'steak-mushrooms', name: 'Steak and mushrooms', minutes: 20, tags: ['dinner'], steps: ['Sear the sirloin.', 'Cook mushrooms in the same butter.'], ingredients: [{ foodId: 'sirloin', grams: 170 }, { foodId: 'mushroom', grams: 100 }, { foodId: 'butter', grams: 10 }] },
  { id: 'pork-zucchini', name: 'Pork chop and zucchini', minutes: 25, tags: ['dinner'], steps: ['Brown the chop.', 'Cook zucchini in olive oil beside it.'], ingredients: [{ foodId: 'pork-chop', grams: 140 }, { foodId: 'zucchini', grams: 180 }, { foodId: 'olive-oil', grams: 10 }] },
  { id: 'chicken-caesar', name: 'Chicken Caesar, no croutons', minutes: 15, tags: ['lunch'], steps: ['Slice the chicken over romaine.', 'Toss with parmesan, mayo, and anchovy.'], ingredients: [{ foodId: 'chicken-breast', grams: 120 }, { foodId: 'lettuce', grams: 60 }, { foodId: 'parmesan', grams: 10 }, { foodId: 'mayo', grams: 15 }, { foodId: 'anchovy', grams: 4 }] },
  { id: 'egg-salad', name: 'Egg salad', minutes: 15, tags: ['lunch'], steps: ['Chop the eggs.', 'Fold in mayo, mustard, and celery.'], ingredients: [{ foodId: 'egg-whole', grams: 100 }, { foodId: 'mayo', grams: 15 }, { foodId: 'mustard', grams: 5 }, { foodId: 'celery', grams: 30 }] },
  { id: 'shrimp-zucchini', name: 'Shrimp and zucchini', minutes: 15, tags: ['dinner'], steps: ['Saute garlic in olive oil.', 'Add shrimp and zucchini until just cooked.'], ingredients: [{ foodId: 'shrimp', grams: 120 }, { foodId: 'zucchini', grams: 180 }, { foodId: 'olive-oil', grams: 10 }, { foodId: 'garlic', grams: 3 }] },
  { id: 'beef-cauli', name: 'Beef and cauliflower rice', minutes: 20, tags: ['dinner'], steps: ['Brown the beef.', 'Stir in cauliflower rice and cheddar.'], ingredients: [{ foodId: 'ground-beef-80', grams: 113 }, { foodId: 'cauli-rice', grams: 150 }, { foodId: 'cheddar', grams: 20 }, { foodId: 'olive-oil', grams: 7 }] },
  { id: 'sausage-peppers', name: 'Sausage and peppers', minutes: 20, tags: ['dinner'], steps: ['Brown the sausage.', 'Cook the pepper in olive oil and combine.'], ingredients: [{ foodId: 'italian-sausage', grams: 75 }, { foodId: 'bell-pepper', grams: 80 }, { foodId: 'olive-oil', grams: 7 }] },
  { id: 'salmon-cream', name: 'Salmon with cream and spinach', minutes: 20, tags: ['dinner'], steps: ['Cook the salmon in butter.', 'Wilt spinach in cream and spoon it over.'], ingredients: [{ foodId: 'salmon', grams: 150 }, { foodId: 'heavy-cream', grams: 30 }, { foodId: 'butter', grams: 5 }, { foodId: 'spinach', grams: 40 }] },
  { id: 'chicken-soup', name: 'Chicken soup', minutes: 20, tags: ['lunch'], steps: ['Simmer chicken in broth.', 'Add spinach at the end and salt it.'], ingredients: [{ foodId: 'chicken-breast', grams: 100 }, { foodId: 'bone-broth', grams: 360 }, { foodId: 'spinach', grams: 40 }, { foodId: 'salt', grams: 0.3 }] },
  { id: 'lettuce-tacos', name: 'Lettuce tacos', minutes: 15, tags: ['dinner'], steps: ['Brown the beef.', 'Spoon into lettuce with cheddar, sour cream, and hot sauce.'], ingredients: [{ foodId: 'ground-beef-80', grams: 100 }, { foodId: 'lettuce', grams: 47 }, { foodId: 'cheddar', grams: 28 }, { foodId: 'sour-cream', grams: 20 }, { foodId: 'hot-sauce', grams: 5 }] },
  { id: 'caprese', name: 'Mozzarella and tomato', minutes: 5, tags: ['lunch'], steps: ['Slice mozzarella and tomato.', 'Dress with olive oil and salt.'], ingredients: [{ foodId: 'mozzarella', grams: 56 }, { foodId: 'tomato', grams: 80 }, { foodId: 'olive-oil', grams: 7 }, { foodId: 'salt', grams: 0.3 }] },
  { id: 'salmon-rolls', name: 'Smoked salmon rolls', minutes: 5, tags: ['lunch', 'snack'], steps: ['Spread cream cheese on the salmon.', 'Roll around cucumber sticks.'], ingredients: [{ foodId: 'salmon-smoked', grams: 60 }, { foodId: 'cream-cheese', grams: 30 }, { foodId: 'cucumber', grams: 50 }] },
  { id: 'wings', name: 'Chicken wings', minutes: 35, tags: ['dinner'], steps: ['Roast the wings.', 'Toss with butter and hot sauce.'], ingredients: [{ foodId: 'chicken-wing', grams: 136 }, { foodId: 'hot-sauce', grams: 10 }, { foodId: 'butter', grams: 10 }] },
  { id: 'beef-bowl', name: 'Beef bowl with avocado', minutes: 15, tags: ['dinner'], steps: ['Brown the beef.', 'Top with cheddar, sour cream, and avocado.'], ingredients: [{ foodId: 'ground-beef-80', grams: 113 }, { foodId: 'cheddar', grams: 28 }, { foodId: 'sour-cream', grams: 30 }, { foodId: 'avocado', grams: 40 }] },
  { id: 'turkey-boats', name: 'Turkey cucumber boats', minutes: 8, tags: ['lunch'], steps: ['Mix turkey, mayo, and cheddar.', 'Spoon into cucumber halves.'], ingredients: [{ foodId: 'turkey-breast', grams: 85 }, { foodId: 'cucumber', grams: 100 }, { foodId: 'mayo', grams: 14 }, { foodId: 'cheddar', grams: 14 }] },
  { id: 'sardine-plate', name: 'Sardines and cucumber', minutes: 5, tags: ['lunch'], steps: ['Plate the sardines with cucumber, mayo, and lemon.'], ingredients: [{ foodId: 'sardines', grams: 92 }, { foodId: 'cucumber', grams: 80 }, { foodId: 'mayo', grams: 10 }, { foodId: 'lemon', grams: 5 }] },
  { id: 'pork-rind-nachos', name: 'Pork rind nachos', minutes: 8, tags: ['snack'], steps: ['Pile pork rinds with cheddar, olives, and jalapeno.', 'Warm until the cheese softens.'], ingredients: [{ foodId: 'pork-rinds', grams: 20 }, { foodId: 'cheddar', grams: 40 }, { foodId: 'olive', grams: 20 }, { foodId: 'jalapeno', grams: 14 }] },
  { id: 'berry-cream', name: 'Strawberries and cream', minutes: 3, tags: ['snack'], steps: ['Spoon cream over the berries.'], ingredients: [{ foodId: 'heavy-cream', grams: 40 }, { foodId: 'strawberries', grams: 50 }] },
  { id: 'broccoli-cheddar', name: 'Broccoli cheddar soup', minutes: 25, tags: ['dinner'], steps: ['Simmer broccoli in broth and cream.', 'Stir in cheddar until smooth.'], ingredients: [{ foodId: 'broccoli', grams: 150 }, { foodId: 'cheddar', grams: 40 }, { foodId: 'heavy-cream', grams: 30 }, { foodId: 'bone-broth', grams: 120 }] },
  { id: 'lamb-salad', name: 'Lamb and arugula', minutes: 20, tags: ['dinner'], steps: ['Sear the lamb.', 'Toss arugula, cucumber, and feta with olive oil.'], ingredients: [{ foodId: 'lamb-chop', grams: 120 }, { foodId: 'arugula', grams: 30 }, { foodId: 'feta', grams: 20 }, { foodId: 'olive-oil', grams: 10 }, { foodId: 'cucumber', grams: 50 }] },
  { id: 'tofu-scramble', name: 'Tofu spinach scramble', minutes: 12, tags: ['breakfast'], steps: ['Crumble tofu into olive oil.', 'Add spinach and nutritional yeast.'], ingredients: [{ foodId: 'tofu', grams: 150 }, { foodId: 'spinach', grams: 40 }, { foodId: 'olive-oil', grams: 10 }, { foodId: 'nutritional-yeast', grams: 5 }] },
  { id: 'steak-eggs', name: 'Steak and eggs', minutes: 15, tags: ['breakfast', 'dinner'], steps: ['Sear the steak.', 'Fry an egg in a little butter.'], ingredients: [{ foodId: 'ribeye', grams: 140 }, { foodId: 'egg-whole', grams: 50 }, { foodId: 'butter', grams: 5 }] },
  { id: 'tuna-plate', name: 'Tuna and cheddar plate', minutes: 5, tags: ['lunch'], steps: ['Mix tuna and mayo.', 'Eat it with cheddar, not bread.'], ingredients: [{ foodId: 'tuna-canned', grams: 112 }, { foodId: 'mayo', grams: 15 }, { foodId: 'cheddar', grams: 28 }] },
  { id: 'prosciutto-avocado', name: 'Prosciutto and avocado', minutes: 4, tags: ['snack', 'lunch'], steps: ['Wrap avocado wedges in prosciutto.'], ingredients: [{ foodId: 'prosciutto', grams: 42 }, { foodId: 'avocado', grams: 75 }] },
  { id: 'oats-yogurt', name: 'Oats, yogurt, and berries', minutes: 8, tags: ['breakfast'], steps: ['Stir oats into hot water or milk you already use.', 'Top with yogurt and berries.'], ingredients: [{ foodId: 'oats', grams: 50 }, { foodId: 'greek-yogurt', grams: 150 }, { foodId: 'raspberries', grams: 60 }] },
  { id: 'chicken-rice', name: 'Chicken, rice, and broccoli', minutes: 25, tags: ['dinner'], steps: ['Cook the rice.', 'Roast or pan-cook the chicken and broccoli in olive oil.'], ingredients: [{ foodId: 'chicken-breast', grams: 140 }, { foodId: 'brown-rice', grams: 150 }, { foodId: 'broccoli', grams: 120 }, { foodId: 'olive-oil', grams: 10 }] },
  { id: 'lentil-salad', name: 'Lentil tomato salad', minutes: 15, tags: ['lunch'], steps: ['Toss lentils with tomato, cucumber, and olive oil.', 'Salt it.'], ingredients: [{ foodId: 'lentils', grams: 180 }, { foodId: 'tomato', grams: 80 }, { foodId: 'cucumber', grams: 60 }, { foodId: 'olive-oil', grams: 10 }] },
  { id: 'salmon-potato', name: 'Salmon and sweet potato', minutes: 30, tags: ['dinner'], steps: ['Bake the sweet potato.', 'Roast the salmon and asparagus in olive oil.'], ingredients: [{ foodId: 'salmon', grams: 150 }, { foodId: 'sweet-potato', grams: 150 }, { foodId: 'asparagus', grams: 100 }, { foodId: 'olive-oil', grams: 10 }] },
  { id: 'chickpea-plate', name: 'Chickpeas, greens, and olive oil', minutes: 10, tags: ['lunch'], steps: ['Warm the chickpeas.', 'Pile them on spinach with tomato and olive oil.'], ingredients: [{ foodId: 'chickpeas', grams: 160 }, { foodId: 'spinach', grams: 40 }, { foodId: 'tomato', grams: 80 }, { foodId: 'olive-oil', grams: 12 }, { foodId: 'feta', grams: 20 }] },
  { id: 'banana-whey', name: 'Yogurt, banana, and whey', minutes: 3, tags: ['breakfast', 'snack'], steps: ['Stir the whey into the yogurt.', 'Slice the banana on top.'], ingredients: [{ foodId: 'greek-yogurt', grams: 170 }, { foodId: 'whey', grams: 30 }, { foodId: 'banana', grams: 100 }] },
  { id: 'steak-potato', name: 'Steak and sweet potato', minutes: 25, tags: ['dinner'], steps: ['Sear the steak.', 'Bake the sweet potato and dress it with olive oil.'], ingredients: [{ foodId: 'sirloin', grams: 170 }, { foodId: 'sweet-potato', grams: 160 }, { foodId: 'olive-oil', grams: 8 }] },
]

export function recipeTotals(recipe: Recipe): Nutrients {
  return sumPortions(
    recipe.ingredients.map((item) => {
      const food = foodById(item.foodId)
      return { grams: item.grams, per100: food?.per100 ?? { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0, potassium: 0, magnesium: 0 } }
    }),
  )
}

export function recipeNet(recipe: Recipe): number {
  return netOf(recipeTotals(recipe))
}

export type ScoredRecipe = {
  recipe: Recipe
  totals: Nutrients
  net: number
  fits: boolean
  match: number
  score: number
}

const DAIRY = ['butter', 'ghee', 'heavy-cream', 'half-and-half', 'sour-cream', 'cream-cheese', 'cheddar', 'mozzarella', 'parmesan', 'swiss', 'brie', 'feta', 'goat-cheese', 'blue-cheese', 'cottage-cheese', 'ricotta', 'greek-yogurt', 'mascarpone', 'string-cheese', 'halloumi', 'provolone']
const GRAIN = ['oats', 'brown-rice', 'quinoa', 'bread-wheat']
const LEGUME = ['black-beans', 'lentils', 'chickpeas']
const PROCESSED = ['spam', 'hot-dog', 'bologna', 'jerky']
const VEG = ['spinach', 'lettuce', 'broccoli', 'asparagus', 'zucchini', 'cucumber', 'kale', 'arugula', 'cauliflower', 'tomato', 'bell-pepper', 'mushroom', 'cabbage']
const FISH = ['salmon', 'salmon-smoked', 'sardines', 'tuna-canned', 'shrimp', 'cod', 'mackerel', 'canned-salmon']

export function recipeMatchesDiet(recipe: Recipe, diet: DietId): boolean {
  const totals = recipeTotals(recipe)
  const net = netOf(totals)
  const ids = recipe.ingredients.map((item) => item.foodId)
  const has = (list: string[]) => ids.some((id) => list.includes(id))
  if (diet === 'custom') return true
  if (diet === 'keto') return net <= 15
  if (diet === 'low-carb') return net <= 35
  if (diet === 'paleo') return !has(DAIRY) && !has(GRAIN) && !has(LEGUME) && !has(PROCESSED)
  if (diet === 'high-protein') return totals.protein >= 28
  if (diet === 'mediterranean') return (has(FISH) || ids.includes('olive-oil')) && has(VEG) && !has(PROCESSED)
  return net >= 12 && totals.protein >= 12 && totals.kcal >= 250 && totals.kcal <= 900
}

export type RecipeStyle = { id: EatingStyleId; groups: FoodGroupMap }

export function recipeAllowed(recipe: Recipe, groups: FoodGroupMap): boolean {
  return recipe.ingredients.every((item) => foodAllowed(item.foodId, groups))
}

export function scoreRecipes(
  fridge: { foodId: string; grams: number }[],
  remaining: { kcal: number; netCarbG: number; proteinG: number; carbG?: number },
  diet: DietId = 'keto',
  style?: RecipeStyle,
): ScoredRecipe[] {
  const cap = diet === 'keto' || diet === 'low-carb'
  return RECIPES.filter((recipe) => recipeMatchesDiet(recipe, diet) && (!style || recipeAllowed(recipe, style.groups))).map((recipe) => {
    const totals = recipeTotals(recipe)
    const net = netOf(totals)
    const carbLeft = cap ? remaining.netCarbG : (remaining.carbG ?? remaining.netCarbG)
    const carbUsed = cap ? net : totals.carbs
    const fits = carbUsed <= carbLeft + 8 && totals.kcal <= Math.max(0, remaining.kcal) + 80
    let have = 0
    for (const ingredient of recipe.ingredients) {
      const found = fridge.find((item) => item.foodId === ingredient.foodId)
      if (found && found.grams >= ingredient.grams * 0.5) have += 1
    }
    const match = recipe.ingredients.length ? have / recipe.ingredients.length : 0
    const proteinBoost = remaining.proteinG > 30 ? totals.protein / 80 : 0
    const plantLean =
      style?.id === 'flexitarian' &&
      !recipe.ingredients.some((item) => foodGroupsOf(item.foodId).some((group) => group === 'red_meat' || group === 'poultry'))
        ? 1.5
        : 0
    const score = (fridge.length ? match * 3 : 1) + (fits ? 2 : 0) + proteinBoost + plantLean
    return { recipe, totals, net, fits, match, score }
  }).sort((a, b) => b.score - a.score || a.net - b.net)
}

export function ingredientLine(foodId: string, grams: number): string {
  const food = foodById(foodId)
  return `${Math.round(grams)} g ${food?.name ?? foodId}`
}

export function portionFromFood(foodId: string, grams: number): Nutrients {
  const food = foodById(foodId)
  if (!food) return { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0, potassium: 0, magnesium: 0 }
  return scalePer100(food.per100, grams)
}
