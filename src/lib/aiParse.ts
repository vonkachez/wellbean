import type { Settings } from '../types'
import { foodById, searchFoods } from '../data/foods'
import { parseModelJson } from './ai'
import type { DraftItem } from './parseFood'
import { gramsFromMeasure, isLiquidName, type UnitKind, unitKindFor } from './portionUnits'

export type AiFoodItem = {
  name: string
  matched_query: string
  quantity: number
  unit: string
  unit_kind: UnitKind
  prep: string
  brand: string
  meal_slot: string
  time: string
  confidence: number
  assumptions: string[]
  question: string | null
  estimate_per_100g: { kcal: number; protein: number; fat: number; carbs: number; fiber: number } | null
}

const KINDS: UnitKind[] = ['mass', 'volume', 'count', 'serving']

const SYSTEM = `You turn one food log into strict JSON. Temperature is zero. Return ONLY {"items":[...]}.
Each item: name, matched_query (a short USDA search term), quantity (number), unit, unit_kind (mass|volume|count|serving), prep, brand, meal_slot, time, confidence (0 to 1), assumptions (string array), question (string or null), estimate_per_100g (object with kcal, protein, fat, carbs, fiber, or null).
Rules:
- Split commas, the word and, and new lines into separate items.
- Split mixtures: coffee with cream is coffee AND cream. Eggs fried in butter is eggs AND butter.
- Fractions and words count: half = 0.5, a couple = 2, a few = 3, a handful = 1 handful, a splash = 1 splash.
- Drinks and other liquids (tea, coffee, milk, broth, oils, sauces) use unit_kind volume and milliliters when the person did not name a unit. Tea is never grams.
- Countable foods use pieces, slices, or eggs. Solids use grams or ounces.
- question is null when confidence is 0.8 or higher. Otherwise ask one short question.
- Do not drop items. Do not invent foods that were not written.`

function asNumber(value: unknown, fallback: number): number {
  const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  return Number.isFinite(number) ? number : fallback
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function validateFoodParse(value: unknown): AiFoodItem[] {
  if (!value || typeof value !== 'object') throw new Error('Food JSON was not an object')
  const items = (value as { items?: unknown }).items
  if (!Array.isArray(items) || items.length === 0) throw new Error('Food JSON needs an items array')
  return items.map((row, index) => {
    if (!row || typeof row !== 'object') throw new Error(`Item ${index + 1} was empty`)
    const record = row as Record<string, unknown>
    const name = asText(record.name)
    const matched = asText(record.matched_query) || name
    if (!name) throw new Error(`Item ${index + 1} needs a name`)
    const kindRaw = asText(record.unit_kind) as UnitKind
    const unit = asText(record.unit) || (isLiquidName(name) ? 'ml' : 'g')
    const unit_kind = KINDS.includes(kindRaw) ? kindRaw : unitKindFor(name, unit)
    const confidence = Math.min(1, Math.max(0, asNumber(record.confidence, 0.5)))
    const assumptions = Array.isArray(record.assumptions) ? record.assumptions.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : []
    const question = asText(record.question) || null
    const estimate = record.estimate_per_100g
    let estimate_per_100g: AiFoodItem['estimate_per_100g'] = null
    if (estimate && typeof estimate === 'object') {
      const macros = estimate as Record<string, unknown>
      estimate_per_100g = {
        kcal: asNumber(macros.kcal, 0),
        protein: asNumber(macros.protein, 0),
        fat: asNumber(macros.fat, 0),
        carbs: asNumber(macros.carbs, 0),
        fiber: asNumber(macros.fiber, 0),
      }
    }
    return {
      name,
      matched_query: matched,
      quantity: Math.max(0, asNumber(record.quantity, 1)),
      unit,
      unit_kind,
      prep: asText(record.prep),
      brand: asText(record.brand),
      meal_slot: asText(record.meal_slot),
      time: asText(record.time),
      confidence,
      assumptions,
      question: confidence >= 0.8 ? null : question,
      estimate_per_100g,
    }
  })
}

function provider(settings: Settings): { base: string; key: string; model: string } | null {
  const grok = settings.grokApiKey.trim()
  const openai = settings.openaiApiKey.trim()
  if (settings.aiProvider === 'openai' && openai) {
    return { base: (settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''), key: openai, model: settings.openaiModel.trim() || 'gpt-4o-mini' }
  }
  if (grok && settings.aiProvider !== 'openai') {
    return { base: 'https://api.x.ai/v1', key: grok, model: settings.grokModel.trim() || 'grok-4.7' }
  }
  if (openai) {
    return { base: (settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''), key: openai, model: settings.openaiModel.trim() || 'gpt-4o-mini' }
  }
  return null
}

async function completeJson(settings: Settings, user: string): Promise<string> {
  const target = provider(settings)
  if (!target) throw new Error('No AI key')
  const response = await fetch(`${target.base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${target.key}` },
    body: JSON.stringify({
      model: target.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: user },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  })
  if (!response.ok) throw new Error(`AI HTTP ${response.status}`)
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('AI returned an empty message')
  return content
}

export function aiItemsToDrafts(items: AiFoodItem[]): DraftItem[] {
  return items.map((item, index) => {
    const ranked = searchFoods(item.matched_query || item.name, 5)
    const top = ranked[0]
    const food = top && top.score >= 0.72 ? top.food : null
    const stored = foodById(food?.id)
    const matched = stored ?? food
    const grams = gramsFromMeasure({ quantity: item.quantity, unit: item.unit, name: item.name, food: matched ?? null })
    const estimate = !matched && item.estimate_per_100g
      ? { kcal: item.estimate_per_100g.kcal, protein: item.estimate_per_100g.protein, fat: item.estimate_per_100g.fat, carbs: item.estimate_per_100g.carbs, fiber: item.estimate_per_100g.fiber, sodium: 0, potassium: 0, magnesium: 0 }
      : null
    return {
      key: `ai${index}`,
      raw: item.name,
      query: item.matched_query || item.name,
      foodId: matched?.id ?? null,
      name: matched?.name ?? item.name,
      grams,
      quantity: item.quantity,
      unit: item.unit,
      unitKind: item.unit_kind,
      per100: matched?.per100 ?? estimate,
      source: matched ? (top && top.score >= 0.72 ? 'offline' : 'usda') : 'manual',
      confidence: matched ? Math.max(item.confidence, top?.score ?? 0) : item.confidence,
      alternatives: ranked.filter((row) => row.food.id !== matched?.id && row.score >= 0.45).slice(0, 4).map((row) => ({ id: row.food.id, name: row.food.name })),
      assumptions: item.assumptions,
      question: item.confidence >= 0.8 ? null : item.question,
      prep: item.prep,
      estimate: !matched && !!estimate,
    }
  })
}

export async function parseMealWithAi(text: string, settings: Settings): Promise<DraftItem[] | null> {
  if (!provider(settings)) return null
  let hint = text
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const content = await completeJson(settings, hint)
      const items = validateFoodParse(parseModelJson(content))
      return aiItemsToDrafts(items)
    } catch (error) {
      hint = `${text}\n\nThe last JSON failed validation: ${error instanceof Error ? error.message : 'invalid'}. Return corrected JSON only.`
    }
  }
  return null
}

export function hasParserKey(settings: Settings): boolean {
  return provider(settings) != null
}
