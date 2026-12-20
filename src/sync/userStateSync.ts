import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppState } from '../types/nutrition';

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

export function isValidAppState(v: unknown): v is AppState {
  if (!isObject(v)) return false;
  // minimal structural checks; keep tolerant for forward-compat
  return (
    typeof v.version === 'number' &&
    'profile' in v &&
    Array.isArray((v as any).foodLogs) &&
    isObject((v as any).dailyPlans) &&
    Array.isArray((v as any).customFoods) &&
    Array.isArray((v as any).weightHistory) &&
    isObject((v as any).waterGlassesByDate)
  );
}

export function hasMeaningfulState(state: AppState): boolean {
  return Boolean(
    state.profile ||
      state.foodLogs.length > 0 ||
      state.customFoods.length > 0 ||
      state.weightHistory.length > 0 ||
      Object.keys(state.dailyPlans).length > 0 ||
      Object.keys(state.waterGlassesByDate).length > 0
  );
}

export function mergeAppStates(local: AppState, remote: AppState): AppState {
  // Merge foodLogs by id (preserve remote entries + add any unsynced local entries)
  const seenLogIds = new Set(remote.foodLogs.map((entry) => entry.id));
  const mergedLogs = [
    ...remote.foodLogs,
    ...local.foodLogs.filter((entry) => !seenLogIds.has(entry.id)),
  ];

  // Merge customFoods by lowercase name
  const seenCustom = new Set(
    remote.customFoods.map((item) => item.name.trim().toLowerCase())
  );
  const mergedCustomFoods = [
    ...remote.customFoods,
    ...local.customFoods.filter(
      (item) => !seenCustom.has(item.name.trim().toLowerCase())
    ),
  ];

  // Merge weightHistory by dateKey (remote wins on same date; sort ascending)
  const weightByDate = new Map<string, number>();
  for (const entry of local.weightHistory) {
    weightByDate.set(entry.dateKey, entry.weightKg);
  }
  for (const entry of remote.weightHistory) {
    weightByDate.set(entry.dateKey, entry.weightKg);
  }
  const mergedWeightHistory = Array.from(weightByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, weightKg]) => ({ dateKey, weightKg }));

  // Merge waterGlassesByDate taking the higher count for each day
  const mergedWater: Record<string, number> = { ...local.waterGlassesByDate };
  for (const [dateKey, count] of Object.entries(remote.waterGlassesByDate)) {
    mergedWater[dateKey] = Math.max(mergedWater[dateKey] ?? 0, count);
  }

  return {
    version: Math.max(local.version, remote.version),
    profile: remote.profile ?? local.profile,
    foodLogs: mergedLogs,
    dailyPlans: { ...local.dailyPlans, ...remote.dailyPlans },
    customFoods: mergedCustomFoods,
    weightHistory: mergedWeightHistory,
    waterGlassesByDate: mergedWater,
  };
}

export function resolveInitialSync(
  local: AppState,
  remote: AppState | null
): { next: AppState; shouldPushLocal: boolean } {
  const remoteValid = Boolean(
    remote && isValidAppState(remote) && hasMeaningfulState(remote)
  );
  const localValid = hasMeaningfulState(local);

  if (remoteValid && localValid && remote) {
    const merged = mergeAppStates(local, remote);
    const mergedDiffersFromRemote =
      merged.foodLogs.length !== remote.foodLogs.length ||
      merged.customFoods.length !== remote.customFoods.length ||
      merged.weightHistory.length !== remote.weightHistory.length ||
      Object.keys(merged.waterGlassesByDate).length !==
        Object.keys(remote.waterGlassesByDate).length ||
      (merged.profile !== null && remote.profile === null);
    return { next: merged, shouldPushLocal: mergedDiffersFromRemote };
  }
  if (remoteValid && remote) {
    return { next: remote, shouldPushLocal: false };
  }
  if (localValid) {
    return { next: local, shouldPushLocal: true };
  }
  return { next: local, shouldPushLocal: false };
}

export async function fetchRemoteState(
  client: SupabaseClient,
  userId: string
): Promise<AppState | null> {
  const { data, error } = await client
    .from('user_state')
    .select('state')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  const state = (data as { state?: unknown } | null)?.state;
  return isValidAppState(state) ? state : null;
}

export async function pushRemoteState(
  client: SupabaseClient,
  userId: string,
  state: AppState
): Promise<void> {
  const { error } = await client.from('user_state').upsert({
    user_id: userId,
    state,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
