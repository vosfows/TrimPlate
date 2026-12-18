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

export function resolveInitialSync(
  local: AppState,
  remote: AppState | null
): { next: AppState; shouldPushLocal: boolean } {
  if (remote && isValidAppState(remote) && hasMeaningfulState(remote)) {
    return { next: remote, shouldPushLocal: false };
  }
  if (hasMeaningfulState(local)) {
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
