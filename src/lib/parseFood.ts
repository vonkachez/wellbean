import { searchFoods, type Food } from '../data/foods'
import type { Nutrients } from './nutrients'
import { splitClauses } from './intent'

export type DraftItem = {
  key: string
  raw: string
  query: string
  foodId: string | null
  name: string
  grams: number
  per100: Nutrients | null
  source: 'offline' | 'usda' | 'manual'
  confidence: number
  alternatives: { id: string; name: string }[]
}

const UNIT_ALIAS: Record<string, string> = {
  gram: 'g', grams: 'g', g: 'g',
  ounce: 'oz', ounces: 'oz', oz: 'oz',
  pound: 'lb', pounds: 'lb', lb: 'lb', lbs: 'lb',
  kilogram: 'kg', kg: 'kg',
  milliliter: 'ml', milliliters: 'ml', ml: 'ml',
  liter: 'l', liters: 'l', l: 'l',
  tablespoon: 'tbsp', tablespoons: 'tbsp', tbsp: 'tbsp',
  teaspoon: 'tsp', teaspoons: 'tsp', tsp: 'tsp',
  cup: 'cup', cups: 'cup',
  slice: 'slice', slices: 'slice',
  piece: 'piece', pieces: 'piece',
  large: 'large', medium: 'medium', small: 'small',
  clove: 'clove', cloves: 'clove',
  strip: 'strip', strips: 'strip', rasher: 'strip', rashers: 'strip',
  can: 'can', cans: 'can',
  scoop: 'scoop', scoops: 'scoop',
  pat: 'pat', pats: 'pat',
  pinch: 'pinch', pinches: 'pinch',
  cube: 'cube', cubes: 'cube',
  fillet: 'fillet', fillets: 'fillet',
  link: 'link', links: 'link',
  handful: 'handful', handfuls: 'handful',
  breast: 'breast', breasts: 'breast',
  thigh: 'thigh', thighs: 'thigh',
  wing: 'wing', wings: 'wing',
  stalk: 'stalk', stalks: 'stalk',
  spear: 'spear', spears: 'spear',
  stick: 'stick', sticks: 'stick',
  patty: 'patty',
  chop: 'chop', chops: 'chop',
}

const UNIT_PATTERN = Object.keys(UNIT_ALIAS).sort((a, b) => b.length - a.length).join('|')

function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

function tidyGrams(grams: number): number {
  if (grams < 10) return Math.max(0.2, Math.round(grams * 10) / 10)
  return Math.max(1, Math.round(grams))
}

function gramsFor(food: Food | null, qty: number, unit: string | null, servingFraction: number | null): number {
  if (servingFraction != null) return tidyGrams((food?.serving ?? 100) * servingFraction)
  if (!unit || unit === 'count') return tidyGrams((food?.units.piece ?? food?.serving ?? 100) * qty)
  if (unit === 'g') return tidyGrams(qty)
  if (unit === 'kg') return tidyGrams(qty * 1000)
  if (unit === 'oz') return tidyGrams(qty * 28.3495)
  if (unit === 'lb') return tidyGrams(qty * 453.592)
  if (unit === 'ml') return tidyGrams(qty)
  if (unit === 'l') return tidyGrams(qty * 1000)
  if (food?.units[unit]) return tidyGrams(food.units[unit] * qty)
  const size = unit === 'small' ? 0.8 : unit === 'large' ? 1.25 : unit === 'medium' ? 1 : null
  if (size && food) return tidyGrams(food.serving * size * qty)
  return tidyGrams((food?.serving ?? 100) * qty)
}

type ParsedQty = { qty: number; unit: string | null; name: string; servingFraction: number | null }

function parseQty(raw: string): ParsedQty {
  let text = raw.trim().replace(/\s+/g, ' ').replace(/\bof\b/gi, ' ').replace(/\s+/g, ' ').trim()
  const exact = searchFoods(text, 1)[0]
  if (exact && exact.score >= 0.99) return { qty: 1, unit: null, name: text, servingFraction: null }
  const half = text.match(/^(?:a\s+)?(?:half|1\/2)\s+(?:an?\s+)?(.+)$/i)
  if (half?.[1]) return { qty: 1, unit: null, name: half[1], servingFraction: 0.5 }
  const quarter = text.match(/^(?:a|an)\s+quarter\s+(?:an?\s+)?(.+)$/i)
  if (quarter?.[1]) return { qty: 1, unit: null, name: quarter[1], servingFraction: 0.25 }
  const numberUnit = text.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(${UNIT_PATTERN})\\b\\s*(.*)$`, 'i'))
  if (numberUnit) {
    const unit = UNIT_ALIAS[numberUnit[2].toLowerCase()] ?? null
    const name = (numberUnit[3] || '').trim()
    if (name) return { qty: Number(numberUnit[1]), unit, name, servingFraction: null }
  }
  const numberOnly = text.match(/^(\d+(?:\.\d+)?)\s+(.+)$/)
  if (numberOnly?.[2]) return { qty: Number(numberOnly[1]), unit: null, name: numberOnly[2], servingFraction: null }
  const articleUnit = text.match(new RegExp(`^(?:a|an|one)\\s+(${UNIT_PATTERN})\\b\\s*(.*)$`, 'i'))
  if (articleUnit) {
    const unit = UNIT_ALIAS[articleUnit[1].toLowerCase()] ?? null
    const name = (articleUnit[2] || '').trim()
    if (name) return { qty: 1, unit, name, servingFraction: null }
  }
  const article = text.match(/^(?:a|an)\s+(.+)$/i)
  if (article?.[1]) return { qty: 1, unit: null, name: article[1], servingFraction: null }
  return { qty: 1, unit: null, name: text, servingFraction: null }
}

export function parseClause(raw: string, key = '0'): DraftItem {
  const cleaned = raw.replace(/^(i\s+)?(just\s+)?(ate|eaten|had|have)\s+/i, '').trim()
  const parsed = parseQty(cleaned)
  const ranked = searchFoods(parsed.name, 5)
  const top = ranked[0]
  const second = ranked[1]
  const confident = !!top && top.score >= 0.9 && (second?.score ?? 0) < top.score - 0.05
  const usable = !!top && top.score >= 0.72
  const food = usable ? top.food : null
  const grams = gramsFor(food, parsed.qty, parsed.unit, parsed.servingFraction)
  return {
    key,
    raw,
    query: parsed.name,
    foodId: food?.id ?? null,
    name: food?.name ?? titleCase(parsed.name),
    grams,
    per100: food?.per100 ?? null,
    source: food ? 'offline' : 'manual',
    confidence: top?.score ?? 0,
    alternatives: (confident ? [] : ranked.filter((row) => row.score >= 0.45).map((row) => ({ id: row.food.id, name: row.food.name }))).slice(0, 4),
  }
}

export function parseMealText(text: string): DraftItem[] {
  return splitClauses(text)
    .map((clause) => clause.replace(/^(i\s+)?(just\s+)?(ate|eaten|had)\s+/i, '').trim())
    .filter((clause) => clause.length > 1 && !/^(and|with|plus)$/i.test(clause))
    .map((clause, index) => parseClause(clause, `c${index}`))
}
