import type {
  Allergy,
  DietPreference,
  ExerciseLevel,
  Gender,
  GoalPace,
  MealSlot,
  WorkActivity,
} from '../types/nutrition';

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Prefer not to say / Other' },
];

export const WORK_ACTIVITY_OPTIONS: {
  value: WorkActivity;
  label: string;
  desc: string;
}[] = [
  {
    value: 'sedentary',
    label: 'Desk / Office',
    desc: 'Mostly sitting (computer, studying, driving)',
  },
  {
    value: 'light_standing',
    label: 'Light Standing',
    desc: 'Teaching, retail, light walking at work',
  },
  {
    value: 'active_physical',
    label: 'Active On-Foot',
    desc: 'Nursing, hospitality, warehouse, delivery',
  },
  {
    value: 'heavy_labor',
    label: 'Heavy Labor',
    desc: 'Construction, farming, physically demanding work',
  },
];

export const EXERCISE_OPTIONS: {
  value: ExerciseLevel;
  label: string;
  desc: string;
}[] = [
  { value: 'none', label: 'No regular workouts', desc: '0 days/wk' },
  { value: 'light', label: '1–2 days/wk', desc: 'Light walks, yoga, casual gym' },
  { value: 'moderate', label: '3–4 days/wk', desc: 'Steady cardio or strength training' },
  { value: 'vigorous', label: '5–6 days/wk', desc: 'Intense workouts most days' },
  { value: 'athlete', label: '7+ sessions/wk', desc: 'Daily intense athletic training' },
];

export const ALLERGY_OPTIONS: { value: Allergy; label: string }[] = [
  { value: 'dairy', label: 'Dairy' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'peanuts', label: 'Peanuts' },
  { value: 'tree_nuts', label: 'Tree Nuts' },
  { value: 'gluten', label: 'Gluten / Wheat' },
  { value: 'soy', label: 'Soy' },
  { value: 'shellfish', label: 'Shellfish' },
  { value: 'fish', label: 'Fish' },
  { value: 'sesame', label: 'Sesame' },
];

export const DIET_OPTIONS: {
  value: DietPreference;
  label: string;
  desc: string;
}[] = [
  { value: 'none', label: 'Balanced (No restriction)', desc: 'All whole foods' },
  { value: 'halal', label: 'Halal-friendly', desc: 'No pork or alcohol' },
  { value: 'vegetarian', label: 'Vegetarian', desc: 'No meat or fish' },
  { value: 'vegan', label: 'Vegan', desc: '100% plant-based' },
  { value: 'pescatarian', label: 'Pescatarian', desc: 'Fish + plant foods' },
  { value: 'low_carb', label: 'Low-Carb', desc: 'Higher protein & healthy fats' },
];

export const GOAL_PACE_OPTIONS: {
  value: GoalPace;
  label: string;
  desc: string;
}[] = [
  { value: 'gentle', label: 'Gentle', desc: '~0.25 kg / week (easiest to sustain)' },
  { value: 'steady', label: 'Steady (Recommended)', desc: '~0.5 kg / week' },
  { value: 'ambitious', label: 'Ambitious', desc: '~0.7 kg / week (strict budget)' },
];

export const MEAL_SLOT_META: Record<
  MealSlot,
  { label: string; timeHint: string; emoji: string }
> = {
  breakfast: { label: 'Breakfast', timeHint: 'Morning', emoji: '🌅' },
  lunch: { label: 'Lunch', timeHint: 'Midday', emoji: '☀️' },
  dinner: { label: 'Dinner', timeHint: 'Evening', emoji: '🌙' },
  snack: { label: 'Snack', timeHint: 'Anytime', emoji: '🍏' },
};

export function formatAllergyLabel(allergy: Allergy): string {
  return ALLERGY_OPTIONS.find((item) => item.value === allergy)?.label ?? allergy;
}
