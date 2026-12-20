# TrimPlate PWA + Welcome/Login (Supabase-ready) Design

**Date:** 2026-12-18  
**Status:** Approved by user ("do what you think is best")  
**App:** TrimPlate (Vite + React + TS, Capacitor Android) — https://trim-plate.vercel.app/

## Goal
Make TrimPlate a real installable PWA and add a welcoming entry screen with an optional real login (Supabase) while keeping the app fully usable offline/local-first.

## Context / current state
- First-run goes straight into a 4-step onboarding wizard (`OnboardingWizard`); no welcome/login.
- All data is localStorage (`trimplate-app-v1` via `src/storage/appStorage.ts`).
- `public/manifest.webmanifest` + SVG icon + theme/meta exist, but there is no service worker, no PNG install icons, and no install prompt.
- Deployed on Vercel as a SPA.

## Approach (chosen)
**A — Welcome screen + optional Supabase sign-in, local-first (recommended).**
- Show a welcome page before onboarding when no local profile exists and the user hasn't chosen a mode.
- Actions: **Continue on this device** (localStorage, no account, current behavior), **Sign in / Create account** (Supabase email+password).
- When signed in, profile/logs/custom foods/water/weight/plans sync to Supabase; Profile shows account + sign out. When not signed in (or Supabase not configured), app works exactly as before.
- Supabase is optional-at-runtime: if `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing, sign-in UI is disabled with a clear message and local mode works.

### Alternatives considered
- **B Welcome only (no login/Supabase):** simplest, but doesn't satisfy "login" or Supabase.
- **C Login required:** uses Supabase fully but blocks offline/local-first use and hurts first-run. Rejected.

## Design

### 1) PWA
- Add `vite-plugin-pwa` (Workbox) with `registerType: 'autoUpdate'`.
- Cache app shell/static assets for offline use; runtime cache same-origin navigation. (How-it’s-made call.)
- Manifest: name/short_name TrimPlate, theme `#1B7F5A`, background `#F5F7F4`, display `standalone`, start_url `/`, scope `/`.
- Icons: generate PNG icons (192x192, 512x512, maskable 512) + apple-touch-icon; keep SVG.
- `index.html`: ensure manifest/apple-touch-icon/meta theme-color/viewport-fit present.
- Small install affordance: show an "Install app" button when `beforeinstallprompt` is captured (and hide when installed/unsupported). No intrusive prompt.

### 2) Welcome / login
- New `WelcomeScreen` shown when `!state.profile` and no "local mode chosen" flag.
- Content: TrimPlate branding/value prop, "Get started" (sets local-mode flag -> onboarding), and an auth panel (email + password; sign in / create account).
- Auth via `@supabase/supabase-js` email/password (`signUp`, `signInWithPassword`, `signOut`, `onAuthStateChange`). Show inline errors/success ("check your email" if confirmation enabled).
- "Continue without account" always available.

### 3) Data & sync (Supabase)
- Table `user_state` (SQL provided in `supabase/schema.sql`): `user_id uuid primary key references auth.users`, `state jsonb not null`, `updated_at timestamptz default now()`.
- RLS: user can select/insert/update only their own row.
- Client: `src/lib/supabase.ts` creates client only when env vars exist.
- Sync rule (simple, safe for single-device usage):
  - On sign-in: fetch remote row. If remote exists -> hydrate local state from it. If not, but local has meaningful data/profile -> push local to remote. Else keep local.
  - On local state changes while signed in: debounce-save (e.g. 800ms) upsert to Supabase.
  - On sign-out: keep local data (do not wipe) and return to local mode.
- Conflict strategy: last-write-wins by latest save (documented). No realtime/multi-device merge in v1.

### 4) Profile UI
- Add an Account section: shows signed-out (buttons to sign in) or signed-in email + Sign out + sync status note. Works when Supabase not configured (shows "Cloud sync not configured").

### 5) Routing / gating
- No router library. Gate in `App.tsx`: if signed-in-loading -> splash; else if no profile and not in local-mode and no active auth session deciding onboarding -> WelcomeScreen; else existing onboarding/app.

### 6) Error handling / security
- Never expose service-role key; only anon key in client env (`.env.example` documents this).
- Handle missing env, network errors, auth errors with inline messages; app never blocks local use.
- Keep `.env` ignored (already).

### 7) Testing / verification
- Unit tests for: welcome gating logic, supabase client "not configured" guard, and state-sync decision (remote wins when present; local pushed when remote empty). Keep existing tests passing.
- Manual: `npm run build`, `npm test`, PWA manifest/SW present in build, welcome -> local onboarding path.

## Out of scope (v1)
- Social OAuth, password reset flow UI, email templates customization.
- Realtime multi-device sync / conflict resolution UI.
- Migrating existing localStorage history into a normalized relational schema (we store the app state JSON).

## Files expected to change/add
- `vite.config.ts`, `package.json` (deps: `vite-plugin-pwa`, `@supabase/supabase-js`)
- `index.html`, `public/manifest.webmanifest`, `public/icons/*`, apple-touch icon
- `src/main.tsx` (SW register), `src/App.tsx` (gating), `src/components/WelcomeScreen.tsx`, `src/components/ProfileScreen.tsx` (account section)
- `src/lib/supabase.ts`, `src/storage/*` (sync helpers) or small `src/sync/*`
- `src/styles/app.css` (welcome/auth/install UI)
- `supabase/schema.sql`, `.env.example`, `README.md`
- tests under `src/**/__tests__`
