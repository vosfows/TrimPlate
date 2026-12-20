# TrimPlate PWA + Welcome/Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make TrimPlate an installable offline-capable PWA and add a welcome screen with optional Supabase email/password sign-in + cloud sync, while keeping local-only mode fully working.

**Architecture:** Keep the existing single-page React state model (`AppState` in `src/App.tsx`, persisted via `src/storage/appStorage.ts`). Add a small auth/sync layer (`src/lib/supabase.ts`, `src/sync/userStateSync.ts`) and gate first-run with a new `WelcomeScreen`. PWA is delivered via `vite-plugin-pwa` (Workbox) + generated PNG icons; Supabase is optional at runtime when env vars are absent.

**Tech Stack:** Vite 7, React 19, TypeScript, Vitest + Testing Library, `vite-plugin-pwa` (Workbox), `@supabase/supabase-js`, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-18-pwa-welcome-login-design.md`

## Global Constraints

- Keep existing local-only behavior working when not signed in and when Supabase env vars are missing (no blocking, no crashes).
- Supabase env vars are client-side only: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (never service-role key). Read via `import.meta.env`.
- State shape remains `AppState` (versioned) from `src/types/nutrition.ts`; local storage key stays `trimplate_state_v1`.
- Do not add a router; gate screens in `src/App.tsx`.
- PWA: manifest name `TrimPlate`, theme `#1B7F5A`, background `#F5F7F4`, display `standalone`, start_url `/`.
- Sync conflict rule (v1): remote row wins on sign-in when present; otherwise push local when local has meaningful data; while signed in, debounce upsert on state changes (800ms). Last-write-wins.
- Keep all existing tests passing; add tests for new logic.

## Review Focus

- Welcome gate: a brand-new user with no profile sees the welcome screen (not the wizard) and can choose local mode without Supabase configured.
- Supabase missing: sign-in actions show a clear "Cloud sync not configured" message and never throw/crash; "Continue on this device" still works.
- Sync decision: on sign-in, remote state hydrates local when present; empty remote + existing local profile pushes local; empty remote + empty local does nothing destructive.
- PWA installability: build outputs `manifest.webmanifest` and a service worker (`dist/sw.js`) and PNG icons are present.
- Auth session: sign-out keeps local data intact and returns app to a usable local state (no data wipe).

---

### Task 1: PWA manifest, icons, and meta (installable shell)

**Files:**
- Modify: `index.html`
- Modify: `public/manifest.webmanifest`
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`
- Create: `public/icons/icon-maskable-512.png`
- Create: `public/icons/apple-touch-icon.png`
- Test: `src/__tests__/pwaManifest.test.ts`

**Interfaces:**
- Consumes: existing `public/icon.svg`, `index.html`.
- Produces: manifest with 192/512/maskable PNG icons + SVG fallback; `index.html` links apple-touch-icon.

- [ ] **Step 1: Write the failing test**

```ts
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
    expect(html).toMatch(/rel="manifest"/);
    expect(html).toMatch(/rel="apple-touch-icon"/);
    expect(html).toMatch(/name="theme-color"/);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/pwaManifest.test.ts`
Expected: FAIL (missing png icons / apple-touch-icon link / manifest icon sizes)

- [ ] **Step 3: Implement icons + manifest + html links**

Generate PNG icons with Python/Pillow (available): green `#1B7F5A` rounded-rect background, white plate ring and green leaf mark matching `public/icon.svg` style. Sizes: 192x192, 512x512, maskable 512x512 (with safe padding), apple-touch-icon 180x180. Save to `public/icons/`.

Update `public/manifest.webmanifest` icons:
```json
"icons": [
  { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
  { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
  { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" },
  { "src": "/icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }
]
```

Update `index.html` head to add: `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/pwaManifest.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add public/manifest.webmanifest public/icons index.html src/__tests__/pwaManifest.test.ts
git commit -m "feat: add PWA manifest icons and metadata"
```

### Task 2: Service worker (offline-capable PWA)

**Files:**
- Modify: `package.json` (devDependency `vite-plugin-pwa`)
- Modify: `vite.config.ts`
- Modify: `src/main.tsx` (register SW)
- Create: `src/vite-env.d.ts`
- Test: `src/__tests__/pwaConfig.test.ts`

**Interfaces:**
- Produces: service worker generated at build (`dist/sw.js`) with precache; auto-update registration via `virtual:pwa-register`.

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/pwaConfig.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement SW via vite-plugin-pwa**

Run: `npm install -D vite-plugin-pwa`

Update `vite.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

Update `src/main.tsx` to register SW after render:
```ts
import { registerSW } from 'virtual:pwa-register';
registerSW({ immediate: true });
```

Create `src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/pwaConfig.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vite.config.ts src/main.tsx src/vite-env.d.ts src/__tests__/pwaConfig.test.ts
git commit -m "feat: add service worker with vite-plugin-pwa"
```

### Task 3: Welcome screen + local-mode gating (and update existing e2e test)

**Files:**
- Create: `src/components/WelcomeScreen.tsx`
- Modify: `src/App.tsx`
- Modify: `src/storage/appStorage.ts`
- Modify: `src/styles/app.css`
- Modify: `src/__tests__/App.test.tsx` (adapt to new welcome gate)
- Test: `src/__tests__/welcomeGate.test.tsx`

**Interfaces:**
- Produces `WelcomeScreen`:
  `export function WelcomeScreen(props: { onContinueLocal: () => void; onSignIn: (email: string, password: string) => Promise<void> | void; onSignUp: (email: string, password: string) => Promise<void> | void; authConfigured: boolean; authBusy: boolean; authError: string | null; authNotice: string | null; }) : JSX.Element`
- Produces storage helpers in `src/storage/appStorage.ts`:
  `export const LOCAL_MODE_KEY = 'trimplate_local_mode_v1'`
  `export function getLocalModeChosen(storage?: StorageLike): boolean`
  `export function setLocalModeChosen(value: boolean, storage?: StorageLike): void`
- Consumes: `loadAppState` (`profile === null` means new user).

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/welcomeGate.test.tsx`:
```tsx
import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('Welcome gate', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows welcome screen for a new user', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /trimplate/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue on this device/i })).toBeInTheDocument();
    expect(screen.getByText(/cloud sync not configured/i)).toBeInTheDocument();
  });

  it('continue on this device goes to onboarding wizard', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /continue on this device/i }));
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/welcomeGate.test.tsx`
Expected: FAIL (welcome screen not shown)

- [ ] **Step 3: Implement WelcomeScreen + gating + update existing e2e test**

Add to `src/storage/appStorage.ts`:
```ts
export const LOCAL_MODE_KEY = 'trimplate_local_mode_v1';
export function getLocalModeChosen(storage?: StorageLike): boolean { /* read key === '1' */ }
export function setLocalModeChosen(value: boolean, storage?: StorageLike): void { /* set/remove key */ }
```

Create `src/components/WelcomeScreen.tsx`: branded hero (TrimPlate name, leaf/plate icon, value prop "Plan meals. Track calories. Hit your goal."), primary button `Continue on this device`, divider "or", auth card with email/password inputs (`type="email"`, `type="password"`), buttons `Sign in` / `Create account` (toggle mode or two buttons). When `!authConfigured` disable auth submits and show exact text `Cloud sync not configured. Add Supabase keys to enable sign-in.`. Show `authError` (error box) and `authNotice` (success note). Disable inputs while `authBusy`.

In `src/App.tsx`: import helpers + `WelcomeScreen`; add `const [localMode, setLocalMode] = useState(() => getLocalModeChosen());` and auth placeholder state (`authConfigured=false`, `authBusy=false`, `authError=null`, `authNotice=null`, no-op handlers). Compute `showWelcome = !state.profile && !localMode;`. Render order: if `showWelcome` -> `WelcomeScreen` (onContinueLocal sets local mode true + persists) else if `!profile` -> `OnboardingWizard` else main app.

Update `src/__tests__/App.test.tsx`: after `render(<App />)` insert the welcome step before onboarding:
```ts
fireEvent.click(screen.getByRole('button', { name: /continue on this device/i }));
```
(keep the rest of the flow the same).

Add welcome styles in `src/styles/app.css` (`.welcome-shell`, `.welcome-hero`, `.welcome-card`, `.welcome-divider`, `.auth-form`) consistent with existing tokens.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/welcomeGate.test.tsx src/__tests__/App.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/WelcomeScreen.tsx src/App.tsx src/storage/appStorage.ts src/styles/app.css src/__tests__/welcomeGate.test.tsx src/__tests__/App.test.tsx
git commit -m "feat: add welcome screen and local-mode gate"
```

### Task 4: Supabase client + auth wiring + account UI

**Files:**
- Modify: `package.json` (dependency `@supabase/supabase-js`)
- Create: `src/lib/supabase.ts`
- Modify: `src/App.tsx`
- Modify: `src/components/WelcomeScreen.tsx` (only if prop tweaks needed)
- Modify: `src/components/ProfileScreen.tsx`
- Create: `supabase/schema.sql`
- Modify: `.env.example`
- Modify: `README.md`
- Test: `src/__tests__/supabaseClient.test.ts`

**Interfaces:**
- Produces `src/lib/supabase.ts`:
  `export const isSupabaseConfigured: boolean`
  `export const supabase: SupabaseClient | null` (null when env missing)
- Produces ProfileScreen props additions: `accountEmail: string | null; authConfigured: boolean; syncStatus: string | null; onSignOut: () => void; onOpenSignIn: () => void;` (or equivalent minimal set).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

describe('supabase client', () => {
  it('is not configured in test env by default', () => {
    expect(isSupabaseConfigured).toBe(false);
    expect(supabase).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/supabaseClient.test.ts`
Expected: FAIL (module missing)

- [ ] **Step 3: Implement client + auth wiring**

Run: `npm install @supabase/supabase-js`

Create `src/lib/supabase.ts`:
```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key);
export const supabase: SupabaseClient | null =
  isSupabaseConfigured ? createClient(url!, key!) : null;
```

In `App.tsx`: add session state (`accountEmail`, `sessionUserId`, `authBusy`, `authError`, `authNotice`, `syncStatus`). On mount, if `supabase` exists get session and subscribe to `onAuthStateChange` (set email/userId; on SIGNED_OUT clear session state but keep local data). Implement `handleSignIn(email,password)` / `handleSignUp(email,password)`: guard when not configured (set authError "Cloud sync not configured. Add Supabase keys to enable sign-in."); else call supabase auth; on sign-up with no session show notice "Check your email to confirm your account, then sign in."; on error show `error.message`. Pass real `authConfigured={isSupabaseConfigured}` and handlers to `WelcomeScreen`.

Add Account card to `ProfileScreen`: when signed in show email + "Signed in (cloud sync on)" + Sign out button; when signed out show "Not signed in" + short note; when not configured show "Cloud sync not configured" note. Plumb props from `App.tsx`.

Create `supabase/schema.sql`:
```sql
create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

create policy "user_state_select_own" on public.user_state
  for select using (auth.uid() = user_id);

create policy "user_state_insert_own" on public.user_state
  for insert with check (auth.uid() = user_id);

create policy "user_state_update_own" on public.user_state
  for update using (auth.uid() = user_id);
```

Update `.env.example` with the two vars and a comment. Update `README.md` with optional Supabase setup (create project, run `supabase/schema.sql`, set Vercel env vars) and PWA note.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/supabaseClient.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/lib/supabase.ts src/App.tsx src/components/WelcomeScreen.tsx src/components/ProfileScreen.tsx supabase/schema.sql .env.example README.md src/__tests__/supabaseClient.test.ts
git commit -m "feat: add optional Supabase auth and account UI"
```

### Task 5: Cloud sync of AppState (local-first)

**Files:**
- Create: `src/sync/userStateSync.ts`
- Modify: `src/App.tsx`
- Test: `src/__tests__/userStateSync.test.ts`

**Interfaces:**
- Produces:
  `export function hasMeaningfulState(state: AppState): boolean`
  `export function resolveInitialSync(local: AppState, remote: AppState | null): { next: AppState; shouldPushLocal: boolean }`
  `export async function fetchRemoteState(client: SupabaseClient, userId: string): Promise<AppState | null>`
  `export async function pushRemoteState(client: SupabaseClient, userId: string, state: AppState): Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/userStateSync.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement sync helpers + wire into App**

`hasMeaningfulState` returns true when profile exists OR foodLogs/customFoods/weightHistory have items OR dailyPlans/waterGlassesByDate has keys.
`resolveInitialSync`: if remote exists and `hasMeaningfulState(remote)` -> use remote; else if `hasMeaningfulState(local)` -> push local; else keep local no-push.
`fetchRemoteState`: `select state from user_state where user_id=... maybeSingle()`; return `data?.state ?? null` (validate it's an object).
`pushRemoteState`: `upsert({ user_id: userId, state, updated_at: new Date().toISOString() })`.

In `App.tsx`: on session userId change (sign-in), run fetch+resolve; if using remote call `setState(next)` and set a ref `skipNextPushRef=true`; if pushing local call push. On state changes when signed in, debounce 800ms push (clear timer on change/unmount); skip when `skipNextPushRef` is set. Set `syncStatus` ("Synced" / "Sync failed" / "Syncing...") for display. Never block local usage on sync errors.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/userStateSync.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/sync/userStateSync.ts src/App.tsx src/__tests__/userStateSync.test.ts
git commit -m "feat: sync app state to Supabase when signed in"
```

### Task 6: Install prompt UI + full verification

**Files:**
- Create: `src/components/InstallAppButton.tsx`
- Modify: `src/components/ProfileScreen.tsx` (render install button)
- Modify: `src/styles/app.css`
- Modify: `README.md`
- Test: `src/__tests__/installPrompt.test.ts`

**Interfaces:**
- Produces: `export function InstallAppButton(): JSX.Element | null` — listens for `beforeinstallprompt`, renders `Install app` button when available, calls `prompt()`; hides when unavailable/installed.

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/installPrompt.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement install button and surface it**

Implement `InstallAppButton`: store deferred event in state, listen on `window` for `beforeinstallprompt` (prevent default, store event) and `appinstalled` (clear). On click call `deferredPrompt.prompt()` then clear. Return `null` when no prompt.

Render `<InstallAppButton />` in Profile screen (near top/account area) so it's discoverable but not intrusive.

Update README with PWA install notes, local mode, optional Supabase setup/env vars/SQL, and Vercel env vars.

- [ ] **Step 4: Run full verification**

Run: `npx vitest run`
Expected: PASS (all existing + new tests)

Run: `npm run build`
Expected: PASS. Confirm `dist/sw.js` exists and `dist/manifest.webmanifest` exists.

- [ ] **Step 5: Commit**

```bash
git add src/components/InstallAppButton.tsx src/components/ProfileScreen.tsx src/styles/app.css README.md src/__tests__/installPrompt.test.ts
git commit -m "feat: add PWA install prompt and docs"
```

## Final manual smoke (report to user)

- New browser profile: welcome screen -> "Continue on this device" -> onboarding -> app works; refresh persists.
- Welcome screen shows auth panel; with no env vars it says "Cloud sync not configured"; local continue still works.
- With Supabase env vars set (local `.env` / Vercel env): sign up/in works, profile shows email + sign out, state syncs to `user_state`.
- Install prompt / "Install app" appears when supported; installed app opens standalone; offline reload works after first load.
- Mobile check at https://trim-plate.vercel.app/ after deploy.