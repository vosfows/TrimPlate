import { describe, expect, it } from 'vitest';
import {
  calculateActivityMultiplier,
  calculateBmr,
  calculateNutritionPlan,
  validateProfile,
} from '../calorieCalculator';
import type { UserProfile } from '../../types/nutrition';

const baseMaleProfile: UserProfile = {
  name: 'Alex',
  age: 30,
  gender: 'male',
  heightCm: 178,
  currentWeightKg: 85,
  targetWeightKg: 75,
  workActivity: 'sedentary',
  exerciseLevel: 'moderate',
  allergies: [],
  customAllergies: [],
  dietPreference: 'none',
  goalPace: 'steady',
  mealsPerDay: 4,
};

describe('calculateBmr', () => {
  it('computes Mifflin-St Jeor BMR for males', () => {
    expect(calculateBmr(baseMaleProfile)).toBe(1818);
  });

  it('computes Mifflin-St Jeor BMR for females', () => {
    expect(
      calculateBmr({
        ...baseMaleProfile,
        age: 28,
        gender: 'female',
        heightCm: 165,
        currentWeightKg: 68,
      })
    ).toBe(1410);
  });

  it('computes midpoint BMR for other gender', () => {
    expect(
      calculateBmr({
        ...baseMaleProfile,
        age: 30,
        gender: 'other',
        heightCm: 170,
        currentWeightKg: 70,
      })
    ).toBe(1535);
  });
});

describe('calculateActivityMultiplier', () => {
  it('combines work activity and exercise level', () => {
    expect(calculateActivityMultiplier('sedentary', 'none')).toBeCloseTo(1.2, 2);
    expect(calculateActivityMultiplier('sedentary', 'moderate')).toBeCloseTo(1.4, 2);
    expect(calculateActivityMultiplier('active_physical', 'vigorous')).toBeCloseTo(1.77, 2);
  });

  it('caps extreme combinations at 2.05', () => {
    expect(calculateActivityMultiplier('heavy_labor', 'athlete')).toBe(2.05);
  });
});

describe('calculateNutritionPlan', () => {
  it('computes TDEE, steady weight-loss deficit, and timeline to target weight', () => {
    const plan = calculateNutritionPlan(baseMaleProfile);

    expect(plan.bmr).toBe(1818);
    expect(plan.tdee).toBe(2545);
    expect(plan.calories).toBe(1995);
    expect(plan.dailyDeficit).toBe(550);
    expect(plan.goalDirection).toBe('lose');
    expect(plan.estimatedWeeksToGoal).toBe(20);
    expect(plan.safetyFloorApplied).toBe(false);
  });

  it('increases daily calories when work activity is higher', () => {
    const deskPlan = calculateNutritionPlan({
      ...baseMaleProfile,
      workActivity: 'sedentary',
    });
    const activeWorkPlan = calculateNutritionPlan({
      ...baseMaleProfile,
      workActivity: 'active_physical',
    });

    expect(activeWorkPlan.tdee).toBeGreaterThan(deskPlan.tdee);
    expect(activeWorkPlan.calories).toBeGreaterThan(deskPlan.calories);
  });

  it('enforces safe calorie floor of 1200 for females and 1500 for males', () => {
    const petiteFemalePlan = calculateNutritionPlan({
      ...baseMaleProfile,
      age: 45,
      gender: 'female',
      heightCm: 152,
      currentWeightKg: 54,
      targetWeightKg: 48,
      workActivity: 'sedentary',
      exerciseLevel: 'none',
      goalPace: 'ambitious',
    });

    expect(petiteFemalePlan.calories).toBe(1200);
    expect(petiteFemalePlan.safetyFloorApplied).toBe(true);
    expect(petiteFemalePlan.dailyDeficit).toBe(petiteFemalePlan.tdee - 1200);

    const smallMalePlan = calculateNutritionPlan({
      ...baseMaleProfile,
      age: 50,
      gender: 'male',
      heightCm: 162,
      currentWeightKg: 62,
      targetWeightKg: 58,
      workActivity: 'sedentary',
      exerciseLevel: 'none',
      goalPace: 'ambitious',
    });

    expect(smallMalePlan.calories).toBe(1500);
    expect(smallMalePlan.safetyFloorApplied).toBe(true);
  });

  it('sets maintenance calories when current weight equals target weight', () => {
    const plan = calculateNutritionPlan({
      ...baseMaleProfile,
      targetWeightKg: 85,
    });

    expect(plan.goalDirection).toBe('maintain');
    expect(plan.calories).toBe(plan.tdee);
    expect(plan.dailyDeficit).toBe(0);
    expect(plan.estimatedWeeksToGoal).toBeNull();
  });

  it('sets a calorie surplus when target weight is above current weight', () => {
    const plan = calculateNutritionPlan({
      ...baseMaleProfile,
      currentWeightKg: 68,
      targetWeightKg: 73,
      goalPace: 'steady',
    });

    expect(plan.goalDirection).toBe('gain');
    expect(plan.calories).toBe(plan.tdee + 300);
    expect(plan.dailyDeficit).toBe(-300);
    expect(plan.estimatedWeeksToGoal).toBeGreaterThan(0);
  });

  it('produces macro targets aligned with total calories and respects low_carb', () => {
    const standard = calculateNutritionPlan(baseMaleProfile);
    const lowCarb = calculateNutritionPlan({
      ...baseMaleProfile,
      dietPreference: 'low_carb',
    });

    const standardMacroKcal =
      standard.proteinG * 4 + standard.carbsG * 4 + standard.fatG * 9;
    expect(Math.abs(standardMacroKcal - standard.calories)).toBeLessThanOrEqual(20);
    expect(lowCarb.carbsG).toBeLessThan(standard.carbsG);
    expect((lowCarb.carbsG * 4) / lowCarb.calories).toBeLessThanOrEqual(0.25);
  });
});

describe('validateProfile', () => {
  it('accepts valid profiles', () => {
    expect(validateProfile(baseMaleProfile)).toEqual([]);
  });

  it('rejects out-of-range age, height, current weight, and target weight', () => {
    const errors = validateProfile({
      ...baseMaleProfile,
      age: 10,
      heightCm: 80,
      currentWeightKg: 20,
      targetWeightKg: 350,
    });

    expect(errors.length).toBeGreaterThanOrEqual(4);
  });
});
