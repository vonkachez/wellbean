import type { Settings, LearnedFood } from '../types'
import type { Nutrients } from './nutrients'
import type { UnitKind } from './portionUnits'

export type GrokFood = {
  name: string
  per100: Nutrients
  sugar: number
  netCarbs: number
  densityGPerMl: number | null
  portions: { label: string; grams: number }[]
  unitKind: UnitKind
  sanity: { minKcal: number; maxKcal: number }
  confidence: number
}

export type OfflineHit = {
  id: string
  name: string
  per100: Nutrients
  score: number
  hasPortions: boolean
}

export type UsdaHit = {
  name: string
  per100: Nutrients
  confident: boolean
}

export type FoodLookupDeps = {
  learned: (query: string) => LearnedFood | null
  offline: (query: string) => OfflineHit | null
  usda: (query: string) => Promise<UsdaHit | null>
  grok: (query: string, correction: string) => Promise<unknown>
  hasKey: boolean
}

export type FoodLookupHit = {
  name: string
  per100: Nutrients
  source: 'learned' | 'offline' | 'usda' | 'ai'
  confidence: number
  densityGPerMl: number | null
  portions: { label: string; grams: number }[]
  unitKind: UnitKind
  fromCache: boolean
  save: LearnedFood | null
}

const KINDS: UnitKind[] = ['mass', 'volume', 'count', 'serving']

export function foodKey(query: string): string {
  return query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function usdaIsConfident(query: string, description: string): boolean {
  const q = foodKey(query)
  const name = foodKey(description)
  if (!q || !name) return false
  if (name === q || name.startsWith(`${q} `) || q.startsWith(`${name} `)) return true
  const tokens = q.split(' ').filter(Boolean)
  const hits = tokens.filter((token) => name.split(' ').includes(token)).length
  return tokens.length > 0 && hits / tokens.length >= 0.67
}

function num(value: unknown, fallback = NaN): number {
  const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  return Number.isFinite(number) ? number : fallback
}

function macros(per100: Nutrients): number {
  return per100.protein * 4 + per100.fat * 9 + per100.carbs * 4
}

export function sanityProblem(food: GrokFood): string | null {
  const per = food.per100
  const fields = [per.kcal, per.protein, per.fat, per.carbs, per.fiber, per.sodium, per.potassium, per.magnesium, food.sugar, food.netCarbs]
  if (fields.some((value) => value < 0)) return 'Negative nutrients are impossible'
  if (per.protein > 100 || per.fat > 100 || per.carbs > 100 || per.fiber > 100 || food.sugar > 100) return 'A macro is over 100 g per 100 g'
  if (per.protein + per.fat + per.carbs > 105) return 'Protein, fat, and carbs add up past 100 g'
  if (per.fiber > per.carbs + 1) return 'Fiber is higher than carbohydrate'
  if (food.sugar > per.carbs + 1) return 'Sugar is higher than carbohydrate'
  if (per.kcal > 950 || per.sodium > 40000 || per.potassium > 5000 || per.magnesium > 2000) return 'A value is outside a possible food range'
  if (food.densityGPerMl != null && (food.densityGPerMl < 0.5 || food.densityGPerMl > 1.6)) return 'Density is impossible'
  if (food.confidence < 0 || food.confidence > 1) return 'Confidence must be from 0 to 1'
  if (per.kcal < food.sanity.minKcal || per.kcal > food.sanity.maxKcal) return 'Calories are outside the sanity range'
  if (per.kcal >= 20) {
    const gap = Math.abs(macros(per) - per.kcal) / per.kcal
    if (gap > 0.15) return `Macro calories ${Math.round(macros(per))} disagree with ${Math.round(per.kcal)} kcal by more than 15%`
  }
  return null
}

export function validateGrokFood(value: unknown): GrokFood {
  if (!value || typeof value !== 'object') throw new Error('Food facts were not an object')
  const record = value as Record<string, unknown>
  const name = typeof record.name === 'string' ? record.name.trim() : ''
  const raw = record.per_100g
  if (!name || !raw || typeof raw !== 'object') throw new Error('Food facts need a name and per_100g')
  const per = raw as Record<string, unknown>
  const per100: Nutrients = {
    kcal: num(per.kcal),
    protein: num(per.protein),
    fat: num(per.fat),
    carbs: num(per.carbs),
    fiber: num(per.fiber),
    sodium: num(per.sodium, 0),
    potassium: num(per.potassium, 0),
    magnesium: num(per.magnesium, 0),
  }
  if (Object.values(per100).some((item) => !Number.isFinite(item))) throw new Error('per_100g is incomplete')
  const kind = typeof record.unit_kind === 'string' ? record.unit_kind : 'mass'
  const portions = Array.isArray(record.portions)
    ? record.portions.flatMap((row) => {
        if (!row || typeof row !== 'object') return []
        const portion = row as Record<string, unknown>
        const label = typeof portion.label === 'string' ? portion.label.trim() : ''
        const grams = num(portion.grams)
        if (!label || !Number.isFinite(grams) || grams <= 0) return []
        return [{ label, grams }]
      })
    : []
  const sanityRaw = record.sanity
  const sanity = sanityRaw && typeof sanityRaw === 'object'
    ? { minKcal: num((sanityRaw as Record<string, unknown>).min_kcal, 0), maxKcal: num((sanityRaw as Record<string, unknown>).max_kcal, 950) }
    : { minKcal: 0, maxKcal: 950 }
  const density = record.density_g_per_ml == null ? null : num(record.density_g_per_ml)
  return {
    name,
    per100,
    sugar: num(record.sugar, 0),
    netCarbs: num(record.net_carbs, Math.max(0, per100.carbs - per100.fiber)),
    densityGPerMl: density != null && Number.isFinite(density) ? density : null,
    portions,
    unitKind: KINDS.includes(kind as UnitKind) ? (kind as UnitKind) : 'mass',
    sanity,
    confidence: Math.min(1, Math.max(0, num(record.confidence, 0.5))),
  }
}

export function learnedFromGrok(query: string, food: GrokFood, nutritionSource: LearnedFood['nutritionSource']): LearnedFood {
  const id = foodKey(query)
  return {
    id,
    name: food.name,
    queries: [query],
    per100: food.per100,
    sugar: food.sugar,
    netCarbs: food.netCarbs,
    densityGPerMl: food.densityGPerMl,
    portions: food.portions,
    unitKind: food.unitKind,
    sanity: food.sanity,
    confidence: food.confidence,
    nutritionSource,
    updatedAt: new Date().toISOString(),
  }
}

export async function readGrokFood(query: string, grok: FoodLookupDeps['grok']): Promise<GrokFood> {
  let correction = ''
  let last = 'Food facts were not usable'
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const food = validateGrokFood(await grok(query, correction))
      const problem = sanityProblem(food)
      if (!problem) return food
      last = problem
      correction = problem
    } catch (error) {
      last = error instanceof Error ? error.message : 'invalid JSON'
      correction = last
    }
  }
  throw new Error(last)
}

function hitFromLearned(food: LearnedFood): FoodLookupHit {
  return {
    name: food.name,
    per100: food.per100,
    source: food.nutritionSource === 'ai' ? 'ai' : food.nutritionSource,
    confidence: food.confidence,
    densityGPerMl: food.densityGPerMl,
    portions: food.portions,
    unitKind: food.unitKind,
    fromCache: true,
    save: null,
  }
}

export async function requestGrokFood(settings: Settings, query: string, correction: string): Promise<unknown> {
  const grok = settings.grokApiKey.trim()
  const openai = settings.openaiApiKey.trim()
  const target = settings.aiProvider === 'openai' && openai
    ? { base: (settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''), key: openai, model: settings.openaiModel.trim() || 'gpt-4o-mini' }
    : grok
      ? { base: 'https://api.x.ai/v1', key: grok, model: settings.grokModel.trim() || 'grok-4.7' }
      : openai
        ? { base: (settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''), key: openai, model: settings.openaiModel.trim() || 'gpt-4o-mini' }
        : null
  if (!target) throw new Error('No AI key')
  const response = await fetch(`${target.base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${target.key}` },
    body: JSON.stringify({
      model: target.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'Return strict JSON for one food: name, per_100g {kcal, protein, fat, carbs, fiber, sugar, sodium, potassium, magnesium}, net_carbs, density_g_per_ml or null, portions [{label, grams}] such as "1 cup = 240 mL" or "1 slice = 28 g", unit_kind (mass|volume|count|serving), sanity {min_kcal, max_kcal}, confidence 0-1. Per 100 g. Macro calories must be within 15% of kcal.',
        },
        { role: 'user', content: correction ? `${query}\nFix: ${correction}` : query },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  })
  if (!response.ok) throw new Error(`AI HTTP ${response.status}`)
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('AI returned an empty message')
  return JSON.parse(content)
}

export async function lookupFood(query: string, deps: FoodLookupDeps): Promise<FoodLookupHit | null> {
  const cached = deps.learned(query)
  if (cached) return hitFromLearned(cached)
  const offline = deps.offline(query)
  if (offline && offline.score >= 0.72) {
    if (offline.hasPortions || !deps.hasKey) {
      return { name: offline.name, per100: offline.per100, source: 'offline', confidence: offline.score, densityGPerMl: null, portions: [], unitKind: 'mass', fromCache: false, save: null }
    }
    try {
      const extra = await readGrokFood(query, deps.grok)
      const save = learnedFromGrok(query, { ...extra, name: offline.name, per100: offline.per100 }, 'offline')
      return { name: offline.name, per100: offline.per100, source: 'offline', confidence: offline.score, densityGPerMl: extra.densityGPerMl, portions: extra.portions, unitKind: extra.unitKind, fromCache: false, save }
    } catch {
      return { name: offline.name, per100: offline.per100, source: 'offline', confidence: offline.score, densityGPerMl: null, portions: [], unitKind: 'mass', fromCache: false, save: null }
    }
  }
  const usda = await deps.usda(query)
  if (usda && (usda.confident || !deps.hasKey)) {
    if (!deps.hasKey) {
      return { name: usda.name, per100: usda.per100, source: 'usda', confidence: usda.confident ? 0.8 : 0.6, densityGPerMl: null, portions: [], unitKind: 'mass', fromCache: false, save: null }
    }
    try {
      const extra = await readGrokFood(query, deps.grok)
      const save = learnedFromGrok(query, { ...extra, name: usda.name, per100: usda.per100 }, 'usda')
      return { name: usda.name, per100: usda.per100, source: 'usda', confidence: 0.8, densityGPerMl: extra.densityGPerMl, portions: extra.portions, unitKind: extra.unitKind, fromCache: false, save }
    } catch {
      return { name: usda.name, per100: usda.per100, source: 'usda', confidence: 0.8, densityGPerMl: null, portions: [], unitKind: 'mass', fromCache: false, save: null }
    }
  }
  if (!deps.hasKey) return null
  try {
    const food = await readGrokFood(query, deps.grok)
    const save = learnedFromGrok(query, food, 'ai')
    return { name: food.name, per100: food.per100, source: 'ai', confidence: food.confidence, densityGPerMl: food.densityGPerMl, portions: food.portions, unitKind: food.unitKind, fromCache: false, save }
  } catch {
    return null
  }
}
