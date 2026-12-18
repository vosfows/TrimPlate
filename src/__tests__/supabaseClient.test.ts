import { describe, expect, it } from 'vitest';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

describe('supabase client', () => {
  it('reports configured state based on env vars', () => {
    const hasEnv = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
    expect(isSupabaseConfigured).toBe(hasEnv);
    if (hasEnv) {
      expect(supabase).not.toBeNull();
    } else {
      expect(supabase).toBeNull();
    }
  });
});
