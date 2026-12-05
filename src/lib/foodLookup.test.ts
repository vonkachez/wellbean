import { describe, expect, it, vi } from 'vitest'
import { lookupFood, readGrokFood, sanityProblem, usdaIsConfident, validateGrokFood, type FoodLookupDeps, type GrokFood } from './foodLookup'
import type { LearnedFood } from '../types'

const per100 = { kcal: 160, protein: 10, fat: 8, carbs: 12, fiber: 4, sodium: 20, potassium: 200, magnesium: 30 }

function sound(overrides: Partial<GrokFood> = {}): GrokFood {
  return {
    name: 'Dragon fruit',
    per100,
    sugar: 8,
    netCarbs: 8,
    densityGPerMl: null,
    portions: [{ label: '1 cup = 150 g', grams: 150 }],
    unitKind: 'mass',
    sanity: { minKcal: 100, maxKcal: 220 },
    confidence: 0.8,
    ...overrides,
  }
}

function raw(food: GrokFood) {
  return {
    name: food.name,
    per_100g: food.per100,
    sugar: food.sugar,
    net_carbs: food.netCarbs,
    density_g_per_ml: food.densityGPerMl,
    portions: food.portions,
    unit_kind: food.unitKind,
    sanity: { min_kcal: food.sanity.minKcal, max_kcal: food.sanity.maxKcal },
    confidence: food.confidence,
  }
}

function deps(partial: Partial<FoodLookupDeps>): FoodLookupDeps {
  return {
    learned: () => null,
    offline: () => null,
    usda: async () => null,
    grok: async () => raw(sound()),
    hasKey: true,
    ...partial,
  }
}

describe('food lookup order', () => {
  it('stops at the learned cache', async () => {
    const calls: string[] = []
    const cached: LearnedFood = {
      id: 'dragon fruit',
      name: 'Dragon fruit',
      queries: ['dragon fruit'],
      per100,
      sugar: 8,
      netCarbs: 8,
      densityGPerMl: null,
      portions: [],
      unitKind: 'mass',
      sanity: { minKcal: 100, maxKcal: 220 },
      confidence: 0.8,
      nutritionSource: 'ai',
      updatedAt: '2026-12-05T00:00:00.000Z',
    }
    const hit = await lookupFood('dragon fruit', deps({
      learned: () => {
        calls.push('learned')
        return cached
      },
      offline: () => {
        calls.push('offline')
        return null
      },
      usda: async () => {
        calls.push('usda')
        return null
      },
      grok: async () => {
        calls.push('grok')
        return raw(sound())
      },
    }))
    expect(hit?.fromCache).toBe(true)
    expect(hit?.source).toBe('ai')
    expect(calls).toEqual(['learned'])
  })

  it('uses the offline table before USDA or Grok', async () => {
    const grok = vi.fn(async () => raw(sound()))
    const hit = await lookupFood('egg', deps({
      offline: () => ({ id: 'egg-whole', name: 'Egg', per100, score: 1, hasPortions: true }),
      usda: async () => ({ name: 'Egg, whole', per100, confident: true }),
      grok,
    }))
    expect(hit?.source).toBe('offline')
    expect(grok).not.toHaveBeenCalled()
  })

  it('skips a weak USDA hit and asks Grok when a key is set', async () => {
    const grok = vi.fn(async () => raw(sound()))
    const hit = await lookupFood('dragon fruit', deps({
      usda: async () => ({ name: 'Snacks, fruit leather', per100, confident: false }),
      grok,
    }))
    expect(hit?.source).toBe('ai')
    expect(hit?.save?.nutritionSource).toBe('ai')
    expect(grok).toHaveBeenCalledTimes(1)
  })

  it('reuses a food after it is saved', async () => {
    const cache = new Map<string, LearnedFood>()
    const grok = vi.fn(async () => raw(sound()))
    const learned = (query: string) => cache.get(query) ?? null
    const first = await lookupFood('dragon fruit', deps({ learned, grok }))
    if (first?.save) cache.set('dragon fruit', first.save)
    const second = await lookupFood('dragon fruit', deps({ learned, grok }))
    expect(first?.fromCache).toBe(false)
    expect(second?.fromCache).toBe(true)
    expect(grok).toHaveBeenCalledTimes(1)
  })
})

describe('food fact sanity', () => {
  it('accepts macros within 15% of kcal', () => {
    expect(sanityProblem(sound())).toBeNull()
    expect(usdaIsConfident('brewed tea', 'Tea, brewed')).toBe(true)
    expect(usdaIsConfident('dragon fruit bar', 'Snacks, fruit leather')).toBe(false)
  })

  it('rejects calories that do not match the macros and accepts the retry', async () => {
    const bad = sound({ per100: { ...per100, kcal: 40 }, sanity: { minKcal: 0, maxKcal: 950 } })
    expect(sanityProblem(bad)).toMatch(/15%/)
    const grok = vi.fn()
      .mockResolvedValueOnce(raw(bad))
      .mockResolvedValueOnce(raw(sound()))
    const food = await readGrokFood('dragon fruit', grok)
    expect(food.per100.kcal).toBe(160)
    expect(grok).toHaveBeenCalledTimes(2)
    expect(validateGrokFood(raw(sound())).name).toBe('Dragon fruit')
  })

  it('rejects impossible values', () => {
    expect(sanityProblem(sound({ per100: { ...per100, protein: -1 } }))).toMatch(/Negative/)
    expect(sanityProblem(sound({ per100: { ...per100, fiber: 40 } }))).toMatch(/Fiber/)
  })
})
