import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  formatDateKey,
  loadAppState,
  saveAppState,
  shiftDateKey,
  type StorageLike,
} from '../appStorage';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe('appStorage', () => {
  it('returns default empty state when storage has no entry or invalid JSON', () => {
    const store = new MemoryStorage();
    expect(loadAppState(store)).toEqual(createInitialState());

    store.setItem('trimplate_state_v1', '{broken-json');
    expect(loadAppState(store)).toEqual(createInitialState());
  });

  it('persists and restores profile, food logs, custom foods, and weight history', () => {
    const store = new MemoryStorage();
    const state = createInitialState();
    state.profile = {
      name: 'Sam',
      age: 32,
      gender: 'male',
      heightCm: 176,
      currentWeightKg: 84,
      targetWeightKg: 76,
      workActivity: 'sedentary',
      exerciseLevel: 'light',
      allergies: ['peanuts'],
      customAllergies: ['mango'],
      dietPreference: 'none',
      goalPace: 'steady',
      mealsPerDay: 4,
    };
    state.weightHistory = [{ dateKey: '2026-12-17', weightKg: 84 }];
    state.waterGlassesByDate = { '2026-12-17': 5 };

    saveAppState(state, store);
    const restored = loadAppState(store);

    expect(restored.profile).toEqual(state.profile);
    expect(restored.weightHistory).toEqual([{ dateKey: '2026-12-17', weightKg: 84 }]);
    expect(restored.waterGlassesByDate['2026-12-17']).toBe(5);
  });

  it('formats and shifts calendar date keys cleanly across month boundaries', () => {
    expect(formatDateKey(new Date(2026, 11, 17))).toBe('2026-12-17');
    expect(formatDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
  });
});
