import { describe, expect, it } from 'vitest'
import { activityKcal, bmrMifflin, computeBudget } from './budget'
import { parseActivity } from './activity'
import { classifyIntent } from './intent'
import { parseMealText } from './parseFood'
import { gramsFromMeasure, unitKindFor } from './portionUnits'
import { validateFoodParse } from './aiParse'
import { portionFit } from './portion'
import { inQuietHours } from './reminders'
import { impliedExpenditure, trendSeries } from './weekly'
import { FOODS, foodById } from '../data/foods'
import { RECIPES, recipeMatchesDiet, recipeNet } from '../data/recipes'
import { makeEnvelope, opaqueBody, signBody } from './webhook'
import { asLesson, parseModelJson } from './ai'

describe('bmr and budget', () => {
  it('matches Mifflin–St Jeor reference values', () => {
    expect(bmrMifflin('female', 70, 165, 40)).toBeCloseTo(1370.25, 2)
    expect(bmrMifflin('male', 80, 180, 30)).toBe(1780)
  })

  it('keeps a moderate deficit above the floor and explains the calorie total', () => {
    const budget = computeBudget({
      sex: 'female',
      age: 40,
      heightCm: 165,
      weightKg: 90,
      goalWeightKg: 75,
      activity: 'sedentary',
      netCarbCap: 20,
      activities: [],
      tdeeOffset: 0,
    })
    expect(budget.mode).toBe('lose')
    expect(budget.bmr).toBe(1570)
    expect(budget.target.netCarbG).toBe(20)
    expect(budget.target.proteinG).toBeGreaterThanOrEqual(160)
    expect(budget.target.proteinG).toBeLessThanOrEqual(170)
    expect(budget.target.kcal).toBeGreaterThanOrEqual(1200)
    expect(budget.target.kcal).toBeGreaterThanOrEqual(budget.bmr)
    expect(budget.target.kcal).toBe(budget.target.proteinG * 4 + budget.target.fatG * 9 + budget.target.netCarbG * 4)
    expect(budget.target.fatG).toBeGreaterThanOrEqual(30)
  })

  it('adds exercise as fat and protein and does not raise the carb cap', () => {
    const base = computeBudget({
      sex: 'male',
      age: 35,
      heightCm: 180,
      weightKg: 95,
      goalWeightKg: 82,
      activity: 'light',
      netCarbCap: 25,
      activities: [],
      tdeeOffset: 0,
    })
    const walked = computeBudget({
      sex: 'male',
      age: 35,
      heightCm: 180,
      weightKg: 95,
      goalWeightKg: 82,
      activity: 'light',
      netCarbCap: 25,
      activities: [{ met: 3.5, minutes: 40, kcal: activityKcal(3.5, 95, 40) }],
      tdeeOffset: 0,
    })
    expect(walked.target.netCarbG).toBe(base.target.netCarbG)
    expect(walked.target.kcal).toBeGreaterThan(base.target.kcal)
    expect(walked.target.sodiumMg).toBeGreaterThan(base.target.sodiumMg)
    expect(walked.target.kcal).toBe(walked.target.proteinG * 4 + walked.target.fatG * 9 + walked.target.netCarbG * 4)
  })

  it('refuses a deficit under BMI 20', () => {
    const budget = computeBudget({
      sex: 'female',
      age: 28,
      heightCm: 170,
      weightKg: 52,
      goalWeightKg: 48,
      activity: 'sedentary',
      netCarbCap: 20,
      activities: [],
      tdeeOffset: 0,
    })
    expect(budget.mode).toBe('maintain')
    expect(budget.notes.some((note) => note.includes('BMI'))).toBe(true)
  })

  it('uses a calorie hero and a higher carb share on the balanced preset', () => {
    const budget = computeBudget({
      sex: 'female',
      age: 40,
      heightCm: 165,
      weightKg: 70,
      goalWeightKg: 68,
      activity: 'light',
      diet: 'balanced',
      netCarbCap: 20,
      activities: [],
      tdeeOffset: 0,
    })
    expect(budget.target.hero).toBe('kcal')
    expect(budget.target.carbIsCap).toBe(false)
    expect(budget.target.sodiumMg).toBe(2300)
    const carbKcal = budget.target.carbG * 4
    expect(carbKcal / budget.target.kcal).toBeGreaterThan(0.35)
    expect(budget.target.kcal).toBe(budget.target.proteinG * 4 + budget.target.fatG * 9 + budget.target.carbG * 4)
  })
})

describe('activity', () => {
  it('uses net calories above resting', () => {
    expect(activityKcal(3.5, 70, 40)).toBeCloseTo(116.67, 1)
    expect(activityKcal(3.3, 70, 120)).toBeCloseTo(322, 0)
  })

  it('parses plain language', () => {
    const walk = parseActivity('walked 40 min')
    expect(walk?.label).toBe('Walk')
    expect(walk?.minutes).toBe(40)
    expect(walk?.met).toBe(3.5)
    const clean = parseActivity('cleaned house 2 hrs')
    expect(clean?.label).toBe('Housework')
    expect(clean?.minutes).toBe(120)
    expect(clean?.met).toBe(3.3)
    const run = parseActivity('ran 5k')
    expect(run?.label).toBe('Run')
    expect(run?.minutes).toBe(30)
  })
})

describe('food parsing', () => {
  it('parses the sample breakfast', () => {
    const items = parseMealText('2 eggs, half an avocado, coffee with 2 tbsp heavy cream')
    expect(items.map((item) => item.foodId)).toEqual(['egg-whole', 'avocado', 'coffee', 'heavy-cream'])
    expect(items.map((item) => item.grams)).toEqual([100, 75, 240, 30])
  })

  it('keeps a pinch of salt small', () => {
    const [salt] = parseMealText('a pinch of salt')
    expect(salt?.foodId).toBe('salt')
    expect(salt?.grams).toBeLessThan(1)
  })

  it('parses a multi-item list and measures tea in mL', () => {
    const items = parseMealText('2 eggs fried in butter, coffee with a splash of cream, half an avocado\ntea')
    const ids = items.map((item) => item.foodId)
    expect(ids).toEqual(expect.arrayContaining(['egg-whole', 'butter', 'coffee', 'avocado', 'tea']))
    expect(items.some((item) => /cream/i.test(item.name))).toBe(true)
    const tea = items.find((item) => item.foodId === 'tea')
    expect(tea?.unitKind).toBe('volume')
    expect(tea?.unit).toBe('ml')
    expect(items.length).toBeGreaterThanOrEqual(6)
  })
})

describe('portion units', () => {
  it('picks volume for drinks, count for eggs, and mass for weighed foods', () => {
    expect(unitKindFor('tea', null)).toBe('volume')
    expect(unitKindFor('coffee', 'ml')).toBe('volume')
    expect(unitKindFor('egg', 'piece')).toBe('count')
    expect(unitKindFor('chicken breast', 'g')).toBe('mass')
  })

  it('converts water-like drinks at 1 g/mL and oils at 0.92', () => {
    expect(gramsFromMeasure({ quantity: 240, unit: 'ml', name: 'tea', food: null })).toBe(240)
    expect(gramsFromMeasure({ quantity: 100, unit: 'ml', name: 'olive oil', food: null })).toBe(92)
    expect(gramsFromMeasure({ quantity: 1, unit: 'fl oz', name: 'tea', food: null })).toBe(30)
  })

  it('rejects a food parse that is not the schema', () => {
    expect(() => validateFoodParse({ items: [] })).toThrow(/items/)
    const [tea] = validateFoodParse({
      items: [{ name: 'Tea', matched_query: 'brewed tea', quantity: 240, unit: 'ml', unit_kind: 'volume', confidence: 0.95, assumptions: ['unsweetened'] }],
    })
    expect(tea?.unit_kind).toBe('volume')
    expect(tea?.unit).toBe('ml')
    expect(tea?.question).toBeNull()
  })
})

describe('intent', () => {
  it('separates questions, plans, activity, and meals', () => {
    expect(classifyIntent('how much cheese can I have?')).toBe('ask')
    expect(classifyIntent('I have chicken, spinach, eggs')).toBe('plan')
    expect(classifyIntent('walked 40 min')).toBe('activity')
    expect(classifyIntent('2 eggs and bacon')).toBe('food')
  })
})

describe('portion tool', () => {
  it('sizes raspberries from net carbs left', () => {
    const berries = foodById('raspberries')
    expect(berries).toBeTruthy()
    const fit = portionFit(berries!.per100, { kcal: 800, proteinG: 80, fatG: 70, netCarbG: 12 }, berries!.serving)
    expect(fit.limit).toBe('net carbs')
    expect(fit.grams).toBe(222)
  })
})

describe('weekly adaptation', () => {
  it('implies higher expenditure when weight falls', () => {
    expect(impliedExpenditure(1800, -0.5, 7)).toBeCloseTo(1800 + 3850 / 7, 5)
  })

  it('smooths a single spike', () => {
    const series = trendSeries([
      { date: '2026-12-01', kg: 80 },
      { date: '2026-12-02', kg: 82 },
    ])
    expect(series[1]?.trend).toBeCloseTo(80.6, 5)
  })
})

describe('catalog', () => {
  it('has a large food table and preset-matching recipes', () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(140)
    expect(RECIPES.length).toBeGreaterThanOrEqual(30)
    const ids = new Set(FOODS.map((food) => food.id))
    for (const recipe of RECIPES) {
      for (const item of recipe.ingredients) expect(ids.has(item.foodId)).toBe(true)
    }
    expect(RECIPES.some((recipe) => recipeMatchesDiet(recipe, 'keto'))).toBe(true)
    expect(RECIPES.some((recipe) => recipeMatchesDiet(recipe, 'balanced'))).toBe(true)
    expect(RECIPES.some((recipe) => recipeMatchesDiet(recipe, 'mediterranean'))).toBe(true)
    expect(RECIPES.some((recipe) => recipeMatchesDiet(recipe, 'paleo'))).toBe(true)
    expect(RECIPES.filter((recipe) => recipeMatchesDiet(recipe, 'keto')).every((recipe) => recipeNet(recipe) <= 15)).toBe(true)
    for (const food of FOODS) {
      expect(food.per100.fiber).toBeLessThanOrEqual(food.per100.carbs + 0.05)
      expect(food.per100.kcal).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('reminders', () => {
  it('wraps quiet hours across midnight', () => {
    expect(inQuietHours(new Date(2026, 11, 5, 22, 0), '21:00', '07:00')).toBe(true)
    expect(inQuietHours(new Date(2026, 11, 5, 6, 30), '21:00', '07:00')).toBe(true)
    expect(inQuietHours(new Date(2026, 11, 5, 7, 0), '21:00', '07:00')).toBe(false)
    expect(inQuietHours(new Date(2026, 11, 5, 12, 0), '21:00', '07:00')).toBe(false)
  })
})

describe('webhook and lesson json', () => {
  it('signs the raw body', async () => {
    const signature = await signBody('secret', '{"event":"meal_logged"}')
    expect(signature.startsWith('sha256=')).toBe(true)
    expect(signature.length).toBe('sha256='.length + 64)
  })

  it('builds a typed webhook body and an opaque fallback', async () => {
    const envelope = makeEnvelope('chat_message', { conversation_id: 'c1', role: 'user', text: 'hello' })
    expect(envelope.type).toBe('chat_message')
    expect(envelope.app).toBe('wellbean')
    const signature = await signBody('secret', JSON.stringify(envelope))
    const wrapped = JSON.parse(opaqueBody(envelope, signature)) as { payload: { type: string }; signature: string }
    expect(wrapped.payload.type).toBe('chat_message')
    expect(wrapped.signature.startsWith('sha256=')).toBe(true)
  })

  it('reads a fenced lesson', () => {
    const lesson = asLesson(parseModelJson('```json\n{"topic":"Salt","why":"Because sodium was low.","body":"Text","tldr":["a","b","c"]}\n```'))
    expect(lesson.topic).toBe('Salt')
    expect(lesson.tldr).toHaveLength(3)
  })
})
