import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('PWA assets', () => {
  it('manifest includes required fields and png icons', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/manifest.webmanifest'), 'utf-8')
    );
    expect(manifest.name).toMatch(/TrimPlate/);
    expect(manifest.short_name).toBe('TrimPlate');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.theme_color).toBe('#1B7F5A');
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  it('index.html links manifest and apple touch icon', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
    expect(html).toMatch(/rel=\"manifest\"/);
    expect(html).toMatch(/rel=\"apple-touch-icon\"/);
    expect(html).toMatch(/name=\"theme-color\"/);
  });

  it('png icons exist', () => {
    for (const p of [
      'public/icons/icon-192.png',
      'public/icons/icon-512.png',
      'public/icons/icon-maskable-512.png',
      'public/icons/apple-touch-icon.png',
    ]) {
      expect(existsSync(resolve(process.cwd(), p))).toBe(true);
    }
  });
});
