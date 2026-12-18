import { MEAL_CATALOG } from '../data/meals';
import type {
  DailyMealPlan,
  MealSlot,
  MealTemplate,
  NutritionPlan,
  PlannedMeal,
  UserProfile,
} from '../types/nutrition';

const FOUR_MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const THREE_MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];

const FOUR_MEAL_WEIGHTS: Record<MealSlot, number> = {
  breakfast: 0.25,
  lunch: 0.35,
  dinner: 0.3,
  snack: 0.1,
};

const THREE_MEAL_WEIGHTS: Record<MealSlot, number> = {
  breakfast: 0.28,
  lunch: 0.38,
  dinner: 0.34,
  snack: 0,
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function roundToQuarter(value: number): number {
  return Math.round(value * 4) / 4;
}

function buildPlannedMeal(template: MealTemplate, slotTargetCalories: number): PlannedMeal {
  const rawScale = slotTargetCalories / Math.max(1, template.calories);
  const servings = Math.min(2, Math.max(0.5, roundToQuarter(rawScale)));

  return {
    template,
    servings,
    calories: Math.round(template.calories * servings),
    proteinG: Math.round(template.proteinG * servings),
    carbsG: Math.round(template.carbsG * servings),
    fatG: Math.round(template.fatG * servings),
  };
}

function summarizePlan(
  dateKey: string,
  seedOffset: number,
  targetCalories: number,
  slots: MealSlot[],
  meals: Partial<Record<MealSlot, PlannedMeal>>,
  fallbackNotice?: string
): DailyMealPlan {
  let totalCalories = 0;
  let totalProteinG = 0;
  let totalCarbsG = 0;
  let totalFatG = 0;

  for (const slot of slots) {
    const planned = meals[slot];
    if (planned) {
      totalCalories += planned.calories;
      totalProteinG += planned.proteinG;
      totalCarbsG += planned.carbsG;
      totalFatG += planned.fatG;
    }
  }

  return {
    dateKey,
    seedOffset,
    targetCalories,
    slots,
    meals,
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    ...(fallbackNotice ? { fallbackNotice } : {}),
  };
}

export function filterSafeMeals(
  meals: MealTemplate[],
  profile: Pick<UserProfile, 'allergies' | 'customAllergies' | 'dietPreference'>,
  options?: { ignoreDietPreference?: boolean }
): MealTemplate[] {
  const allergySet = new Set(profile.allergies);
  const customTerms = profile.customAllergies
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length > 0);

  return meals.filter((meal) => {
    for (const allergen of meal.allergens) {
      if (allergySet.has(allergen)) {
        return false;
      }
    }

    if (customTerms.length > 0) {
      const searchable = `${meal.name} ${meal.ingredients.join(' ')}`.toLowerCase();
      for (const term of customTerms) {
        if (searchable.includes(term)) {
          return false;
        }
      }
    }

    if (
      !options?.ignoreDietPreference &&
      profile.dietPreference !== 'none' &&
      !meal.dietTags.includes(profile.dietPreference)
    ) {
      return false;
    }

    return true;
  });
}

function getCandidatesForSlot(
  slot: MealSlot,
  profile: UserProfile
): { candidates: MealTemplate[]; relaxedDiet: boolean } {
  const strict = filterSafeMeals(MEAL_CATALOG, profile).filter(
    (m) => m.slot === slot
  );
  if (strict.length > 0) {
    return { candidates: strict, relaxedDiet: false };
  }

  // Never relax allergies — only relax diet preference if a custom allergy eliminated every diet-tagged item.
  const allergenSafeOnly = filterSafeMeals(MEAL_CATALOG, profile, {
    ignoreDietPreference: true,
  }).filter((m) => m.slot === slot);

  return { candidates: allergenSafeOnly, relaxedDiet: allergenSafeOnly.length > 0 };
}

export function generateDailyMealPlan(
  profile: UserProfile,
  nutritionPlan: NutritionPlan,
  dateKey: string,
  seedOffset = 0
): DailyMealPlan {
  const slots = profile.mealsPerDay === 3 ? THREE_MEAL_SLOTS : FOUR_MEAL_SLOTS;
  const weights =
    profile.mealsPerDay === 3 ? THREE_MEAL_WEIGHTS : FOUR_MEAL_WEIGHTS;

  const meals: Partial<Record<MealSlot, PlannedMeal>> = {};
  let relaxedAnyDiet = false;

  for (const slot of slots) {
    const { candidates, relaxedDiet } = getCandidatesForSlot(slot, profile);
    if (relaxedDiet) {
      relaxedAnyDiet = true;
    }
    if (candidates.length === 0) {
      continue;
    }

    const slotTarget = nutritionPlan.calories * weights[slot];
    const sortedByFit = [...candidates].sort(
      (a, b) =>
        Math.abs(a.calories - slotTarget) - Math.abs(b.calories - slotTarget)
    );

    const poolSize = Math.min(sortedByFit.length, 4);
    const seed = hashString(`${dateKey}:${slot}:${profile.dietPreference}`);
    const index = (seed + seedOffset) % poolSize;
    const chosen = sortedByFit[index];

    meals[slot] = buildPlannedMeal(chosen, slotTarget);
  }

  const fallbackNotice = relaxedAnyDiet
    ? 'Some meals relaxed your diet style to keep every meal 100% free of your allergies.'
    : undefined;

  return summarizePlan(
    dateKey,
    seedOffset,
    nutritionPlan.calories,
    slots,
    meals,
    fallbackNotice
  );
}

export function swapMealInPlan(
  plan: DailyMealPlan,
  slot: MealSlot,
  profile: UserProfile
): DailyMealPlan {
  const { candidates } = getCandidatesForSlot(slot, profile);
  if (candidates.length === 0) {
    return plan;
  }

  const currentId = plan.meals[slot]?.template.id;
  const currentIndex = candidates.findIndex((m) => m.id === currentId);
  const nextIndex =
    currentIndex >= 0 ? (currentIndex + 1) % candidates.length : 0;
  const nextTemplate = candidates[nextIndex];

  const weights =
    plan.slots.length === 3 ? THREE_MEAL_WEIGHTS : FOUR_MEAL_WEIGHTS;
  const slotTarget = plan.targetCalories * weights[slot];

  const updatedMeals: Partial<Record<MealSlot, PlannedMeal>> = {
    ...plan.meals,
    [slot]: buildPlannedMeal(nextTemplate, slotTarget),
  };

  return summarizePlan(
    plan.dateKey,
    plan.seedOffset,
    plan.targetCalories,
    plan.slots,
    updatedMeals,
    plan.fallbackNotice
  );
}
