export type DietId = 'keto' | 'balanced' | 'mediterranean' | 'low-carb' | 'high-protein' | 'paleo' | 'custom'

export type MacroKey = 'netCarbs' | 'carbs' | 'protein' | 'fat' | 'kcal' | 'fiber'

export type DietRules = {
  id: DietId
  name: string
  blurb: string
  hero: MacroKey
  rings: MacroKey[]
  /** net-cap: carbohydrate is a ceiling (net carbs). share: carbs or fat are a percent of calories. */
  carbMode: 'net-cap' | 'share'
  /** Fraction of calories assigned to total carbohydrate when carbMode is share and fatShare is null. */
  carbShare: number
  /** When set, fat takes this fraction of calories and carbohydrate fills the rest. */
  fatShare: number | null
  proteinPerLb: number
  fiberFemale: number
  fiberMale: number
  sodiumBase: number
  electrolyte: 'keto' | 'mild' | 'standard'
  ketoFlu: boolean
  showSodiumOnHome: boolean
}

export const DIETS: DietRules[] = [
  {
    id: 'keto',
    name: 'Keto',
    blurb: 'Net carbs stay capped. Protein is set from goal weight. Fat fills the rest.',
    hero: 'netCarbs',
    rings: ['protein', 'fat', 'kcal'],
    carbMode: 'net-cap',
    carbShare: 0,
    fatShare: null,
    proteinPerLb: 1,
    fiberFemale: 20,
    fiberMale: 20,
    sodiumBase: 5000,
    electrolyte: 'keto',
    ketoFlu: true,
    showSodiumOnHome: true,
  },
  {
    id: 'balanced',
    name: 'Balanced',
    blurb: 'About half the calories from carbohydrate, enough protein, fat in the middle of the usual range.',
    hero: 'kcal',
    rings: ['protein', 'carbs', 'fat'],
    carbMode: 'share',
    carbShare: 0.5,
    fatShare: null,
    proteinPerLb: 0.7,
    fiberFemale: 25,
    fiberMale: 38,
    sodiumBase: 2300,
    electrolyte: 'standard',
    ketoFlu: false,
    showSodiumOnHome: false,
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean',
    blurb: 'Plants, fish, and olive oil. Fat is a larger share. Fiber stays high.',
    hero: 'kcal',
    rings: ['fat', 'fiber', 'protein'],
    carbMode: 'share',
    carbShare: 0,
    fatShare: 0.35,
    proteinPerLb: 0.7,
    fiberFemale: 30,
    fiberMale: 30,
    sodiumBase: 2300,
    electrolyte: 'standard',
    ketoFlu: false,
    showSodiumOnHome: false,
  },
  {
    id: 'low-carb',
    name: 'Low-carb',
    blurb: 'A higher carb ceiling than keto. Net carbs stay capped. Electrolytes get a smaller bump.',
    hero: 'netCarbs',
    rings: ['protein', 'fat', 'kcal'],
    carbMode: 'net-cap',
    carbShare: 0,
    fatShare: null,
    proteinPerLb: 0.9,
    fiberFemale: 25,
    fiberMale: 25,
    sodiumBase: 3500,
    electrolyte: 'mild',
    ketoFlu: false,
    showSodiumOnHome: true,
  },
  {
    id: 'high-protein',
    name: 'High-protein',
    blurb: 'About 1 gram of protein per pound of current weight. Carbs and fat share what is left.',
    hero: 'protein',
    rings: ['kcal', 'carbs', 'fat'],
    carbMode: 'share',
    carbShare: 0.35,
    fatShare: null,
    proteinPerLb: 1,
    fiberFemale: 25,
    fiberMale: 38,
    sodiumBase: 2300,
    electrolyte: 'standard',
    ketoFlu: false,
    showSodiumOnHome: false,
  },
  {
    id: 'paleo',
    name: 'Paleo',
    blurb: 'Meat, fish, eggs, vegetables, fruit, and tubers. No grains, legumes, or dairy in the suggestions.',
    hero: 'kcal',
    rings: ['protein', 'carbs', 'fat'],
    carbMode: 'share',
    carbShare: 0.35,
    fatShare: null,
    proteinPerLb: 0.8,
    fiberFemale: 25,
    fiberMale: 30,
    sodiumBase: 2300,
    electrolyte: 'standard',
    ketoFlu: false,
    showSodiumOnHome: false,
  },
  {
    id: 'custom',
    name: 'Custom',
    blurb: 'You set protein, carbohydrate, and optional fat. Calories still come from the formula unless you set them.',
    hero: 'kcal',
    rings: ['protein', 'carbs', 'fat'],
    carbMode: 'share',
    carbShare: 0.5,
    fatShare: null,
    proteinPerLb: 0.7,
    fiberFemale: 28,
    fiberMale: 28,
    sodiumBase: 2300,
    electrolyte: 'standard',
    ketoFlu: false,
    showSodiumOnHome: false,
  },
]

export function dietRules(id: DietId | undefined): DietRules {
  return DIETS.find((diet) => diet.id === id) ?? DIETS[0]!
}

export function defaultCapFor(id: DietId): number | null {
  if (id === 'keto') return 20
  if (id === 'low-carb') return 75
  return null
}

/** Which built-in lessons belong on this preset. */
export function lessonAllowed(topicId: string, diet: DietId): boolean {
  const map: Record<string, DietId[] | 'all'> = {
    'keto-basics': ['keto'],
    'net-carbs': ['keto', 'low-carb'],
    electrolytes: ['keto', 'low-carb'],
    'fat-budget': ['keto', 'low-carb'],
    'balanced-plate': ['balanced', 'custom'],
    'mediterranean-pattern': ['mediterranean'],
    'paleo-plate': ['paleo'],
    'high-protein-plate': ['high-protein'],
    protein: 'all',
    fiber: 'all',
    'how-budget-works': 'all',
    plateau: 'all',
    'simple-meals': 'all',
    'water-sleep': 'all',
  }
  const allow = map[topicId] ?? 'all'
  return allow === 'all' || allow.includes(diet)
}
