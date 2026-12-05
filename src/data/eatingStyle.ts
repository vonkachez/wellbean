/**
 * Eating style is separate from the macro preset.
 * Keto can be pescatarian. Custom starts from a style, then each food group is a switch.
 * Honey has no offline food yet; the switch still goes to the coach.
 */

export const FOOD_GROUP_IDS = [
  'red_meat',
  'poultry',
  'fish',
  'shellfish',
  'eggs',
  'dairy',
  'butter',
  'honey',
  'plants',
  'grains',
  'legumes',
] as const

export type FoodGroupId = (typeof FOOD_GROUP_IDS)[number]

export type FoodGroupMap = Record<FoodGroupId, boolean>

export const FOOD_GROUPS: { id: FoodGroupId; label: string; detail: string }[] = [
  { id: 'red_meat', label: 'Red meat', detail: 'Beef, pork, lamb' },
  { id: 'poultry', label: 'Poultry', detail: 'Chicken, turkey, duck' },
  { id: 'fish', label: 'Fish', detail: 'Salmon, tuna, sardines' },
  { id: 'shellfish', label: 'Shellfish', detail: 'Shrimp, crab, and the like' },
  { id: 'eggs', label: 'Eggs', detail: 'Including mayo' },
  { id: 'dairy', label: 'Dairy', detail: 'Cheese, yogurt, milk, cream' },
  { id: 'butter', label: 'Butter and ghee', detail: 'Separate from other dairy' },
  { id: 'honey', label: 'Honey', detail: 'No honey is in the food table yet' },
  { id: 'plants', label: 'Vegetables, fruit, nuts, oils', detail: 'Plant foods other than grains and beans' },
  { id: 'grains', label: 'Grains', detail: 'Oats, rice, bread' },
  { id: 'legumes', label: 'Beans and legumes', detail: 'Including tofu, peanuts, and soy sauce' },
]

export type EatingStyleBase =
  | 'omnivore'
  | 'flexitarian'
  | 'vegetarian'
  | 'lacto-vegetarian'
  | 'ovo-vegetarian'
  | 'vegan'
  | 'pescatarian'
  | 'carnivore'

export type EatingStyleId = EatingStyleBase | 'custom'

export const EATING_STYLES: { id: EatingStyleId; name: string; blurb: string }[] = [
  { id: 'omnivore', name: 'Omnivore', blurb: 'None. Every food group stays on.' },
  { id: 'flexitarian', name: 'Flexitarian', blurb: 'Nothing is banned. Meal ideas lean toward plants.' },
  { id: 'vegetarian', name: 'Vegetarian', blurb: 'Lacto-ovo. Eggs and dairy on. Meat and fish off.' },
  { id: 'lacto-vegetarian', name: 'Lacto-vegetarian', blurb: 'Dairy on. Eggs off. No meat or fish.' },
  { id: 'ovo-vegetarian', name: 'Ovo-vegetarian', blurb: 'Eggs on. Dairy and butter off. No meat or fish.' },
  { id: 'vegan', name: 'Vegan', blurb: 'No animal foods, including eggs, dairy, butter, and honey.' },
  { id: 'pescatarian', name: 'Pescatarian', blurb: 'Fish and shellfish, plus eggs and dairy. No red meat or poultry.' },
  { id: 'carnivore', name: 'Carnivore', blurb: 'Animal foods only. Plants, grains, beans, and honey are off.' },
  { id: 'custom', name: 'Custom', blurb: 'Start from a style, then turn food groups on or off.' },
]

const RED_MEAT = new Set([
  'bacon-cooked',
  'ground-beef-80',
  'ground-beef-90',
  'ribeye',
  'sirloin',
  'pork-chop',
  'pork-belly',
  'sausage-pork',
  'chorizo',
  'ham',
  'lamb-chop',
  'liver-beef',
  'pepperoni',
  'salami',
  'prosciutto',
  'spam',
  'bologna',
  'jerky',
  'hot-dog',
  'roast-beef',
  'pastrami',
  'kielbasa',
  'italian-sausage',
  'bison',
  'pork-tenderloin',
  'bacon-grease',
  'pork-rinds',
  'bouillon',
])

const POULTRY = new Set([
  'chicken-breast',
  'chicken-thigh',
  'chicken-wing',
  'chicken-drumstick',
  'turkey-breast',
  'ground-turkey',
  'canned-chicken',
  'duck',
  'bone-broth',
  'bouillon',
])

const FISH = new Set([
  'salmon',
  'salmon-smoked',
  'canned-salmon',
  'tuna-canned',
  'tuna-oil',
  'sardines',
  'mackerel',
  'herring',
  'anchovy',
  'cod',
])

const SHELLFISH = new Set(['shrimp', 'crab', 'scallop', 'lobster', 'oysters'])

const EGGS = new Set(['egg-whole', 'egg-white', 'egg-yolk', 'mayo'])

const DAIRY = new Set([
  'heavy-cream',
  'half-and-half',
  'sour-cream',
  'cream-cheese',
  'cheddar',
  'mozzarella',
  'parmesan',
  'swiss',
  'brie',
  'feta',
  'goat-cheese',
  'blue-cheese',
  'cottage-cheese',
  'ricotta',
  'greek-yogurt',
  'mascarpone',
  'string-cheese',
  'halloumi',
  'provolone',
  'whey',
])

const BUTTER = new Set(['butter', 'ghee'])

/** No offline row is honey yet. The group is still a switch for the coach. */
const HONEY = new Set<string>([])

const GRAINS = new Set(['oats', 'brown-rice', 'quinoa', 'bread-wheat'])

const LEGUMES = new Set([
  'tofu',
  'tempeh',
  'peanuts',
  'peanut-butter',
  'soy-sauce',
  'black-beans',
  'lentils',
  'chickpeas',
])

const PLANTS = new Set([
  'olive-oil',
  'avocado-oil',
  'coconut-oil',
  'sesame-oil',
  'mct-oil',
  'spinach',
  'lettuce',
  'iceberg',
  'kale',
  'arugula',
  'swiss-chard',
  'broccoli',
  'cauliflower',
  'cauli-rice',
  'zucchini',
  'cucumber',
  'celery',
  'asparagus',
  'brussels',
  'cabbage',
  'green-beans',
  'bell-pepper',
  'mushroom',
  'tomato',
  'cherry-tomato',
  'onion',
  'garlic',
  'avocado',
  'olive',
  'sauerkraut',
  'pickle',
  'eggplant',
  'radish',
  'bok-choy',
  'spaghetti-squash',
  'jalapeno',
  'raspberries',
  'blackberries',
  'strawberries',
  'blueberries',
  'lemon',
  'lime',
  'almonds',
  'macadamia',
  'walnuts',
  'pecans',
  'brazil-nuts',
  'hazelnuts',
  'pistachios',
  'almond-butter',
  'chia',
  'flax',
  'hemp',
  'pumpkin-seeds',
  'sunflower-seeds',
  'coconut-flakes',
  'almond-flour',
  'coconut-flour',
  'almond-milk',
  'dark-chocolate',
  'cocoa',
  'coconut-milk',
  'psyllium',
  'nutritional-yeast',
  'shirataki',
  'potato',
  'sweet-potato',
  'banana',
  'apple',
  'orange',
])

const NEUTRAL = new Set([
  'coffee',
  'tea',
  'salt',
  'pepper',
  'mustard',
  'hot-sauce',
  'vinegar',
  'erythritol',
  'sparkling-water',
  'diet-soda',
])

const CATALOG = new Set<string>([
  ...RED_MEAT,
  ...POULTRY,
  ...FISH,
  ...SHELLFISH,
  ...EGGS,
  ...DAIRY,
  ...BUTTER,
  ...HONEY,
  ...GRAINS,
  ...LEGUMES,
  ...PLANTS,
  ...NEUTRAL,
])

const OFF: Record<EatingStyleBase, FoodGroupId[]> = {
  omnivore: [],
  flexitarian: [],
  vegetarian: ['red_meat', 'poultry', 'fish', 'shellfish'],
  'lacto-vegetarian': ['red_meat', 'poultry', 'fish', 'shellfish', 'eggs'],
  'ovo-vegetarian': ['red_meat', 'poultry', 'fish', 'shellfish', 'dairy', 'butter'],
  vegan: ['red_meat', 'poultry', 'fish', 'shellfish', 'eggs', 'dairy', 'butter', 'honey'],
  pescatarian: ['red_meat', 'poultry'],
  carnivore: ['honey', 'plants', 'grains', 'legumes'],
}

export function isEatingStyleId(value: unknown): value is EatingStyleId {
  return typeof value === 'string' && EATING_STYLES.some((style) => style.id === value)
}

export function isEatingStyleBase(value: unknown): value is EatingStyleBase {
  return isEatingStyleId(value) && value !== 'custom'
}

export function eatingStyleName(id: EatingStyleId | undefined): string {
  return EATING_STYLES.find((style) => style.id === id)?.name ?? 'Omnivore'
}

export function groupsFor(id: EatingStyleBase): FoodGroupMap {
  const next = Object.fromEntries(FOOD_GROUP_IDS.map((group) => [group, true])) as FoodGroupMap
  for (const group of OFF[id]) next[group] = false
  return next
}

export function blankGroups(): FoodGroupMap {
  return groupsFor('omnivore')
}

export type EatingChoice = {
  eatingStyle: EatingStyleId
  eatingStyleBase: EatingStyleBase
  foodGroups: FoodGroupMap
}

export function defaultEatingChoice(): EatingChoice {
  return { eatingStyle: 'omnivore', eatingStyleBase: 'omnivore', foodGroups: groupsFor('omnivore') }
}

export function activeGroups(choice: EatingChoice): FoodGroupMap {
  if (choice.eatingStyle !== 'custom') return groupsFor(choice.eatingStyle)
  const base = isEatingStyleBase(choice.eatingStyleBase) ? choice.eatingStyleBase : 'omnivore'
  const next = groupsFor(base)
  const stored = choice.foodGroups
  if (!stored || typeof stored !== 'object') return next
  for (const id of FOOD_GROUP_IDS) {
    if (typeof stored[id] === 'boolean') next[id] = stored[id]
  }
  return next
}

export function foodInCatalog(foodId: string): boolean {
  return CATALOG.has(foodId)
}

/** Groups a food belongs to. Empty means a seasoning or drink that every style may use. Unknown ids count as plants. */
export function foodGroupsOf(foodId: string): FoodGroupId[] {
  const groups: FoodGroupId[] = []
  if (RED_MEAT.has(foodId)) groups.push('red_meat')
  if (POULTRY.has(foodId)) groups.push('poultry')
  if (FISH.has(foodId)) groups.push('fish')
  if (SHELLFISH.has(foodId)) groups.push('shellfish')
  if (EGGS.has(foodId)) groups.push('eggs')
  if (DAIRY.has(foodId)) groups.push('dairy')
  if (BUTTER.has(foodId)) groups.push('butter')
  if (HONEY.has(foodId)) groups.push('honey')
  if (GRAINS.has(foodId)) groups.push('grains')
  if (LEGUMES.has(foodId)) groups.push('legumes')
  if (PLANTS.has(foodId)) groups.push('plants')
  if (groups.length || NEUTRAL.has(foodId)) return groups
  return ['plants']
}

export function foodAllowed(foodId: string, groups: FoodGroupMap): boolean {
  return foodGroupsOf(foodId).every((group) => groups[group])
}

export function eatingStyleSummary(choice: EatingChoice): string {
  const groups = activeGroups(choice)
  const on = FOOD_GROUPS.filter((group) => groups[group.id]).map((group) => group.label)
  const off = FOOD_GROUPS.filter((group) => !groups[group.id]).map((group) => group.label)
  const lead =
    choice.eatingStyle === 'custom'
      ? `Custom, started from ${eatingStyleName(choice.eatingStyleBase)}.`
      : `${eatingStyleName(choice.eatingStyle)}.`
  if (!off.length) {
    const flex = choice.eatingStyle === 'flexitarian' ? ' Meal ideas lean toward plants.' : ''
    return `${lead} Every food group is allowed.${flex}`
  }
  return `${lead} Allowed: ${on.join(', ') || 'none'}. Excluded: ${off.join(', ')}.`
}

export function eatingStyleHint(choice: EatingChoice): string {
  const groups = activeGroups(choice)
  if (choice.eatingStyle === 'flexitarian') return 'Nothing is off. Meal ideas lean toward plants.'
  const off = FOOD_GROUPS.filter((group) => !groups[group.id]).map((group) => group.label)
  if (!off.length) return 'No food group is off.'
  if (off.length <= 4) return `Off: ${off.join(', ')}.`
  const on = FOOD_GROUPS.filter((group) => groups[group.id]).map((group) => group.label)
  if (on.length && on.length < off.length) return `On: ${on.join(', ')}.`
  return `Off: ${off.slice(0, 3).join(', ')}, and ${off.length - 3} more.`
}

export type EatingStyleContext = {
  eating_style: EatingStyleId
  eating_style_name: string
  eating_style_base: EatingStyleBase
  eating_style_summary: string
  food_groups: FoodGroupMap
  allowed_food_groups: FoodGroupId[]
  excluded_food_groups: FoodGroupId[]
}

/** Fields added to coach payloads. Existing keys stay as they are. */
export function eatingStyleContext(choice: EatingChoice): EatingStyleContext {
  const groups = activeGroups(choice)
  const base = choice.eatingStyle === 'custom' ? (isEatingStyleBase(choice.eatingStyleBase) ? choice.eatingStyleBase : 'omnivore') : choice.eatingStyle
  return {
    eating_style: choice.eatingStyle,
    eating_style_name: eatingStyleName(choice.eatingStyle),
    eating_style_base: base,
    eating_style_summary: eatingStyleSummary({ ...choice, eatingStyleBase: base, foodGroups: groups }),
    food_groups: groups,
    allowed_food_groups: FOOD_GROUP_IDS.filter((id) => groups[id]),
    excluded_food_groups: FOOD_GROUP_IDS.filter((id) => !groups[id]),
  }
}

export function choiceFromProfile(profile: Partial<EatingChoice> | null | undefined): EatingChoice {
  const eatingStyle = isEatingStyleId(profile?.eatingStyle) ? profile.eatingStyle : 'omnivore'
  const eatingStyleBase = isEatingStyleBase(profile?.eatingStyleBase)
    ? profile.eatingStyleBase
    : eatingStyle === 'custom'
      ? 'omnivore'
      : eatingStyle
  return {
    eatingStyle,
    eatingStyleBase,
    foodGroups: activeGroups({
      eatingStyle,
      eatingStyleBase,
      foodGroups: profile?.foodGroups ?? groupsFor(eatingStyle === 'custom' ? eatingStyleBase : eatingStyle),
    }),
  }
}
