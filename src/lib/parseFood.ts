import { searchFoods, type Food } from '../data/foods'
import type { Nutrients } from './nutrients'
import { splitClauses } from './intent'
import { gramsFromMeasure, isLiquidName, unitKindFor, type UnitKind } from './portionUnits'

export type DraftItem = {
  key: string
  raw: string
  query: string
  foodId: string | null
  name: string
  grams: number
  quantity: number
  unit: string
  unitKind: UnitKind
  per100: Nutrients | null
  source: 'offline' | 'usda' | 'manual' | 'ai'
  portions?: { label: string; grams: number }[]
  densityGPerMl?: number | null
  confidence: number
  alternatives: { id: string; name: string }[]
  assumptions: string[]
  question: string | null
  prep: string
  estimate: boolean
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

function gramsFor(food: Food | null, name: string, qty: number, unit: string | null, servingFraction: number | null): number {
  if (servingFraction != null) return gramsFromMeasure({ quantity: servingFraction, unit: 'serving', name, food })
  return gramsFromMeasure({ quantity: qty, unit: unit ?? (isLiquidName(name) ? 'ml' : 'piece'), name, food })
}

type ParsedQty = { qty: number; unit: string | null; name: string; servingFraction: number | null }

function parseQty(raw: string): ParsedQty {
  let text = raw.trim().replace(/\s+/g, ' ').replace(/\bof\b/gi, ' ').replace(/\s+/g, ' ').trim()
  const exact = searchFoods(text, 1)[0]
  if (exact && exact.score >= 0.99) return { qty: 1, unit: null, name: text, servingFraction: null }
  const splash = text.match(/^(?:a\s+)?splash\s+(.+)$/i)
  if (splash?.[1]) return { qty: 1, unit: 'splash', name: splash[1], servingFraction: null }
  const handful = text.match(/^(?:a\s+)?handfuls?\s+(.+)$/i)
  if (handful?.[1]) return { qty: 1, unit: 'handful', name: handful[1], servingFraction: null }
  const couple = text.match(/^(?:a\s+)?(couple|few|several)\s+(.+)$/i)
  if (couple?.[2]) return { qty: couple[1]?.toLowerCase() === 'couple' ? 2 : 3, unit: null, name: couple[2], servingFraction: null }
  const fraction = text.match(/^(\d+)\s*\/\s*(\d+)\s+(?:an?\s+)?(.+)$/)
  if (fraction?.[3]) return { qty: 1, unit: null, name: fraction[3], servingFraction: Number(fraction[1]) / Number(fraction[2]) }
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
  const displayName = food?.name ?? titleCase(parsed.name)
  let unit = parsed.unit
  let quantity = parsed.servingFraction ?? parsed.qty
  if (parsed.servingFraction != null) unit = 'serving'
  if (!unit && isLiquidName(displayName)) {
    unit = 'ml'
    quantity = food?.units.cup ?? food?.serving ?? 240
  }
  if (!unit) unit = food?.units.piece ? 'piece' : 'serving'
  const unitKind = unitKindFor(displayName, unit)
  const grams = parsed.servingFraction != null
    ? gramsFor(food, displayName, parsed.servingFraction, 'serving', parsed.servingFraction)
    : gramsFor(food, displayName, quantity, unit, null)
  const vague = unit === 'splash' || unit === 'handful'
  return {
    key,
    raw,
    query: parsed.name,
    foodId: food?.id ?? null,
    name: displayName,
    grams,
    quantity,
    unit,
    unitKind,
    per100: food?.per100 ?? null,
    source: food ? 'offline' : 'manual',
    confidence: vague ? Math.min(top?.score ?? 0.4, 0.55) : top?.score ?? 0,
    alternatives: (confident ? [] : ranked.filter((row) => row.score >= 0.45).map((row) => ({ id: row.food.id, name: row.food.name }))).slice(0, 4),
    assumptions: vague ? [] : unit === 'ml' ? ['1 cup'] : [],
    question: vague ? `How much ${displayName.toLowerCase()}?` : null,
    prep: '',
    estimate: false,
  }
}

export function parseMealText(text: string): DraftItem[] {
  return splitClauses(text)
    .map((clause) => clause.replace(/^(i\s+)?(just\s+)?(ate|eaten|had)\s+/i, '').trim())
    .filter((clause) => clause.length > 1 && !/^(and|with|plus)$/i.test(clause))
    .map((clause, index) => parseClause(clause, `c${index}`))
}
