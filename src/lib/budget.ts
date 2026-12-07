import { dietRules, type DietId, type MacroKey } from '../data/diets'
import type { ActivityLevel, CoachAdjustments, Sex } from '../types'
import { clamp, roundTo } from './number'

/** Standard activity factors used with Mifflin–St Jeor. Not part of the 1990 paper. */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
}

export type Targets = {
  kcal: number
  proteinG: number
  fatG: number
  carbG: number
  netCarbG: number
  fiberG: number
  sodiumMg: number
  potassiumMg: number
  magnesiumMg: number
  waterMl: number
  hero: MacroKey
  rings: MacroKey[]
  /** True when carbohydrate is a ceiling (keto and low-carb). */
  carbIsCap: boolean
  diet: DietId
}

export type BudgetActivity = { met: number; minutes: number; kcal: number }

export type BudgetInput = {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  goalWeightKg: number
  activity: ActivityLevel
  diet?: DietId
  netCarbCap: number
  customProteinG?: number
  customCarbG?: number
  customFatG?: number
  customFiberG?: number
  customSodiumMg?: number
  customKcal?: number
  activities: BudgetActivity[]
  tdeeOffset: number
  coach?: CoachAdjustments | null
  ignoreCoach?: boolean
}

export type Budget = {
  bmr: number
  tdee: number
  adjustedTdee: number
  baseTargetKcal: number
  exerciseKcal: number
  mode: 'lose' | 'maintain' | 'gain'
  notes: string[]
  target: Targets
}

const LB_PER_KG = 2.2046226218

/** Mifflin–St Jeor, kcal/day. Weight in kg, height in cm, age in years. */
export function bmrMifflin(sex: Sex, kg: number, cm: number, age: number): number {
  const base = 10 * kg + 6.25 * cm - 5 * age
  return sex === 'male' ? base + 5 : base - 161
}

export function computeBudget(input: BudgetInput): Budget {
  const notes: string[] = []
  const bmr = bmrMifflin(input.sex, input.weightKg, input.heightCm, input.age)
  const tdee = bmr * ACTIVITY_FACTORS[input.activity]
  const adjustedTdee = Math.max(bmr, tdee + input.tdeeOffset)
  if (Math.abs(input.tdeeOffset) >= 10) {
    notes.push(
      input.tdeeOffset < 0
        ? `Weekly reviews lowered maintenance by ${Math.abs(Math.round(input.tdeeOffset))} kcal.`
        : `Weekly reviews raised maintenance by ${Math.round(input.tdeeOffset)} kcal.`,
    )
  }

  const heightM = input.heightCm / 100
  const bmi = heightM > 0 ? input.weightKg / (heightM * heightM) : 0
  const gapKg = input.weightKg - input.goalWeightKg
  let mode: Budget['mode'] = 'maintain'
  if (gapKg > 1.5) mode = 'lose'
  if (gapKg < -1.5) mode = 'gain'
  if (mode === 'lose' && bmi > 0 && bmi < 20) {
    mode = 'maintain'
    notes.push('BMI is under 20, so the budget stays at maintenance. A deficit is a doctor conversation.')
  }
  if (input.age < 18) {
    mode = 'maintain'
    notes.push('This budget is built for adults, so no deficit is applied.')
  }

  let kcal = adjustedTdee
  if (mode === 'lose') kcal = adjustedTdee * 0.85
  if (mode === 'gain') kcal = adjustedTdee * 1.1

  const sexFloor = input.sex === 'female' ? 1200 : 1500
  const floor = Math.max(sexFloor, bmr)
  if (mode === 'lose' && kcal < floor) {
    notes.push(`The cut would have gone under ${Math.round(floor)} kcal, so the budget stops there.`)
    kcal = floor
  }
  if (mode !== 'lose' && kcal < bmr) kcal = bmr

  const baseTargetKcal = kcal
  const exerciseKcal = Math.max(0, input.activities.reduce((sum, item) => sum + item.kcal, 0))
  kcal += exerciseKcal

  const diet = input.diet ?? 'keto'
  const rules = dietRules(diet)
  const goalLb = input.goalWeightKg * LB_PER_KG
  const currentLb = Math.max(1, input.weightKg * LB_PER_KG)
  const refLb = mode === 'gain' ? currentLb : goalLb
  const minP = Math.max(60, 0.7 * (diet === 'keto' ? refLb : currentLb))
  const maxP = Math.max(minP, currentLb * (diet === 'high-protein' ? 1.15 : 1))
  let proteinG = currentLb * rules.proteinPerLb
  if (diet === 'keto') {
    proteinG = mode === 'lose' ? goalLb * 1 : mode === 'gain' ? currentLb * 0.8 : goalLb * 0.8
    if (mode === 'lose' && proteinG < currentLb * 0.6) {
      notes.push('Protein follows your goal weight. A closer interim goal keeps protein more generous while you lose.')
    }
  } else if (diet === 'low-carb') {
    proteinG = (mode === 'lose' ? 0.9 : 0.8) * goalLb
  } else if (diet === 'custom') {
    proteinG = input.customProteinG && input.customProteinG > 0 ? input.customProteinG : currentLb * 0.7
  }
  proteinG = clamp(proteinG, Math.min(minP, maxP), maxP)

  const capDiet = rules.carbMode === 'net-cap'
  if (capDiet) {
    proteinG += (exerciseKcal * 0.15) / 4
    if (proteinG > maxP) {
      proteinG = maxP
      notes.push('Extra protein from exercise stopped at about 1 g per pound of current weight. The rest of those calories went to fat.')
    }
  }

  if (diet === 'custom' && input.customKcal && input.customKcal > 0) {
    kcal = input.customKcal + exerciseKcal
    notes.push('Calories are the number you set, plus today’s activity.')
  }

  let netCarbG = capDiet ? clamp(input.netCarbCap, 0, diet === 'keto' ? 100 : 180) : 0
  let carbG = netCarbG
  const coach = !input.ignoreCoach ? input.coach : null
  if (coach) {
    if (capDiet && typeof coach.net_carb_cap_g === 'number' && Number.isFinite(coach.net_carb_cap_g)) {
      netCarbG = clamp(coach.net_carb_cap_g, 0, 180)
      carbG = netCarbG
      notes.push(`Your specialist set the net carb cap to ${Math.round(netCarbG)} g.`)
    }
    if (typeof coach.protein_g === 'number' && Number.isFinite(coach.protein_g)) {
      proteinG = clamp(coach.protein_g, 50, maxP)
      notes.push(`Your specialist set protein to ${Math.round(proteinG)} g.`)
    }
    if (typeof coach.calorie_offset === 'number' && coach.calorie_offset !== 0 && Number.isFinite(coach.calorie_offset)) {
      kcal += coach.calorie_offset
      notes.push(
        coach.calorie_offset < 0
          ? `Your specialist lowered the day by ${Math.abs(Math.round(coach.calorie_offset))} kcal.`
          : `Your specialist raised the day by ${Math.round(coach.calorie_offset)} kcal.`,
      )
      if (kcal < floor) {
        kcal = floor
        notes.push('That change was kept above the calorie floor.')
      }
    }
  }

  let proteinR = Math.round(proteinG)
  if (!capDiet && diet !== 'custom') {
    if (rules.fatShare) {
      const fatFromShare = (kcal * rules.fatShare) / 9
      carbG = Math.max(0, (kcal - proteinR * 4 - fatFromShare * 9) / 4)
    } else {
      carbG = (kcal * rules.carbShare) / 4
    }
    netCarbG = carbG
  }
  if (diet === 'custom') {
    carbG = input.customCarbG && input.customCarbG > 0 ? input.customCarbG : 200
    netCarbG = carbG
  }

  const carbForCalories = capDiet ? netCarbG : carbG
  const carbR = Math.round(carbForCalories)
  if (capDiet) netCarbG = carbR
  else carbG = carbR
  let fatG = (kcal - proteinR * 4 - carbR * 4) / 9
  if (diet === 'custom' && input.customFatG && input.customFatG > 0) {
    fatG = input.customFatG
    kcal = proteinR * 4 + carbR * 4 + fatG * 9
    notes.push('Fat is the amount you set, so calories follow protein, carbohydrate, and fat.')
  }
  const fatFloor = capDiet ? 30 : 35
  if (fatG < fatFloor && !(diet === 'custom' && input.customFatG && input.customFatG > 0)) {
    const minProteinR = Math.round(Math.min(minP, maxP))
    const fatIfMin = (kcal - minProteinR * 4 - carbR * 4) / 9
    if (fatIfMin >= fatFloor) {
      proteinR = Math.round((kcal - carbR * 4 - fatFloor * 9) / 4)
      proteinR = clamp(proteinR, minProteinR, Math.round(proteinG))
      fatG = (kcal - proteinR * 4 - carbR * 4) / 9
      notes.push(`Protein was trimmed slightly so fat does not fall under ${fatFloor} g.`)
    } else {
      proteinR = minProteinR
      fatG = fatFloor
      kcal = proteinR * 4 + carbR * 4 + fatFloor * 9
      notes.push(`Calories were raised so the day still includes at least ${fatFloor} g of fat.`)
    }
  }

  const fatR = Math.round(fatG)
  const published = proteinR * 4 + carbR * 4 + fatR * 9
  const blocks = input.activities.reduce((sum, item) => sum + (item.minutes / 30) * (item.met / 3.5), 0)
  const sodiumBase = diet === 'custom' && input.customSodiumMg && input.customSodiumMg > 0 ? input.customSodiumMg : rules.sodiumBase
  const sodiumBump = rules.electrolyte === 'keto' ? 400 : rules.electrolyte === 'mild' ? 250 : 120
  const sodiumExtraCap = rules.electrolyte === 'keto' ? 2000 : rules.electrolyte === 'mild' ? 1200 : 600
  const sodium = sodiumBase + Math.min(sodiumExtraCap, Math.round(sodiumBump * blocks))
  const potassiumBase = input.sex === 'male' ? 3400 : 2600
  const potassiumBump = rules.electrolyte === 'standard' ? 80 : 150
  const potassium = Math.min(4700, potassiumBase + Math.min(800, Math.round(potassiumBump * blocks)))
  const magnesium = (input.sex === 'male' ? 420 : 320) + Math.min(80, Math.round((rules.electrolyte === 'standard' ? 8 : 15) * blocks))
  const fiberBase = diet === 'custom' && input.customFiberG && input.customFiberG > 0
    ? input.customFiberG
    : input.sex === 'male'
      ? rules.fiberMale
      : rules.fiberFemale
  const water = (input.sex === 'male' ? 3000 : 2200) + Math.min(2000, Math.round(350 * blocks))

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    adjustedTdee: Math.round(adjustedTdee),
    baseTargetKcal: Math.round(baseTargetKcal),
    exerciseKcal: Math.round(exerciseKcal),
    mode,
    notes,
    target: {
      kcal: published,
      proteinG: proteinR,
      fatG: fatR,
      carbG: capDiet ? carbR : carbR,
      netCarbG: capDiet ? carbR : carbR,
      fiberG: fiberBase,
      sodiumMg: sodium,
      potassiumMg: potassium,
      magnesiumMg: magnesium,
      waterMl: water,
      hero: rules.hero,
      rings: rules.rings,
      carbIsCap: capDiet,
      diet,
    },
  }
}

export function activityKcal(met: number, weightKg: number, minutes: number): number {
  return Math.max(0, (met - 1) * weightKg * (minutes / 60))
}

export function bmiOf(kg: number, cm: number): number {
  const m = cm / 100
  if (m <= 0) return 0
  return roundTo(kg / (m * m), 1)
}
