import { describe, expect, it } from 'vitest';
import {
  computeDailyProgress,
  computeDailyTotals,
  createCustomFoodLogEntry,
  createFoodLogEntryFromCatalog,
  createLogEntryFromPlannedMeal,
  getRecentDaysSummary,
  searchFoods,
} from '../foodLog';
import type { FoodCatalogItem, PlannedMeal } from '../../types/nutrition';

const sampleRice: FoodCatalogItem = {
  id: 'food-white-rice',
  name: 'Steamed White Rice',
  category: 'Carbs & Grains',
  calories: 205,
  proteinG: 4,
  carbsG: 45,
  fatG: 0,
  servingLabel: '1 cup cooked (158g)',
  aliases: ['rice', 'jasmine rice'],
};

const sampleChicken: FoodCatalogItem = {
  id: 'food-grilled-chicken',
  name: 'Grilled Chicken Breast',
  category: 'Protein',
  calories: 165,
  proteinG: 31,
  carbsG: 0,
  fatG: 4,
  servingLabel: '100g cooked',
  aliases: ['chicken', 'poultry'],
};

describe('food log entry creation', () => {
  it('scales nutrition accurately from catalog food quantity', () => {
    const entry = createFoodLogEntryFromCatalog(
      sampleRice,
      '2026-12-17',
      'lunch',
      1.5
    );

    expect(entry.dateKey).toBe('2026-12-17');
    expect(entry.mealSlot).toBe('lunch');
    expect(entry.calories).toBe(308);
    expect(entry.proteinG).toBe(6);
    expect(entry.carbsG).toBe(68);
    expect(entry.fatG).toBe(0);
    expect(entry.quantity).toBe(1.5);
  });

  it('rejects non-positive quantities', () => {
    expect(() =>
      createFoodLogEntryFromCatalog(sampleRice, '2026-12-17', 'lunch', 0)
    ).toThrow();
    expect(() =>
      createFoodLogEntryFromCatalog(sampleRice, '2026-12-17', 'lunch', -1)
    ).toThrow();
  });

  it('creates custom food log entries with optional macros defaulted to zero', () => {
    const entry = createCustomFoodLogEntry({
      name: 'Homemade Mango Smoothie',
      calories: 240,
      quantity: 1,
      servingLabel: '1 tall glass',
      dateKey: '2026-12-17',
      mealSlot: 'snack',
    });

    expect(entry.name).toBe('Homemade Mango Smoothie');
    expect(entry.calories).toBe(240);
    expect(entry.proteinG).toBe(0);
    expect(entry.carbsG).toBe(0);
    expect(entry.fatG).toBe(0);
  });

  it('creates a log entry directly from a planned meal', () => {
    const planned: PlannedMeal = {
      template: {
        id: 'bf-oats-berry',
        name: 'Berry Chia Oatmeal',
        slot: 'breakfast',
        calories: 360,
        proteinG: 13,
        carbsG: 56,
        fatG: 9,
        servingDesc: '1 bowl',
        prepMinutes: 8,
        ingredients: ['oats'],
        allergens: [],
        dietTags: ['vegan'],
        instructions: 'Cook oats.',
      },
      servings: 1.25,
      calories: 450,
      proteinG: 16,
      carbsG: 70,
      fatG: 11,
    };

    const entry = createLogEntryFromPlannedMeal(planned, '2026-12-17');

    expect(entry.name).toBe('Berry Chia Oatmeal');
    expect(entry.mealSlot).toBe('breakfast');
    expect(entry.calories).toBe(450);
    expect(entry.sourceMealId).toBe('bf-oats-berry');
  });
});

describe('computeDailyTotals', () => {
  it('sums calories and macros only for the requested date and groups by meal slot', () => {
    const breakfast = createCustomFoodLogEntry({
      name: 'Eggs on Toast',
      calories: 320,
      proteinG: 20,
      carbsG: 28,
      fatG: 14,
      dateKey: '2026-12-17',
      mealSlot: 'breakfast',
    });
    const lunch1 = createFoodLogEntryFromCatalog(
      sampleRice,
      '2026-12-17',
      'lunch',
      1
    );
    const lunch2 = createFoodLogEntryFromCatalog(
      sampleChicken,
      '2026-12-17',
      'lunch',
      2
    );
    const yesterday = createCustomFoodLogEntry({
      name: 'Pizza Slice',
      calories: 600,
      dateKey: '2026-12-16',
      mealSlot: 'dinner',
    });

    const totals = computeDailyTotals(
      [breakfast, lunch1, lunch2, yesterday],
      '2026-12-17'
    );

    expect(totals.calories).toBe(320 + 205 + 330);
    expect(totals.proteinG).toBe(20 + 4 + 62);
    expect(totals.carbsG).toBe(28 + 45 + 0);
    expect(totals.fatG).toBe(14 + 0 + 8);
    expect(totals.itemCount).toBe(3);
    expect(totals.bySlot.breakfast.calories).toBe(320);
    expect(totals.bySlot.lunch.calories).toBe(535);
    expect(totals.bySlot.dinner.calories).toBe(0);
  });
});

describe('computeDailyProgress', () => {
  it('classifies under, on_track, and over budget states accurately', () => {
    const under = computeDailyProgress(
      computeDailyTotals(
        [
          createCustomFoodLogEntry({
            name: 'Lunch',
            calories: 1200,
            dateKey: '2026-12-17',
            mealSlot: 'lunch',
          }),
        ],
        '2026-12-17'
      ),
      1800
    );
    expect(under.remainingCalories).toBe(600);
    expect(under.overByCalories).toBe(0);
    expect(under.percentConsumed).toBe(67);
    expect(under.status).toBe('under');

    const onTrack = computeDailyProgress(
      computeDailyTotals(
        [
          createCustomFoodLogEntry({
            name: 'Full Day',
            calories: 1760,
            dateKey: '2026-12-17',
            mealSlot: 'dinner',
          }),
        ],
        '2026-12-17'
      ),
      1800
    );
    expect(onTrack.remainingCalories).toBe(40);
    expect(onTrack.status).toBe('on_track');

    const over = computeDailyProgress(
      computeDailyTotals(
        [
          createCustomFoodLogEntry({
            name: 'Feast',
            calories: 2100,
            dateKey: '2026-12-17',
            mealSlot: 'dinner',
          }),
        ],
        '2026-12-17'
      ),
      1800
    );
    expect(over.remainingCalories).toBe(0);
    expect(over.overByCalories).toBe(300);
    expect(over.percentConsumed).toBe(117);
    expect(over.status).toBe('over');
  });
});

describe('searchFoods and recent days summary', () => {
  it('matches names, aliases, and category filters', () => {
    const catalog = [sampleRice, sampleChicken];

    expect(searchFoods('jasmine', catalog)).toEqual([sampleRice]);
    expect(searchFoods('CHICKEN', catalog)).toEqual([sampleChicken]);
    expect(searchFoods('', catalog, 'Protein')).toEqual([sampleChicken]);
  });

  it('builds a chronological multi-day summary ending on the requested date', () => {
    const entries = [
      createCustomFoodLogEntry({
        name: 'Day 1',
        calories: 1650,
        dateKey: '2026-12-15',
        mealSlot: 'lunch',
      }),
      createCustomFoodLogEntry({
        name: 'Day 3',
        calories: 1900,
        dateKey: '2026-12-17',
        mealSlot: 'dinner',
      }),
    ];

    const summary = getRecentDaysSummary(entries, 1800, '2026-12-17', 3);

    expect(summary).toEqual([
      { dateKey: '2026-12-15', calories: 1650, targetCalories: 1800 },
      { dateKey: '2026-12-16', calories: 0, targetCalories: 1800 },
      { dateKey: '2026-12-17', calories: 1900, targetCalories: 1800 },
    ]);
  });
});
