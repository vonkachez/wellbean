import type { Food } from '../data/foods'

export type UnitKind = 'mass' | 'volume' | 'count' | 'serving'

const LIQUID = /\b(tea|coffee|espresso|latte|milk|cream|broth|stock|oil|sauce|water|juice|soda|wine|beer|vinegar|drink|smoothie|soup|kefir|kombucha)\b/i
const OIL = /\boil\b/i

const VOLUME_UNITS = new Set(['ml', 'l', 'cup', 'tbsp', 'tsp', 'fl oz', 'splash'])
const MASS_UNITS = new Set(['g', 'kg', 'oz', 'lb'])
const COUNT_UNITS = new Set(['piece', 'slice', 'egg', 'large', 'medium', 'small', 'clove', 'strip', 'fillet', 'link', 'breast', 'thigh', 'wing', 'stalk', 'spear', 'chop', 'can'])

export function isLiquidName(name: string): boolean {
  return LIQUID.test(name)
}

export function densityGPerMl(name: string): number {
  return OIL.test(name) ? 0.92 : 1
}

export function unitKindFor(name: string, unit: string | null): UnitKind {
  const normalized = unit?.toLowerCase() ?? ''
  if (VOLUME_UNITS.has(normalized)) return 'volume'
  if (MASS_UNITS.has(normalized)) return 'mass'
  if (COUNT_UNITS.has(normalized)) return 'count'
  if (isLiquidName(name)) return 'volume'
  if (normalized) return 'serving'
  return 'mass'
}

export type MeasureChoice = { unit: string; label: string }

export function unitChoices(kind: UnitKind, food: Food | null): MeasureChoice[] {
  const base: MeasureChoice[] =
    kind === 'volume'
      ? [
          { unit: 'ml', label: 'mL' },
          { unit: 'fl oz', label: 'fl oz' },
          { unit: 'cup', label: 'cups' },
          { unit: 'tbsp', label: 'tbsp' },
          { unit: 'tsp', label: 'tsp' },
        ]
      : kind === 'count'
        ? [
            { unit: 'piece', label: 'pieces' },
            { unit: 'slice', label: 'slices' },
            { unit: 'egg', label: 'eggs' },
          ]
        : [
            { unit: 'g', label: 'g' },
            { unit: 'oz', label: 'oz' },
            { unit: 'cup', label: 'cups' },
          ]
  const extra = Object.keys(food?.units ?? {})
    .filter((unit) => !base.some((choice) => choice.unit === unit))
    .map((unit) => ({ unit, label: unit }))
  return [...base, ...extra]
}

export function gramsFromMeasure(input: { quantity: number; unit: string; name: string; food: Food | null }): number {
  const quantity = Number.isFinite(input.quantity) ? input.quantity : 0
  const unit = input.unit.toLowerCase()
  const fromFood = input.food?.units[unit]
  if (fromFood) return tidy(fromFood * quantity)
  const density = densityGPerMl(input.name)
  if (unit === 'g') return tidy(quantity)
  if (unit === 'kg') return tidy(quantity * 1000)
  if (unit === 'oz') return tidy(quantity * 28.3495)
  if (unit === 'lb') return tidy(quantity * 453.592)
  if (unit === 'ml') return tidy(quantity * density)
  if (unit === 'l') return tidy(quantity * 1000 * density)
  if (unit === 'fl oz') return tidy(quantity * 29.5735 * density)
  if (unit === 'cup') return tidy(quantity * (input.food?.units.cup ?? 240 * density))
  if (unit === 'tbsp') return tidy(quantity * (input.food?.units.tbsp ?? 15 * density))
  if (unit === 'tsp') return tidy(quantity * (input.food?.units.tsp ?? 5 * density))
  if (unit === 'splash') return tidy(5 * density)
  if (unit === 'handful') return tidy(input.food?.serving ? input.food.serving * 0.4 : 30)
  if (unit === 'piece' || unit === 'egg' || unit === 'slice' || unit === 'large' || unit === 'medium' || unit === 'small') {
    const each = input.food?.units[unit] ?? input.food?.units.piece ?? input.food?.serving ?? 100
    const scale = unit === 'small' ? 0.8 : unit === 'large' ? 1.25 : 1
    return tidy(each * scale * quantity)
  }
  return tidy((input.food?.serving ?? 100) * quantity)
}

function tidy(grams: number): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0
  if (grams < 10) return Math.max(0.2, Math.round(grams * 10) / 10)
  return Math.max(1, Math.round(grams))
}

export type AmountChip = { label: string; quantity: number; unit: string; assumption?: string }

export function clarificationChips(input: { name: string; unit: string; question: string | null; confidence: number }): AmountChip[] {
  if (input.confidence >= 0.8 && !input.question) return []
  const blob = `${input.name} ${input.unit} ${input.question ?? ''}`.toLowerCase()
  if (/sweet/.test(blob) && /tea|coffee/.test(blob)) {
    return [
      { label: 'Unsweetened', quantity: 0, unit: input.unit, assumption: 'Unsweetened' },
      { label: 'Sweetened', quantity: 0, unit: input.unit, assumption: 'Sweetened' },
    ]
  }
  if (/splash|how much/.test(blob) && /cream|milk|oil|sauce/.test(blob)) {
    return [
      { label: 'splash', quantity: 1, unit: 'splash' },
      { label: '1 tbsp', quantity: 1, unit: 'tbsp' },
      { label: '2 tbsp', quantity: 2, unit: 'tbsp' },
    ]
  }
  return []
}
