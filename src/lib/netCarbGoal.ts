export const NET_CARB_GOAL_LABEL = 'Net carb goal'

export const NET_CARB_GOAL_HELP =
  'Net carbs = total carbs minus fiber. This is your daily goal to stay at or under. Keto: 20 g is the classic start (20-30 g works for most). Low-carb: 50-100 g.'

export type NetCapDiet = 'keto' | 'low-carb'

export function netCarbSliderRange(diet: NetCapDiet): { min: number; max: number; recommended: number | null } {
  if (diet === 'keto') return { min: 10, max: 50, recommended: 20 }
  return { min: 30, max: 150, recommended: null }
}

/** Thumb-center position of a mark on a range input, as a CSS left value. */
export function rangeTickLeft(min: number, max: number, mark: number, thumbPx = 16): string {
  const fraction = (mark - min) / (max - min)
  const nudge = (0.5 - fraction) * thumbPx
  return `calc(${fraction * 100}% + ${nudge}px)`
}
