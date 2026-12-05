import type { DietId } from '../data/diets'
import { dietRules } from '../data/diets'
import { foodById } from '../data/foods'
import { netOf, scalePer100, type Nutrients } from './nutrients'
import type { Targets } from './budget'

export type Nudge = { id: string; title: string; body: string }

const SNACKS = ['egg-whole', 'tuna-canned', 'turkey-breast', 'whey', 'cheddar']

export function pickNudge(input: {
  now: Date
  dayOfPlan: number
  consumed: Nutrients
  waterMl: number
  target: Targets
  symptoms: string[]
  hiddenElectrolytes: boolean
  hiddenFiber: boolean
  hiddenWater: boolean
  dismissed: string[]
  diet: DietId
}): Nudge | null {
  const rules = dietRules(input.diet)
  const hour = input.now.getHours()
  const today = input.dismissed
  const blocked = (id: string) => today.includes(id)
  const sodiumLow = input.consumed.sodium < input.target.sodiumMg * 0.4
  const symptoms = input.symptoms.some((item) => /headache|cramp|fatigue|nausea|brain/i.test(item))

  if (!input.hiddenElectrolytes && symptoms && !blocked('symptoms')) {
    return {
      id: 'symptoms',
      title: 'Salt and fluid first',
      body: rules.ketoFlu
        ? 'Headache, cramps, or fatigue in the first weeks of keto are often sodium and water. A cup of broth and a glass of water is the first check.'
        : 'Headache, cramps, or fatigue can be fluid, salt, or sleep. A glass of water and a normal meal come before changing the plan.',
    }
  }
  if (!input.hiddenElectrolytes && hour >= 14 && sodiumLow && !blocked('sodium')) {
    const broth = foodById('bone-broth')
    const cup = broth ? Math.round(scalePer100(broth.per100, 240).sodium) : 900
    return {
      id: 'sodium',
      title: 'Sodium is behind',
      body: rules.electrolyte === 'keto'
        ? `A cup of the broth in the food table is about ${cup} mg of sodium. A pinch of salt in water is the smaller version.`
        : 'Sodium is behind the target for this preset. Salt the next meal, or drink the broth if you are on a low-carb preset.',
    }
  }
  if (hour >= 16 && input.consumed.protein < input.target.proteinG * 0.5 && !blocked('protein')) {
    const leftNet = input.target.netCarbG - netOf(input.consumed)
    const leftKcal = input.target.kcal - input.consumed.kcal
    const ideas = SNACKS.map((id) => foodById(id))
      .filter((food) => food != null)
      .filter((food) => {
        const portion = scalePer100(food.per100, food.serving)
        return netOf(portion) <= leftNet + 1 && portion.kcal <= Math.max(80, leftKcal + 30)
      })
      .slice(0, 3)
      .map((food) => food.name)
    const list = ideas.length ? ideas.join(', ') : 'a smaller portion of eggs, tuna, or turkey'
    return {
      id: 'protein',
      title: 'Protein is short',
      body: `Three that still fit: ${list}. Ask "how much" of one of them if you want the exact grams.`,
    }
  }
  if (!input.hiddenFiber && hour >= 17 && input.consumed.fiber < 10 && !blocked('fiber')) {
    return {
      id: 'fiber',
      title: 'Fiber is thin today',
      body: 'A cup of broccoli, half an avocado, or a tablespoon of chia moves this without spending the whole carb cap.',
    }
  }
  if (!input.hiddenWater && hour >= 15 && input.waterMl < input.target.waterMl * 0.4 && !blocked('water')) {
    return {
      id: 'water',
      title: 'Water is low',
      body: 'A glass now is enough. Thirst often shows up later as a snack.',
    }
  }
  if (rules.ketoFlu && input.dayOfPlan >= 1 && input.dayOfPlan <= 3 && hour >= 10 && !blocked('keto-flu') && !input.hiddenElectrolytes) {
    return {
      id: 'keto-flu',
      title: 'Week 1: salt, then food',
      body: 'The first days drop water and sodium. If you feel washed out, broth and salt come before a tighter calorie cut. This is not a reason to start a potassium pill on your own.',
    }
  }
  return null
}
