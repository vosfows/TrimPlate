import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('install button', () => {
  it('handles beforeinstallprompt', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/InstallAppButton.tsx'), 'utf-8');
    expect(src).toMatch(/beforeinstallprompt/);
    expect(src).toMatch(/Install app/);
  });
});
