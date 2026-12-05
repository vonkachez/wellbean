import { addDays, daysBetween } from './dates'
import { clamp, roundTo } from './number'
import type { WeeklyReview } from '../types'

export type TrendPoint = { date: string; kg: number; trend: number }

/** Each weigh-in moves the trend part of the way. A one-day gap moves it 30%. */
export function trendSeries(weighIns: { date: string; kg: number }[]): TrendPoint[] {
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date))
  const out: TrendPoint[] = []
  let trend = 0
  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i]
    if (!row) continue
    if (i === 0) trend = row.kg
    else {
      const prev = sorted[i - 1]
      const gap = Math.max(1, daysBetween(prev?.date ?? row.date, row.date))
      const alpha = 1 - 0.7 ** gap
      trend = trend + alpha * (row.kg - trend)
    }
    out.push({ date: row.date, kg: row.kg, trend })
  }
  return out
}

/** Wishnofsky: about 7,700 kcal per kg of body tissue. */
export const KCAL_PER_KG = 7700

export function impliedExpenditure(avgIntake: number, deltaKg: number, days: number): number {
  if (days <= 0) return avgIntake
  return avgIntake - (deltaKg * KCAL_PER_KG) / days
}

export type ReviewDay = {
  date: string
  kcal: number
  protein: number
  netCarbs: number
  sodium: number
  fiber: number
  logged: boolean
}

export function reviewWeek(input: {
  today: string
  tdee: number
  baseTargetKcal: number
  offset: number
  weighIns: { date: string; kg: number }[]
  days: ReviewDay[]
  proteinTarget: number
  netCarbCap: number
  sodiumTarget: number
}): WeeklyReview {
  const windowStart = addDays(input.today, -6)
  const inWindow = input.days.filter((day) => day.date >= windowStart && day.date <= input.today)
  const logged = inWindow.filter((day) => day.logged)
  const series = trendSeries(input.weighIns.filter((row) => row.date <= input.today))
  const recent = series.filter((point) => point.date >= addDays(input.today, -14))
  const suggestions = buildSuggestions(logged, input)
  const empty: WeeklyReview = {
    ready: false,
    reason: `Need at least 5 logged days and two weigh-ins a few days apart. This week has ${logged.length} logged day${logged.length === 1 ? '' : 's'} and ${recent.length} recent weigh-in${recent.length === 1 ? '' : 's'}.`,
    loggedDays: logged.length,
    spanDays: 0,
    actualDeltaKg: null,
    predictedDeltaKg: null,
    avgIntake: null,
    impliedExpenditure: null,
    suggestedOffset: null,
    offsetDelta: null,
    suggestions,
    trendStartKg: null,
    trendEndKg: null,
  }
  if (logged.length < 5 || recent.length < 2) return empty
  const older = recent[0]
  const newer = recent[recent.length - 1]
  if (!older || !newer) return empty
  const span = Math.max(1, daysBetween(older.date, newer.date))
  if (span < 5) {
    return { ...empty, reason: 'The weigh-ins are too close together. A few more mornings will make the trend worth trusting.' }
  }
  const actualDelta = newer.trend - older.trend
  const avgIntake = logged.reduce((sum, day) => sum + day.kcal, 0) / logged.length
  const implied = impliedExpenditure(avgIntake, actualDelta, span)
  const predicted = ((input.baseTargetKcal - (input.tdee + input.offset)) * span) / KCAL_PER_KG
  const error = implied - (input.tdee + input.offset)
  const step = clamp(error * 0.25, -150, 150)
  const suggested = clamp(input.offset + step, -500, 500)
  return {
    ready: true,
    reason: '',
    loggedDays: logged.length,
    spanDays: span,
    actualDeltaKg: roundTo(actualDelta, 2),
    predictedDeltaKg: roundTo(predicted, 2),
    avgIntake: Math.round(avgIntake),
    impliedExpenditure: Math.round(implied),
    suggestedOffset: Math.round(suggested),
    offsetDelta: Math.round(suggested - input.offset),
    suggestions: suggestions.slice(0, 3),
    trendStartKg: roundTo(older.trend, 2),
    trendEndKg: roundTo(newer.trend, 2),
  }
}

function buildSuggestions(
  logged: ReviewDay[],
  input: { proteinTarget: number; netCarbCap: number; sodiumTarget: number; currentWeightKg?: number },
): string[] {
  const out: string[] = []
  if (logged.length < 5) {
    out.push('Log full days. The weekly adjustment is only as good as the meals that were written down.')
  }
  if (logged.length === 0) {
    out.push('Keep the same rhythm: hit protein, stay under the carb cap, and weigh in a few mornings.')
    return out.slice(0, 3)
  }
  const avg = (pick: (day: ReviewDay) => number) => logged.reduce((sum, day) => sum + pick(day), 0) / logged.length
  if (avg((day) => day.protein) < input.proteinTarget * 0.8) {
    out.push('Protein averaged under 80% of the budget. Eggs, tuna, or a whey scoop closes that without using the carb cap.')
  }
  const overCarb = logged.filter((day) => day.netCarbs > input.netCarbCap + 2).length
  if (overCarb >= 3) {
    out.push(`Net carbs went over the cap on ${overCarb} days. The usual leaks are nuts, yogurt, berries, and sauces.`)
  }
  if (avg((day) => day.sodium) < input.sodiumTarget * 0.6) {
    out.push('Sodium stayed low. A cup of broth or a measured pinch of salt is the straightforward fix.')
  }
  if (avg((day) => day.fiber) < 10) {
    out.push('Fiber averaged under 10 g. Broccoli, avocado, chia, or a few raspberries fit the cap better than an unplanned supplement.')
  }
  if (out.length === 0) {
    out.push('Keep the same rhythm next week: hit protein, stay under the carb cap, and weigh in a few mornings.')
  }
  return out.slice(0, 3)
}
