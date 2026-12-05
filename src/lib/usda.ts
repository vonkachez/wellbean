import type { Nutrients } from './nutrients'

type UsdaNutrient = {
  nutrientId?: number
  nutrientName?: string
  nutrientNumber?: string
  value?: number
  unitName?: string
}

type UsdaFood = {
  description?: string
  foodNutrients?: UsdaNutrient[]
  dataType?: string
}

function nutrientValue(list: UsdaNutrient[], ids: number[], nameIncludes: string[]): number {
  const found = list.find((item) => {
    const idMatch = item.nutrientId != null && ids.includes(item.nutrientId)
    const numberMatch = item.nutrientNumber != null && ids.map(String).includes(item.nutrientNumber)
    const name = (item.nutrientName ?? '').toLowerCase()
    const nameMatch = nameIncludes.some((part) => name.includes(part))
    return idMatch || numberMatch || nameMatch
  })
  return found?.value ?? 0
}

function energyKcal(list: UsdaNutrient[]): number {
  const kcal = list.find((item) => {
    const unit = (item.unitName ?? '').toUpperCase()
    const name = (item.nutrientName ?? '').toLowerCase()
    const isEnergy = item.nutrientId === 1008 || item.nutrientNumber === '208' || name.startsWith('energy')
    return isEnergy && unit !== 'KJ'
  })
  if (kcal?.value != null) return kcal.value
  const kj = list.find((item) => (item.unitName ?? '').toUpperCase() === 'KJ' && (item.nutrientName ?? '').toLowerCase().includes('energy'))
  return kj?.value != null ? kj.value / 4.184 : 0
}

export function nutrientsFromUsda(food: UsdaFood): Nutrients | null {
  const list = food.foodNutrients ?? []
  if (!list.length) return null
  return {
    kcal: energyKcal(list),
    protein: nutrientValue(list, [1003], ['protein']),
    fat: nutrientValue(list, [1004], ['total lipid', 'fat']),
    carbs: nutrientValue(list, [1005], ['carbohydrate']),
    fiber: nutrientValue(list, [1079], ['fiber']),
    sodium: nutrientValue(list, [1093], ['sodium']),
    potassium: nutrientValue(list, [1092], ['potassium']),
    magnesium: nutrientValue(list, [1090], ['magnesium']),
  }
}

export async function searchUsda(query: string, apiKey: string): Promise<{ name: string; per100: Nutrients } | null> {
  const key = apiKey.trim() || 'DEMO_KEY'
  const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search')
  url.searchParams.set('api_key', key)
  url.searchParams.set('query', query)
  url.searchParams.set('pageSize', '5')
  url.searchParams.set('dataType', 'Foundation,SR Legacy')
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    const data = (await response.json()) as { foods?: UsdaFood[] }
    const food = data.foods?.find((item) => item.description && item.foodNutrients?.length)
    if (!food?.description) return null
    const per100 = nutrientsFromUsda(food)
    if (!per100) return null
    return { name: food.description, per100 }
  } catch {
    return null
  }
}
