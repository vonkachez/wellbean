import { netOf, type Nutrients } from './nutrients'

export type PortionLimit = 'net carbs' | 'carbs' | 'calories' | 'fat' | 'protein' | 'a usual serving'

export type PortionFit = {
  grams: number
  limit: PortionLimit
  over: boolean
}

export function portionFit(
  per100: Nutrients,
  left: { kcal: number; proteinG: number; fatG: number; netCarbG: number; carbG?: number },
  fallbackServing: number,
  carb: 'net' | 'total' = 'net',
): PortionFit {
  const net = netOf(per100)
  const options: { grams: number; limit: PortionLimit }[] = []
  if (carb === 'net' && net > 0.05) options.push({ grams: (Math.max(0, left.netCarbG) / net) * 100, limit: 'net carbs' })
  if (carb === 'total' && per100.carbs > 0.3) options.push({ grams: (Math.max(0, left.carbG ?? left.netCarbG) / per100.carbs) * 100, limit: 'carbs' })
  if (per100.kcal > 1) options.push({ grams: (Math.max(0, left.kcal) / per100.kcal) * 100, limit: 'calories' })
  if (per100.fat > 0.3) options.push({ grams: (Math.max(0, left.fatG) / per100.fat) * 100, limit: 'fat' })
  if (per100.protein > 0.5) options.push({ grams: (Math.max(0, left.proteinG) / per100.protein) * 100, limit: 'protein' })
  if (options.length === 0) {
    return { grams: Math.round(fallbackServing), limit: 'a usual serving', over: false }
  }
  options.sort((a, b) => a.grams - b.grams)
  const best = options[0]
  const grams = Math.max(0, Math.min(600, Math.round(best?.grams ?? 0)))
  return { grams, limit: best?.limit ?? 'a usual serving', over: grams < 8 }
}
