import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('vite pwa config', () => {
  it('references vite-plugin-pwa and registers service worker', () => {
    const cfg = readFileSync(resolve(process.cwd(), 'vite.config.ts'), 'utf-8');
    expect(cfg).toMatch(/vite-plugin-pwa/);
    expect(cfg).toMatch(/VitePWA/);
    const main = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf-8');
    expect(main).toMatch(/virtual:pwa-register/);
  });
});
