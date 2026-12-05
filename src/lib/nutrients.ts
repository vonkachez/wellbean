export type Nutrients = {
  kcal: number
  protein: number
  fat: number
  carbs: number
  fiber: number
  sodium: number
  potassium: number
  magnesium: number
}

export const ZERO_NUTRIENTS: Nutrients = {
  kcal: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  fiber: 0,
  sodium: 0,
  potassium: 0,
  magnesium: 0,
}

export function netOf(n: Nutrients): number {
  return Math.max(0, n.carbs - n.fiber)
}

export function addN(a: Nutrients, b: Nutrients): Nutrients {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    fat: a.fat + b.fat,
    carbs: a.carbs + b.carbs,
    fiber: a.fiber + b.fiber,
    sodium: a.sodium + b.sodium,
    potassium: a.potassium + b.potassium,
    magnesium: a.magnesium + b.magnesium,
  }
}

export function scalePer100(per100: Nutrients, grams: number): Nutrients {
  const f = grams / 100
  return {
    kcal: per100.kcal * f,
    protein: per100.protein * f,
    fat: per100.fat * f,
    carbs: per100.carbs * f,
    fiber: per100.fiber * f,
    sodium: per100.sodium * f,
    potassium: per100.potassium * f,
    magnesium: per100.magnesium * f,
  }
}

export function sumPortions(items: { grams: number; per100: Nutrients }[]): Nutrients {
  return items.reduce((acc, item) => addN(acc, scalePer100(item.per100, item.grams)), { ...ZERO_NUTRIENTS })
}
