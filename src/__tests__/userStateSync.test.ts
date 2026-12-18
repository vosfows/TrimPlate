import { describe, expect, it } from 'vitest';
import { createInitialState } from '../storage/appStorage';
import { resolveInitialSync } from '../sync/userStateSync';

describe('resolveInitialSync', () => {
  it('prefers remote when remote has profile', () => {
    const local = createInitialState();
    const remote = { ...createInitialState(), profile: { name: 'R' } as any };
    const r = resolveInitialSync(local, remote);
    expect(r.next.profile?.name).toBe('R');
    expect(r.shouldPushLocal).toBe(false);
  });

  it('pushes local when remote missing but local has profile', () => {
    const local = { ...createInitialState(), profile: { name: 'L' } as any };
    const r = resolveInitialSync(local, null);
    expect(r.next.profile?.name).toBe('L');
    expect(r.shouldPushLocal).toBe(true);
  });

  it('keeps local when both empty', () => {
    const local = createInitialState();
    const r = resolveInitialSync(local, null);
    expect(r.shouldPushLocal).toBe(false);
    expect(r.next.profile).toBeNull();
  });
});
