import { describe, expect, it } from 'vitest'
import { FOODS } from './foods'
import { RECIPES, scoreRecipes } from './recipes'
import {
  activeGroups,
  choiceFromProfile,
  eatingStyleContext,
  foodAllowed,
  foodGroupsOf,
  foodInCatalog,
  groupsFor,
} from './eatingStyle'

describe('eating style', () => {
  it('catalogues every offline food', () => {
    expect(FOODS.length).toBeGreaterThan(0)
    for (const food of FOODS) {
      expect(foodInCatalog(food.id), food.id).toBe(true)
    }
  })

  it('tags the foods a custom pescatarian plate cares about', () => {
    expect(foodGroupsOf('sirloin')).toEqual(['red_meat'])
    expect(foodGroupsOf('chicken-thigh')).toEqual(['poultry'])
    expect(foodGroupsOf('salmon')).toEqual(['fish'])
    expect(foodGroupsOf('shrimp')).toEqual(['shellfish'])
    expect(foodGroupsOf('egg-whole')).toEqual(['eggs'])
    expect(foodGroupsOf('mayo')).toEqual(['eggs'])
    expect(foodGroupsOf('cheddar')).toEqual(['dairy'])
    expect(foodGroupsOf('heavy-cream')).toEqual(['dairy'])
    expect(foodGroupsOf('butter')).toEqual(['butter'])
    expect(foodGroupsOf('ghee')).toEqual(['butter'])
    expect(foodGroupsOf('oats')).toEqual(['grains'])
    expect(foodGroupsOf('tofu')).toEqual(['legumes'])
    expect(foodGroupsOf('peanuts')).toEqual(['legumes'])
    expect(foodGroupsOf('spinach')).toEqual(['plants'])
    expect(foodGroupsOf('salt')).toEqual([])
    expect(foodGroupsOf('bouillon').sort()).toEqual(['poultry', 'red_meat'])
  })

  it('keeps named styles canonical', () => {
    expect(groupsFor('omnivore').red_meat).toBe(true)
    expect(groupsFor('vegetarian').eggs).toBe(true)
    expect(groupsFor('vegetarian').fish).toBe(false)
    expect(groupsFor('lacto-vegetarian').eggs).toBe(false)
    expect(groupsFor('lacto-vegetarian').dairy).toBe(true)
    expect(groupsFor('ovo-vegetarian').eggs).toBe(true)
    expect(groupsFor('ovo-vegetarian').butter).toBe(false)
    expect(groupsFor('vegan').honey).toBe(false)
    expect(groupsFor('vegan').plants).toBe(true)
    expect(groupsFor('pescatarian').fish).toBe(true)
    expect(groupsFor('pescatarian').eggs).toBe(true)
    expect(groupsFor('pescatarian').butter).toBe(true)
    expect(groupsFor('pescatarian').poultry).toBe(false)
    expect(groupsFor('carnivore').plants).toBe(false)
    expect(groupsFor('carnivore').butter).toBe(true)
    expect(groupsFor('flexitarian').red_meat).toBe(true)
  })

  it('lets a custom style start from pescatarian and keep eggs and butter while dropping other dairy', () => {
    const groups = { ...groupsFor('pescatarian'), dairy: false, eggs: true, butter: true }
    const choice = choiceFromProfile({ eatingStyle: 'custom', eatingStyleBase: 'pescatarian', foodGroups: groups })
    expect(choice.foodGroups.fish).toBe(true)
    expect(choice.foodGroups.eggs).toBe(true)
    expect(choice.foodGroups.butter).toBe(true)
    expect(choice.foodGroups.dairy).toBe(false)
    expect(choice.foodGroups.red_meat).toBe(false)
    expect(foodAllowed('salmon', choice.foodGroups)).toBe(true)
    expect(foodAllowed('butter', choice.foodGroups)).toBe(true)
    expect(foodAllowed('egg-whole', choice.foodGroups)).toBe(true)
    expect(foodAllowed('cheddar', choice.foodGroups)).toBe(false)
    expect(foodAllowed('sirloin', choice.foodGroups)).toBe(false)

    const allowed = (id: string) => {
      const recipe = RECIPES.find((item) => item.id === id)
      expect(recipe, id).toBeTruthy()
      return recipe!.ingredients.every((item) => foodAllowed(item.foodId, choice.foodGroups))
    }
    expect(allowed('eggs-avocado')).toBe(true)
    expect(allowed('salmon-asparagus')).toBe(true)
    expect(allowed('shrimp-zucchini')).toBe(true)
    expect(allowed('cheese-omelet')).toBe(false)
    expect(allowed('salmon-cream')).toBe(false)
    expect(allowed('steak-eggs')).toBe(false)
    expect(allowed('chicken-broccoli')).toBe(false)
  })

  it('fills an older profile that has no eating style', () => {
    const choice = choiceFromProfile({})
    expect(choice.eatingStyle).toBe('omnivore')
    expect(activeGroups(choice).honey).toBe(true)
    expect(choiceFromProfile({ eatingStyle: 'nope' as 'omnivore' }).eatingStyle).toBe('omnivore')
  })

  it('adds coach fields without dropping the style id', () => {
    const context = eatingStyleContext({
      eatingStyle: 'custom',
      eatingStyleBase: 'pescatarian',
      foodGroups: { ...groupsFor('pescatarian'), dairy: true, butter: true, eggs: true },
    })
    expect(context.eating_style).toBe('custom')
    expect(context.eating_style_name).toBe('Custom')
    expect(context.eating_style_base).toBe('pescatarian')
    expect(context.allowed_food_groups).toContain('fish')
    expect(context.allowed_food_groups).toContain('eggs')
    expect(context.allowed_food_groups).toContain('butter')
    expect(context.excluded_food_groups).toEqual(['red_meat', 'poultry'])
    expect(context.food_groups.eggs).toBe(true)
    expect(context.eating_style_summary).toMatch(/Pescatarian/)
    expect(context.eating_style_summary).toMatch(/Excluded: Red meat, Poultry/)
  })

  it('hides recipes that use an excluded food and still prefers plants for flexitarian', () => {
    const remaining = { kcal: 900, netCarbG: 40, proteinG: 40, carbG: 80 }
    const vegan = scoreRecipes([], remaining, 'custom', { id: 'vegan', groups: groupsFor('vegan') })
    expect(vegan.some((idea) => idea.recipe.id === 'tofu-scramble')).toBe(true)
    expect(vegan.some((idea) => idea.recipe.id === 'bacon-eggs')).toBe(false)
    expect(vegan.some((idea) => idea.recipe.id === 'salmon-asparagus')).toBe(false)

    const pescatarian = scoreRecipes([], remaining, 'keto', { id: 'pescatarian', groups: groupsFor('pescatarian') })
    expect(pescatarian.some((idea) => idea.recipe.id === 'steak-eggs')).toBe(false)
    expect(pescatarian.some((idea) => idea.recipe.id === 'salmon-asparagus')).toBe(true)

    const flex = scoreRecipes([], remaining, 'custom', { id: 'flexitarian', groups: groupsFor('flexitarian') })
    const steak = flex.find((idea) => idea.recipe.id === 'steak-potato')
    const lentils = flex.find((idea) => idea.recipe.id === 'lentil-salad')
    expect(steak && lentils && lentils.score).toBeGreaterThan(steak.score)
  })
})
