import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Flame, PlusCircle, User } from 'lucide-react';
import { LogFoodScreen } from './components/LogFoodScreen';
import { MealPlanScreen } from './components/MealPlanScreen';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ProfileScreen } from './components/ProfileScreen';
import { TodayScreen } from './components/TodayScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { calculateNutritionPlan } from './engine/calorieCalculator';
import {
  computeDailyProgress,
  computeDailyTotals,
  createCustomFoodLogEntry,
  createFoodLogEntryFromCatalog,
  createLogEntryFromPlannedMeal,
  getRecentDaysSummary,
} from './engine/foodLog';
import { generateDailyMealPlan, swapMealInPlan } from './engine/mealPlanner';
import {
  formatDateKey,
  getLocalModeChosen,
  loadAppState,
  saveAppState,
  setLocalModeChosen,
  shiftDateKey,
} from './storage/appStorage';
import type {
  AppState,
  FoodCatalogItem,
  MealSlot,
  PlannedMeal,
  UserProfile,
} from './types/nutrition';

type TabKey = 'today' | 'plan' | 'log' | 'profile';

function inferMealSlotByTime(): MealSlot {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

export default function App() {
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [localMode, setLocalMode] = useState<boolean>(() => getLocalModeChosen());
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [logSlot, setLogSlot] = useState<MealSlot>(() => inferMealSlotByTime());
  const [toast, setToast] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const profile = state.profile;

  const nutritionPlan = useMemo(
    () => (profile ? calculateNutritionPlan(profile) : null),
    [profile]
  );

  const activeMealPlan = useMemo(() => {
    if (!profile || !nutritionPlan) return null;
    const stored = state.dailyPlans[selectedDateKey];
    if (stored && stored.targetCalories === nutritionPlan.calories) {
      return stored;
    }
    return generateDailyMealPlan(profile, nutritionPlan, selectedDateKey, 0);
  }, [profile, nutritionPlan, state.dailyPlans, selectedDateKey]);

  const dailyTotals = useMemo(
    () => computeDailyTotals(state.foodLogs, selectedDateKey),
    [state.foodLogs, selectedDateKey]
  );

  const dailyProgress = useMemo(
    () =>
      nutritionPlan
        ? computeDailyProgress(dailyTotals, nutritionPlan.calories)
        : null,
    [dailyTotals, nutritionPlan]
  );

  const recentDays = useMemo(
    () =>
      nutritionPlan
        ? getRecentDaysSummary(
            state.foodLogs,
            nutritionPlan.calories,
            todayKey,
            7
          )
        : [],
    [state.foodLogs, nutritionPlan, todayKey]
  );

  const handleCompleteOnboarding = (newProfile: UserProfile) => {
    const planCalc = calculateNutritionPlan(newProfile);
    const firstPlan = generateDailyMealPlan(newProfile, planCalc, todayKey, 0);
    setState((prev) => ({
      ...prev,
      profile: newProfile,
      dailyPlans: {
        ...prev.dailyPlans,
        [todayKey]: firstPlan,
      },
      weightHistory: [
        { dateKey: todayKey, weightKg: newProfile.currentWeightKg },
      ],
    }));
    setActiveTab('today');
    showToast(`Daily goal ready: ${planCalc.calories} kcal/day`);
  };

  const handleSaveProfile = (updatedProfile: UserProfile) => {
    const planCalc = calculateNutritionPlan(updatedProfile);
    const refreshedPlan = generateDailyMealPlan(
      updatedProfile,
      planCalc,
      selectedDateKey,
      0
    );
    setState((prev) => ({
      ...prev,
      profile: updatedProfile,
      dailyPlans: {
        [selectedDateKey]: refreshedPlan,
      },
    }));
    showToast(`Updated! New target: ${planCalc.calories} kcal/day`);
  };

  const handleLogWeight = (weightKg: number) => {
    if (!profile) return;
    const updatedProfile: UserProfile = {
      ...profile,
      currentWeightKg: weightKg,
    };
    const planCalc = calculateNutritionPlan(updatedProfile);
    setState((prev) => {
      const withoutToday = prev.weightHistory.filter(
        (entry) => entry.dateKey !== todayKey
      );
      return {
        ...prev,
        profile: updatedProfile,
        weightHistory: [...withoutToday, { dateKey: todayKey, weightKg }],
        dailyPlans: {
          ...prev.dailyPlans,
          [selectedDateKey]: generateDailyMealPlan(
            updatedProfile,
            planCalc,
            selectedDateKey,
            0
          ),
        },
      };
    });
    showToast(`Logged weight: ${weightKg} kg`);
  };

  const handleLogPlannedMeal = (planned: PlannedMeal) => {
    const entry = createLogEntryFromPlannedMeal(planned, selectedDateKey);
    setState((prev) => ({
      ...prev,
      foodLogs: [...prev.foodLogs, entry],
    }));
    showToast(`Logged ${planned.template.name} (+${planned.calories} kcal)`);
  };

  const handleLogCatalogFood = (
    food: FoodCatalogItem,
    mealSlot: MealSlot,
    quantity: number
  ) => {
    const entry = createFoodLogEntryFromCatalog(
      food,
      selectedDateKey,
      mealSlot,
      quantity
    );
    setState((prev) => ({
      ...prev,
      foodLogs: [...prev.foodLogs, entry],
    }));
    showToast(`Added ${food.name} (+${entry.calories} kcal)`);
  };

  const handleLogCustomFood = (payload: {
    name: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    quantity: number;
    servingLabel: string;
    mealSlot: MealSlot;
    saveToCatalog: boolean;
  }) => {
    const entry = createCustomFoodLogEntry({
      name: payload.name,
      calories: payload.calories,
      proteinG: payload.proteinG,
      carbsG: payload.carbsG,
      fatG: payload.fatG,
      quantity: payload.quantity,
      servingLabel: payload.servingLabel,
      dateKey: selectedDateKey,
      mealSlot: payload.mealSlot,
    });

    setState((prev) => {
      const nextCustomFoods = payload.saveToCatalog
        ? [
            {
              id: `custom-${Date.now()}`,
              name: payload.name,
              category: 'Custom' as const,
              calories: Math.round(payload.calories),
              proteinG: Math.round(payload.proteinG),
              carbsG: Math.round(payload.carbsG),
              fatG: Math.round(payload.fatG),
              servingLabel: payload.servingLabel,
              isCustom: true,
            },
            ...prev.customFoods.filter(
              (f) => f.name.toLowerCase() !== payload.name.toLowerCase()
            ),
          ]
        : prev.customFoods;

      return {
        ...prev,
        foodLogs: [...prev.foodLogs, entry],
        customFoods: nextCustomFoods,
      };
    });
    showToast(`Logged ${entry.name} (+${entry.calories} kcal)`);
  };

  const handleDeleteLogEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      foodLogs: prev.foodLogs.filter((item) => item.id !== id),
    }));
    showToast('Removed food entry');
  };

  const handleShufflePlan = () => {
    if (!profile || !nutritionPlan || !activeMealPlan) return;
    const nextSeed = activeMealPlan.seedOffset + 1;
    const nextPlan = generateDailyMealPlan(
      profile,
      nutritionPlan,
      selectedDateKey,
      nextSeed
    );
    setState((prev) => ({
      ...prev,
      dailyPlans: {
        ...prev.dailyPlans,
        [selectedDateKey]: nextPlan,
      },
    }));
    showToast('Fresh meal plan ready!');
  };

  const handleSwapMeal = (slot: MealSlot) => {
    if (!profile || !activeMealPlan) return;
    const swapped = swapMealInPlan(activeMealPlan, slot, profile);
    setState((prev) => ({
      ...prev,
      dailyPlans: {
        ...prev.dailyPlans,
        [selectedDateKey]: swapped,
      },
    }));
    showToast(`Swapped ${slot} meal`);
  };

  const handleAdjustWater = (delta: number) => {
    setState((prev) => {
      const current = prev.waterGlassesByDate[selectedDateKey] ?? 0;
      const next = Math.max(0, Math.min(20, current + delta));
      return {
        ...prev,
        waterGlassesByDate: {
          ...prev.waterGlassesByDate,
          [selectedDateKey]: next,
        },
      };
    });
  };

  const handleContinueLocal = () => {
    setLocalModeChosen(true);
    setLocalMode(true);
  };

  const handleAuthNotConfigured = async () => {
    setAuthError('Cloud sync not configured. Add Supabase keys to enable sign-in.');
    setAuthNotice(null);
  };

  if (!profile && !localMode) {
    return (
      <div className="app-viewport">
        <div className="app-shell">
          <WelcomeScreen
            onContinueLocal={handleContinueLocal}
            onSignIn={handleAuthNotConfigured}
            onSignUp={handleAuthNotConfigured}
            authConfigured={false}
            authBusy={authBusy}
            authError={authError}
            authNotice={authNotice}
          />
        </div>
      </div>
    );
  }

  if (!profile || !nutritionPlan || !activeMealPlan || !dailyProgress) {
    return (
      <div className="app-viewport">
        <div className="app-shell">
          <OnboardingWizard onComplete={handleCompleteOnboarding} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <main className="app-main">
          {activeTab === 'today' && (
            <TodayScreen
              profile={profile}
              nutritionPlan={nutritionPlan}
              dateKey={selectedDateKey}
              todayKey={todayKey}
              onShiftDate={(delta) =>
                setSelectedDateKey((curr) => shiftDateKey(curr, delta))
              }
              onJumpToday={() => setSelectedDateKey(todayKey)}
              dailyTotals={dailyTotals}
              dailyProgress={dailyProgress}
              mealPlan={activeMealPlan}
              waterGlasses={state.waterGlassesByDate[selectedDateKey] ?? 0}
              onAdjustWater={handleAdjustWater}
              onLogPlannedMeal={handleLogPlannedMeal}
              onDeleteLogEntry={handleDeleteLogEntry}
              onOpenLogFood={(slot) => {
                if (slot) setLogSlot(slot);
                setActiveTab('log');
              }}
              onOpenMealPlan={() => setActiveTab('plan')}
            />
          )}

          {activeTab === 'plan' && (
            <MealPlanScreen
              profile={profile}
              nutritionPlan={nutritionPlan}
              mealPlan={activeMealPlan}
              dailyTotals={dailyTotals}
              onShufflePlan={handleShufflePlan}
              onSwapMeal={handleSwapMeal}
              onLogPlannedMeal={handleLogPlannedMeal}
            />
          )}

          {activeTab === 'log' && (
            <LogFoodScreen
              initialSlot={logSlot}
              customFoods={state.customFoods}
              todayCalories={dailyTotals.calories}
              targetCalories={nutritionPlan.calories}
              onLogCatalogFood={handleLogCatalogFood}
              onLogCustomFood={handleLogCustomFood}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileScreen
              profile={profile}
              nutritionPlan={nutritionPlan}
              recentDays={recentDays}
              weightHistory={state.weightHistory}
              onSaveProfile={handleSaveProfile}
              onLogWeight={handleLogWeight}
            />
          )}
        </main>

        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        <nav className="bottom-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-item ${activeTab === 'today' ? 'active' : ''}`}
            onClick={() => setActiveTab('today')}
          >
            <span className="nav-pill">
              <Flame size={20} />
            </span>
            <span>Today</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'plan' ? 'active' : ''}`}
            onClick={() => setActiveTab('plan')}
          >
            <span className="nav-pill">
              <CalendarDays size={20} />
            </span>
            <span>Meal Plan</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'log' ? 'active' : ''}`}
            onClick={() => setActiveTab('log')}
          >
            <span className="nav-pill">
              <PlusCircle size={20} />
            </span>
            <span>Log Food</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <span className="nav-pill">
              <User size={20} />
            </span>
            <span>Profile</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
