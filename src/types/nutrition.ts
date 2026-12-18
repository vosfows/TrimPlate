export type Gender = 'male' | 'female' | 'other';

export type WorkActivity =
  | 'sedentary'
  | 'light_standing'
  | 'active_physical'
  | 'heavy_labor';

export type ExerciseLevel =
  | 'none'
  | 'light'
  | 'moderate'
  | 'vigorous'
  | 'athlete';

export type Allergy =
  | 'dairy'
  | 'eggs'
  | 'peanuts'
  | 'tree_nuts'
  | 'gluten'
  | 'soy'
  | 'shellfish'
  | 'fish'
  | 'sesame';

export type DietPreference =
  | 'none'
  | 'vegetarian'
  | 'vegan'
  | 'pescatarian'
  | 'halal'
  | 'low_carb';

export type GoalPace = 'gentle' | 'steady' | 'ambitious';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  workActivity: WorkActivity;
  exerciseLevel: ExerciseLevel;
  allergies: Allergy[];
  customAllergies: string[];
  dietPreference: DietPreference;
  goalPace: GoalPace;
  mealsPerDay: 3 | 4;
}

export interface NutritionPlan {
  bmr: number;
  tdee: number;
  calories: number;
  dailyDeficit: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estimatedWeeksToGoal: number | null;
  goalDirection: 'lose' | 'maintain' | 'gain';
  safetyFloorApplied: boolean;
}

export interface MealTemplate {
  id: string;
  name: string;
  slot: MealSlot;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  servingDesc: string;
  prepMinutes: number;
  ingredients: string[];
  allergens: Allergy[];
  dietTags: DietPreference[];
  instructions: string;
}

export interface PlannedMeal {
  template: MealTemplate;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface DailyMealPlan {
  dateKey: string;
  seedOffset: number;
  targetCalories: number;
  slots: MealSlot[];
  meals: Partial<Record<MealSlot, PlannedMeal>>;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  fallbackNotice?: string;
}

export type FoodCategory =
  | 'Meals'
  | 'Protein'
  | 'Carbs & Grains'
  | 'Fruits & Veg'
  | 'Snacks'
  | 'Drinks'
  | 'Custom';

export interface FoodCatalogItem {
  id: string;
  name: string;
  category: FoodCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  servingLabel: string;
  aliases?: string[];
  isCustom?: boolean;
}

export interface FoodLogEntry {
  id: string;
  dateKey: string;
  mealSlot: MealSlot;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  quantity: number;
  servingLabel: string;
  timestamp: string;
  sourceMealId?: string;
}

export interface WeightLogEntry {
  dateKey: string;
  weightKg: number;
}

export interface DailyTotals {
  dateKey: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  itemCount: number;
  bySlot: Record<MealSlot, { calories: number; items: FoodLogEntry[] }>;
}

export interface DailyProgress {
  consumedCalories: number;
  targetCalories: number;
  remainingCalories: number;
  overByCalories: number;
  percentConsumed: number;
  status: 'under' | 'on_track' | 'over';
}

export interface AppState {
  version: number;
  profile: UserProfile | null;
  foodLogs: FoodLogEntry[];
  dailyPlans: Record<string, DailyMealPlan>;
  customFoods: FoodCatalogItem[];
  weightHistory: WeightLogEntry[];
  waterGlassesByDate: Record<string, number>;
}
