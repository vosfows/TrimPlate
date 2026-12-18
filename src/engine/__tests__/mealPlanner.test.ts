import { describe, expect, it } from 'vitest';
import { MEAL_CATALOG } from '../../data/meals';
import { calculateNutritionPlan } from '../calorieCalculator';
import {
  filterSafeMeals,
  generateDailyMealPlan,
  swapMealInPlan,
} from '../mealPlanner';
import type { UserProfile } from '../../types/nutrition';

const baseProfile: UserProfile = {
  name: 'Maya',
  age: 29,
  gender: 'female',
  heightCm: 165,
  currentWeightKg: 72,
  targetWeightKg: 62,
  workActivity: 'sedentary',
  exerciseLevel: 'moderate',
  allergies: [],
  customAllergies: [],
  dietPreference: 'none',
  goalPace: 'steady',
  mealsPerDay: 4,
};

describe('filterSafeMeals', () => {
  it('excludes meals containing any selected standard allergy', () => {
    const profile: UserProfile = {
      ...baseProfile,
      allergies: ['dairy', 'peanuts', 'shellfish'],
    };

    const safe = filterSafeMeals(MEAL_CATALOG, profile);
    expect(safe.length).toBeGreaterThan(0);
    for (const meal of safe) {
      expect(meal.allergens).not.toContain('dairy');
      expect(meal.allergens).not.toContain('peanuts');
      expect(meal.allergens).not.toContain('shellfish');
    }
  });

  it('excludes meals matching custom free-text allergies in name or ingredients', () => {
    const profile: UserProfile = {
      ...baseProfile,
      customAllergies: ['avocado', '  Salmon '],
    };

    const safe = filterSafeMeals(MEAL_CATALOG, profile);
    for (const meal of safe) {
      const haystack = `${meal.name} ${meal.ingredients.join(' ')}`.toLowerCase();
      expect(haystack).not.toContain('avocado');
      expect(haystack).not.toContain('salmon');
    }
  });

  it('enforces diet preferences such as vegan and halal', () => {
    const veganMeals = filterSafeMeals(MEAL_CATALOG, {
      ...baseProfile,
      dietPreference: 'vegan',
    });
    expect(veganMeals.length).toBeGreaterThanOrEqual(8);
    for (const meal of veganMeals) {
      expect(meal.dietTags).toContain('vegan');
    }

    const halalMeals = filterSafeMeals(MEAL_CATALOG, {
      ...baseProfile,
      dietPreference: 'halal',
    });
    expect(halalMeals.length).toBeGreaterThanOrEqual(8);
    for (const meal of halalMeals) {
      expect(meal.dietTags).toContain('halal');
    }
  });
});

describe('generateDailyMealPlan', () => {
  it('generates 4 safe meals matching the calorie target within 15%', () => {
    const nutrition = calculateNutritionPlan(baseProfile);
    const plan = generateDailyMealPlan(baseProfile, nutrition, '2026-12-17');

    expect(plan.slots).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
    expect(plan.meals.breakfast).toBeDefined();
    expect(plan.meals.lunch).toBeDefined();
    expect(plan.meals.dinner).toBeDefined();
    expect(plan.meals.snack).toBeDefined();

    const summedCalories = plan.slots.reduce(
      (sum, slot) => sum + (plan.meals[slot]?.calories ?? 0),
      0
    );
    expect(plan.totalCalories).toBe(summedCalories);
    expect(Math.abs(plan.totalCalories - nutrition.calories)).toBeLessThanOrEqual(
      nutrition.calories * 0.15
    );
  });

  it('omits snack when mealsPerDay is 3', () => {
    const threeMealProfile: UserProfile = { ...baseProfile, mealsPerDay: 3 };
    const nutrition = calculateNutritionPlan(threeMealProfile);
    const plan = generateDailyMealPlan(threeMealProfile, nutrition, '2026-12-17');

    expect(plan.slots).toEqual(['breakfast', 'lunch', 'dinner']);
    expect(plan.meals.snack).toBeUndefined();
  });

  it('keeps strict allergy combinations completely allergen-free across all slots', () => {
    const strictProfile: UserProfile = {
      ...baseProfile,
      allergies: ['dairy', 'gluten', 'peanuts', 'tree_nuts', 'eggs'],
    };
    const nutrition = calculateNutritionPlan(strictProfile);
    const plan = generateDailyMealPlan(strictProfile, nutrition, '2026-12-17');

    for (const slot of plan.slots) {
      const meal = plan.meals[slot];
      expect(meal).toBeDefined();
      for (const allergy of strictProfile.allergies) {
        expect(meal!.template.allergens).not.toContain(allergy);
      }
    }
  });

  it('is deterministic for the same date and varies when seedOffset changes', () => {
    const nutrition = calculateNutritionPlan(baseProfile);
    const first = generateDailyMealPlan(baseProfile, nutrition, '2026-12-17', 0);
    const repeat = generateDailyMealPlan(baseProfile, nutrition, '2026-12-17', 0);
    const shuffled = generateDailyMealPlan(baseProfile, nutrition, '2026-12-17', 1);

    expect(first.meals.lunch?.template.id).toBe(repeat.meals.lunch?.template.id);
    const anyDifferent = first.slots.some(
      (slot) => first.meals[slot]?.template.id !== shuffled.meals[slot]?.template.id
    );
    expect(anyDifferent).toBe(true);
  });
});

describe('swapMealInPlan', () => {
  it('swaps only the requested slot with a different safe meal and recomputes totals', () => {
    const profile: UserProfile = {
      ...baseProfile,
      allergies: ['dairy', 'peanuts'],
    };
    const nutrition = calculateNutritionPlan(profile);
    const initial = generateDailyMealPlan(profile, nutrition, '2026-12-17');
    const swapped = swapMealInPlan(initial, 'lunch', profile);

    expect(swapped.meals.lunch?.template.id).not.toBe(
      initial.meals.lunch?.template.id
    );
    expect(swapped.meals.breakfast?.template.id).toBe(
      initial.meals.breakfast?.template.id
    );
    expect(swapped.meals.lunch?.template.allergens).not.toContain('dairy');
    expect(swapped.meals.lunch?.template.allergens).not.toContain('peanuts');

    const recomputedSum = swapped.slots.reduce(
      (sum, slot) => sum + (swapped.meals[slot]?.calories ?? 0),
      0
    );
    expect(swapped.totalCalories).toBe(recomputedSum);
  });
});
