import type {
  ExerciseLevel,
  GoalPace,
  NutritionPlan,
  UserProfile,
  WorkActivity,
} from '../types/nutrition';

const WORK_BASE_MULTIPLIER: Record<WorkActivity, number> = {
  sedentary: 1.2,
  light_standing: 1.32,
  active_physical: 1.45,
  heavy_labor: 1.6,
};

const EXERCISE_BONUS: Record<ExerciseLevel, number> = {
  none: 0,
  light: 0.1,
  moderate: 0.2,
  vigorous: 0.32,
  athlete: 0.45,
};

const LOSS_DEFICIT_BY_PACE: Record<GoalPace, number> = {
  gentle: 275,
  steady: 550,
  ambitious: 770,
};

const GAIN_SURPLUS_BY_PACE: Record<GoalPace, number> = {
  gentle: 200,
  steady: 300,
  ambitious: 450,
};

const KCAL_PER_KG_FAT = 7700;

export function calculateBmr(
  profile: Pick<UserProfile, 'age' | 'gender' | 'heightCm' | 'currentWeightKg'>
): number {
  const base =
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age;

  if (profile.gender === 'male') {
    return Math.round(base + 5);
  }
  if (profile.gender === 'female') {
    return Math.round(base - 161);
  }
  return Math.round(base - 78);
}

export function calculateActivityMultiplier(
  workActivity: WorkActivity,
  exerciseLevel: ExerciseLevel
): number {
  const combined =
    WORK_BASE_MULTIPLIER[workActivity] + EXERCISE_BONUS[exerciseLevel];
  return Math.min(2.05, Number(combined.toFixed(2)));
}

export function calculateNutritionPlan(profile: UserProfile): NutritionPlan {
  const bmr = calculateBmr(profile);
  const multiplier = calculateActivityMultiplier(
    profile.workActivity,
    profile.exerciseLevel
  );
  const tdee = Math.round(bmr * multiplier);

  const weightDiff = Number(
    (profile.currentWeightKg - profile.targetWeightKg).toFixed(2)
  );
  const goalDirection: NutritionPlan['goalDirection'] =
    weightDiff > 0 ? 'lose' : weightDiff < 0 ? 'gain' : 'maintain';

  let calories = tdee;
  let safetyFloorApplied = false;

  if (goalDirection === 'lose') {
    const minSafeCalories = profile.gender === 'male' ? 1500 : 1200;
    const rawTarget = tdee - LOSS_DEFICIT_BY_PACE[profile.goalPace];
    if (rawTarget < minSafeCalories) {
      calories = minSafeCalories;
      safetyFloorApplied = true;
    } else {
      calories = rawTarget;
    }
  } else if (goalDirection === 'gain') {
    calories = tdee + GAIN_SURPLUS_BY_PACE[profile.goalPace];
  }

  const dailyDeficit = tdee - calories;
  let estimatedWeeksToGoal: number | null = null;
  if (goalDirection !== 'maintain' && dailyDeficit !== 0) {
    const weeklyDeltaKcal = Math.abs(dailyDeficit) * 7;
    estimatedWeeksToGoal = Math.max(
      1,
      Math.round((Math.abs(weightDiff) * KCAL_PER_KG_FAT) / weeklyDeltaKcal)
    );
  }

  const isLowCarb = profile.dietPreference === 'low_carb';
  const proteinRatio = isLowCarb ? 0.35 : 0.3;
  const fatRatio = isLowCarb ? 0.45 : 0.25;

  const proteinG = Math.round((calories * proteinRatio) / 4);
  const fatG = Math.round((calories * fatRatio) / 9);
  const remainingKcal = calories - proteinG * 4 - fatG * 9;
  const carbsG = Math.max(0, Math.round(remainingKcal / 4));

  return {
    bmr,
    tdee,
    calories,
    dailyDeficit,
    proteinG,
    carbsG,
    fatG,
    estimatedWeeksToGoal,
    goalDirection,
    safetyFloorApplied,
  };
}

export function validateProfile(profile: UserProfile): string[] {
  const errors: string[] = [];

  if (!Number.isFinite(profile.age) || profile.age < 13 || profile.age > 100) {
    errors.push('Age must be between 13 and 100 years.');
  }
  if (
    !Number.isFinite(profile.heightCm) ||
    profile.heightCm < 100 ||
    profile.heightCm > 250
  ) {
    errors.push('Height must be between 100 cm and 250 cm.');
  }
  if (
    !Number.isFinite(profile.currentWeightKg) ||
    profile.currentWeightKg < 30 ||
    profile.currentWeightKg > 300
  ) {
    errors.push('Current weight must be between 30 kg and 300 kg.');
  }
  if (
    !Number.isFinite(profile.targetWeightKg) ||
    profile.targetWeightKg < 30 ||
    profile.targetWeightKg > 300
  ) {
    errors.push('Target weight must be between 30 kg and 300 kg.');
  }

  return errors;
}
