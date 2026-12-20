import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../storage/appStorage';
import { mergeAppStates, resolveInitialSync } from '../userStateSync';

describe('userStateSync merge behavior', () => {
  it('merges unsynced local food logs, custom foods, weight history, and water with remote state', () => {
    const local = createInitialState();
    local.foodLogs = [
      {
        id: 'local-1',
        dateKey: '2026-12-20',
        mealSlot: 'breakfast',
        name: 'Oatmeal',
        calories: 160,
        proteinG: 6,
        carbsG: 28,
        fatG: 3,
        quantity: 1,
        servingLabel: '1 cup',
        timestamp: '2026-12-20T08:00:00.000Z',
      },
    ];
    local.waterGlassesByDate = { '2026-12-20': 4 };
    local.weightHistory = [{ dateKey: '2026-12-19', weightKg: 81.5 }];

    const remote = createInitialState();
    remote.foodLogs = [
      {
        id: 'remote-1',
        dateKey: '2026-12-20',
        mealSlot: 'lunch',
        name: 'Chicken Bowl',
        calories: 520,
        proteinG: 42,
        carbsG: 56,
        fatG: 12,
        quantity: 1,
        servingLabel: '1 bowl',
        timestamp: '2026-12-20T12:00:00.000Z',
      },
    ];
    remote.waterGlassesByDate = { '2026-12-20': 2 };
    remote.weightHistory = [{ dateKey: '2026-12-20', weightKg: 81.2 }];

    const { next, shouldPushLocal } = resolveInitialSync(local, remote);

    expect(shouldPushLocal).toBe(true);
    expect(next.foodLogs.map((e) => e.id)).toEqual(['remote-1', 'local-1']);
    expect(next.waterGlassesByDate['2026-12-20']).toBe(4);
    expect(next.weightHistory).toEqual([
      { dateKey: '2026-12-19', weightKg: 81.5 },
      { dateKey: '2026-12-20', weightKg: 81.2 },
    ]);
  });

  it('deduplicates identical food log IDs when merging', () => {
    const base = createInitialState();
    const shared = {
      id: 'same-id',
      dateKey: '2026-12-20',
      mealSlot: 'snack' as const,
      name: 'Banana',
      calories: 105,
      proteinG: 1,
      carbsG: 27,
      fatG: 0,
      quantity: 1,
      servingLabel: '1 medium',
      timestamp: '2026-12-20T10:00:00.000Z',
    };
    const local = { ...base, foodLogs: [shared] };
    const remote = { ...base, foodLogs: [shared] };

    const merged = mergeAppStates(local, remote);
    expect(merged.foodLogs).toHaveLength(1);
  });
});
