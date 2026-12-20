import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Flame, Leaf, PlusCircle, User } from 'lucide-react';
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
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { fetchRemoteState, isValidAppState, pushRemoteState, resolveInitialSync } from './sync/userStateSync';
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
  FoodLogEntry,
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
  const [lastDeletedEntry, setLastDeletedEntry] = useState<FoodLogEntry | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [initialCloudSyncDone, setInitialCloudSyncDone] = useState(false);
  const stateRef = useRef(state);
  const skipPushRef = useRef(false);
  const lastSyncedUserRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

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
    const timer = window.setTimeout(() => {
      setToast(null);
      setLastDeletedEntry(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setAccountEmail(data.session?.user.email ?? null);
      setSessionUserId(data.session?.user.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccountEmail(session?.user.email ?? null);
      setSessionUserId(session?.user.id ?? null);
      if (!session) {
        setSyncStatus(null);
        lastSyncedUserRef.current = null;
        setInitialCloudSyncDone(false);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Initial sync when a user signs in.
  useEffect(() => {
    const client = supabase;
    if (!client || !sessionUserId) {
      setInitialCloudSyncDone(false);
      return;
    }
    if (lastSyncedUserRef.current === sessionUserId) {
      setInitialCloudSyncDone(true);
      return;
    }
    let cancelled = false;
    (async () => {
      setSyncStatus('Syncing...');
      try {
        const remote = await fetchRemoteState(client, sessionUserId);
        if (cancelled) return;
        const local = stateRef.current;
        const { next, shouldPushLocal } = resolveInitialSync(local, remote);
        lastSyncedUserRef.current = sessionUserId;
        if (next !== local) {
          skipPushRef.current = true;
          setState(next);
        }
        if (shouldPushLocal) {
          await pushRemoteState(client, sessionUserId, next);
        }
        if (!cancelled) {
          setSyncStatus('Synced');
          setInitialCloudSyncDone(true);
        }
      } catch {
        if (!cancelled) {
          setSyncStatus('Sync failed (using local data)');
          setInitialCloudSyncDone(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionUserId]);

  // Push local changes to cloud after initial sync.
  useEffect(() => {
    const client = supabase;
    if (!client || !sessionUserId) return;
    if (lastSyncedUserRef.current !== sessionUserId) return;
    if (skipPushRef.current) {
      skipPushRef.current = false;
      return;
    }
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      try {
        setSyncStatus('Syncing...');
        await pushRemoteState(client, sessionUserId, stateRef.current);
        setSyncStatus('Synced');
      } catch {
        setSyncStatus('Sync failed (saved on this device)');
      }
    }, 800);
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [state, sessionUserId]);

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

  const yesterdayKey = useMemo(
    () => shiftDateKey(selectedDateKey, -1),
    [selectedDateKey]
  );

  const hasYesterdayLogs = useMemo(
    () => state.foodLogs.some((entry) => entry.dateKey === yesterdayKey),
    [state.foodLogs, yesterdayKey]
  );

  const recentFoods = useMemo<FoodCatalogItem[]>(() => {
    const seen = new Set<string>();
    const items: FoodCatalogItem[] = [];
    for (let i = state.foodLogs.length - 1; i >= 0 && items.length < 8; i--) {
      const entry = state.foodLogs[i];
      const key = entry.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const qty = entry.quantity > 0 ? entry.quantity : 1;
      items.push({
        id: `recent-${key}`,
        name: entry.name,
        category: 'Custom',
        calories: Math.round(entry.calories / qty),
        proteinG: Math.round(entry.proteinG / qty),
        carbsG: Math.round(entry.carbsG / qty),
        fatG: Math.round(entry.fatG / qty),
        servingLabel: entry.servingLabel,
      });
    }
    return items;
  }, [state.foodLogs]);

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

  const handleUpdateLogEntry = (
    id: string,
    updates: { quantity: number; mealSlot: MealSlot }
  ) => {
    setState((prev) => ({
      ...prev,
      foodLogs: prev.foodLogs.map((item) => {
        if (item.id !== id) return item;
        const oldQty = item.quantity > 0 ? item.quantity : 1;
        const ratio = updates.quantity / oldQty;
        return {
          ...item,
          quantity: updates.quantity,
          mealSlot: updates.mealSlot,
          calories: Math.round(item.calories * ratio),
          proteinG: Math.round(item.proteinG * ratio),
          carbsG: Math.round(item.carbsG * ratio),
          fatG: Math.round(item.fatG * ratio),
        };
      }),
    }));
    setLastDeletedEntry(null);
    showToast('Updated food entry');
  };

  const handleDeleteLogEntry = (id: string) => {
    const target = state.foodLogs.find((item) => item.id === id) ?? null;
    setState((prev) => ({
      ...prev,
      foodLogs: prev.foodLogs.filter((item) => item.id !== id),
    }));
    setLastDeletedEntry(target);
    showToast(target ? `Removed ${target.name}` : 'Removed food entry');
  };

  const handleUndoDelete = () => {
    if (!lastDeletedEntry) return;
    const restored = lastDeletedEntry;
    setState((prev) => ({
      ...prev,
      foodLogs: [...prev.foodLogs, restored],
    }));
    setLastDeletedEntry(null);
    showToast(`Restored ${restored.name}`);
  };

  const handleCopyYesterday = () => {
    const yesterdayEntries = state.foodLogs.filter(
      (entry) => entry.dateKey === yesterdayKey
    );
    if (yesterdayEntries.length === 0) return;
    const nowIso = new Date().toISOString();
    const copied: FoodLogEntry[] = yesterdayEntries.map((entry, idx) => ({
      ...entry,
      id: `copy-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      dateKey: selectedDateKey,
      timestamp: nowIso,
    }));
    setState((prev) => ({
      ...prev,
      foodLogs: [...prev.foodLogs, ...copied],
    }));
    setLastDeletedEntry(null);
    showToast(`Copied ${copied.length} items from yesterday`);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trimplate-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded');
  };

  const handleImportBackup = (jsonText: string) => {
    try {
      const parsed: unknown = JSON.parse(jsonText);
      if (!isValidAppState(parsed)) {
        showToast('Invalid backup file format');
        return;
      }
      setState(parsed);
      showToast('Backup restored!');
    } catch {
      showToast('Could not read backup JSON');
    }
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

  const handleSignIn = async (email: string, password: string) => {
    if (!supabase) {
      setAuthError('Cloud sync not configured. Add Supabase keys to enable sign-in.');
      setAuthNotice(null);
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setAuthBusy(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    setAuthNotice('Signed in. Your data will sync to this account.');
    setLocalModeChosen(true);
    setLocalMode(true);
  };

  const handleSignUp = async (email: string, password: string) => {
    if (!supabase) {
      setAuthError('Cloud sync not configured. Add Supabase keys to enable sign-in.');
      setAuthNotice(null);
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    setAuthBusy(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    if (!data.session) {
      setAuthNotice('Check your email to confirm your account, then sign in.');
      return;
    }
    setAuthNotice('Account created and signed in.');
    setLocalModeChosen(true);
    setLocalMode(true);
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccountEmail(null);
    setSessionUserId(null);
    setSyncStatus(null);
    setInitialCloudSyncDone(false);
    lastSyncedUserRef.current = null;
    setAuthNotice(null);
    setAuthError(null);
    showToast('Signed out. Local data stays on this device.');
  };

  if (!profile && !localMode) {
    return (
      <div className="app-viewport">
        <div className="app-shell app-shell--auth">
          <WelcomeScreen
            onContinueLocal={handleContinueLocal}
            onSignIn={handleSignIn}
            onSignUp={handleSignUp}
            authConfigured={isSupabaseConfigured}
            authBusy={authBusy}
            authError={authError}
            authNotice={authNotice}
          />
        </div>
      </div>
    );
  }

  if (sessionUserId && !initialCloudSyncDone && !profile) {
    return (
      <div className="app-viewport">
        <div className="app-shell" style={{ justifyContent: 'center', padding: 24 }}>
          <div className="card" style={{ textAlign: 'center', padding: 28 }}>
            <div className="welcome-mark" style={{ margin: '0 auto 12px' }} aria-hidden="true">
              <Leaf size={26} />
            </div>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Loading your account</h2>
            <p className="screen-subtitle" style={{ marginTop: 8 }}>
              {syncStatus || 'Syncing your TrimPlate data...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile || !nutritionPlan || !activeMealPlan || !dailyProgress) {
    return (
      <div className="app-viewport">
        <div className="app-shell app-shell--onboarding">
          <OnboardingWizard onComplete={handleCompleteOnboarding} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-shell app-shell--app">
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
              onUpdateLogEntry={handleUpdateLogEntry}
              onDeleteLogEntry={handleDeleteLogEntry}
              hasYesterdayLogs={hasYesterdayLogs}
              onCopyYesterday={handleCopyYesterday}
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
              recentFoods={recentFoods}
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
              accountEmail={accountEmail}
              authConfigured={isSupabaseConfigured}
              syncStatus={syncStatus}
              authBusy={authBusy}
              authError={authError}
              authNotice={authNotice}
              onSignIn={handleSignIn}
              onSignUp={handleSignUp}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveProfile}
              onLogWeight={handleLogWeight}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>

        {toast && (
          <div
            className="toast"
            role="status"
            aria-live="polite"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}
          >
            <span>{toast}</span>
            {lastDeletedEntry && (
              <button
                type="button"
                onClick={handleUndoDelete}
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}

        <nav className="bottom-nav" aria-label="Primary navigation">
          <div className="sidebar-brand" aria-hidden="true">
            <div className="sidebar-brand-row">
              <div className="sidebar-logo">
                <Leaf size={20} />
              </div>
              <div>
                <div className="sidebar-title">TrimPlate</div>
                <div className="sidebar-sub">{profile.name}</div>
              </div>
            </div>
            <div className="sidebar-kcal-pill">
              <span>Today</span>
              <strong>
                {dailyProgress.consumedCalories} / {dailyProgress.targetCalories} kcal
              </strong>
            </div>
          </div>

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
