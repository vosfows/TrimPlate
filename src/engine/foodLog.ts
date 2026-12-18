import { shiftDateKey } from '../storage/appStorage';
import type {
  DailyProgress,
  DailyTotals,
  FoodCatalogItem,
  FoodCategory,
  FoodLogEntry,
  MealSlot,
  PlannedMeal,
} from '../types/nutrition';

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `log-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function assertValidQuantity(quantity: number): void {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Food serving quantity must be greater than zero.');
  }
}

export function createFoodLogEntryFromCatalog(
  food: FoodCatalogItem,
  dateKey: string,
  mealSlot: MealSlot,
  quantity = 1
): FoodLogEntry {
  assertValidQuantity(quantity);

  return {
    id: createEntryId(),
    dateKey,
    mealSlot,
    name: food.name,
    calories: Math.round(food.calories * quantity),
    proteinG: Math.round(food.proteinG * quantity),
    carbsG: Math.round(food.carbsG * quantity),
    fatG: Math.round(food.fatG * quantity),
    quantity,
    servingLabel: food.servingLabel,
    timestamp: new Date().toISOString(),
  };
}

export interface CustomFoodInput {
  name: string;
  calories: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  quantity?: number;
  servingLabel?: string;
  dateKey: string;
  mealSlot: MealSlot;
}

export function createCustomFoodLogEntry(input: CustomFoodInput): FoodLogEntry {
  const quantity = input.quantity ?? 1;
  assertValidQuantity(quantity);

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new Error('Food name is required.');
  }
  if (!Number.isFinite(input.calories) || input.calories < 0) {
    throw new Error('Calories must be zero or a positive number.');
  }

  return {
    id: createEntryId(),
    dateKey: input.dateKey,
    mealSlot: input.mealSlot,
    name: trimmedName,
    calories: Math.round(input.calories * quantity),
    proteinG: Math.round((input.proteinG ?? 0) * quantity),
    carbsG: Math.round((input.carbsG ?? 0) * quantity),
    fatG: Math.round((input.fatG ?? 0) * quantity),
    quantity,
    servingLabel: input.servingLabel?.trim() || '1 serving',
    timestamp: new Date().toISOString(),
  };
}

export function createLogEntryFromPlannedMeal(
  planned: PlannedMeal,
  dateKey: string
): FoodLogEntry {
  return {
    id: createEntryId(),
    dateKey,
    mealSlot: planned.template.slot,
    name: planned.template.name,
    calories: planned.calories,
    proteinG: planned.proteinG,
    carbsG: planned.carbsG,
    fatG: planned.fatG,
    quantity: planned.servings,
    servingLabel: planned.template.servingDesc,
    timestamp: new Date().toISOString(),
    sourceMealId: planned.template.id,
  };
}

export function computeDailyTotals(
  entries: FoodLogEntry[],
  dateKey: string
): DailyTotals {
  const bySlot: DailyTotals['bySlot'] = {
    breakfast: { calories: 0, items: [] },
    lunch: { calories: 0, items: [] },
    dinner: { calories: 0, items: [] },
    snack: { calories: 0, items: [] },
  };

  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  let itemCount = 0;

  for (const entry of entries) {
    if (entry.dateKey !== dateKey) {
      continue;
    }
    calories += entry.calories;
    proteinG += entry.proteinG;
    carbsG += entry.carbsG;
    fatG += entry.fatG;
    itemCount += 1;

    bySlot[entry.mealSlot].calories += entry.calories;
    bySlot[entry.mealSlot].items.push(entry);
  }

  return {
    dateKey,
    calories,
    proteinG,
    carbsG,
    fatG,
    itemCount,
    bySlot,
  };
}

export function computeDailyProgress(
  totals: DailyTotals,
  targetCalories: number
): DailyProgress {
  const safeTarget = Math.max(1, targetCalories);
  const consumedCalories = totals.calories;
  const remainingCalories = Math.max(0, safeTarget - consumedCalories);
  const overByCalories = Math.max(0, consumedCalories - safeTarget);
  const percentConsumed = Math.round((consumedCalories / safeTarget) * 100);

  let status: DailyProgress['status'] = 'under';
  if (consumedCalories > safeTarget * 1.05) {
    status = 'over';
  } else if (consumedCalories >= safeTarget * 0.9) {
    status = 'on_track';
  }

  return {
    consumedCalories,
    targetCalories: safeTarget,
    remainingCalories,
    overByCalories,
    percentConsumed,
    status,
  };
}

export function searchFoods(
  query: string,
  catalog: FoodCatalogItem[],
  category: FoodCategory | 'All' = 'All'
): FoodCatalogItem[] {
  const normalized = query.trim().toLowerCase();

  return catalog.filter((item) => {
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    if (item.name.toLowerCase().includes(normalized)) {
      return true;
    }
    if (item.category.toLowerCase().includes(normalized)) {
      return true;
    }
    if (
      item.aliases?.some((alias) => alias.toLowerCase().includes(normalized))
    ) {
      return true;
    }
    return false;
  });
}

export interface DayCalorieSummary {
  dateKey: string;
  calories: number;
  targetCalories: number;
}

export function getRecentDaysSummary(
  entries: FoodLogEntry[],
  targetCalories: number,
  endDateKey: string,
  days = 7
): DayCalorieSummary[] {
  const results: DayCalorieSummary[] = [];
  for (let offset = -(days - 1); offset <= 0; offset++) {
    const dateKey = shiftDateKey(endDateKey, offset);
    const totals = computeDailyTotals(entries, dateKey);
    results.push({
      dateKey,
      calories: totals.calories,
      targetCalories,
    });
  }
  return results;
}
