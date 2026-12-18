import type { AppState } from '../types/nutrition';

export const STORAGE_KEY = 'trimplate_state_v1';
export const STATE_VERSION = 1;
export const LOCAL_MODE_KEY = 'trimplate_local_mode_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createInitialState(): AppState {
  return {
    version: STATE_VERSION,
    profile: null,
    foodLogs: [],
    dailyPlans: {},
    customFoods: [],
    weightHistory: [],
    waterGlassesByDate: {},
  };
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) {
    return storage;
  }
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function' &&
      typeof window.localStorage.setItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadAppState(storage?: StorageLike): AppState {
  const store = resolveStorage(storage);
  if (!store) {
    return createInitialState();
  }

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialState();
    }

    return {
      version: STATE_VERSION,
      profile: parsed.profile ?? null,
      foodLogs: Array.isArray(parsed.foodLogs) ? parsed.foodLogs : [],
      dailyPlans:
        parsed.dailyPlans && typeof parsed.dailyPlans === 'object'
          ? parsed.dailyPlans
          : {},
      customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
      weightHistory: Array.isArray(parsed.weightHistory)
        ? parsed.weightHistory
        : [],
      waterGlassesByDate:
        parsed.waterGlassesByDate && typeof parsed.waterGlassesByDate === 'object'
          ? parsed.waterGlassesByDate
          : {},
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) {
    return;
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function getLocalModeChosen(storage?: StorageLike): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    return store.getItem(LOCAL_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setLocalModeChosen(value: boolean, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (value) store.setItem(LOCAL_MODE_KEY, '1');
    else store.removeItem(LOCAL_MODE_KEY);
  } catch {
    // ignore
  }
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return formatDateKey(date);
}
