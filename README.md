# TrimPlate

TrimPlate is a mobile-first meal planner and calorie tracker (React + Vite + TypeScript). It works offline as a PWA and can optionally sync to Supabase when you sign in.

## What it does

- Personalized daily calorie target (BMR/TDEE/goal pace)
- Daily meal plan suggestions (allergy-aware) + swap/shuffle
- Food logging (catalog + custom + nutrition-label scan via OCR)
- Weight check-ins and 7-day calorie history
- Works on-device (local storage) by default
- Optional account sign-in + cloud sync (Supabase)
- Installable PWA (offline app shell)

## Run locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

## Build / test

```bash
npm test
npm run build
npm run preview
```

## PWA

- The app ships a web manifest and a service worker (via `vite-plugin-pwa`).
- After a production build/deploy, supported browsers can install it ("Install app" on the Profile screen, or the browser install UI).
- Data is stored locally on the device unless you sign in.

## Optional: Supabase sign-in + cloud sync

The app works fully without Supabase. To enable sign-in/sync:

1. Create a Supabase project.
2. In the Supabase SQL editor, run `supabase/schema.sql` (creates the `user_state` table + RLS policies).
3. In Authentication settings, enable Email/Password sign-in (and decide whether email confirmation is required).
4. Copy `.env.example` to `.env.local` and set:

```bash
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

5. Restart the dev server.

For Vercel, add the same two env vars in Project Settings -> Environment Variables, then redeploy.

**Security note:** only use the anon/public key in the client. Never put a service-role key in `.env` or Vercel env vars for this app.

## Android (Capacitor)

```bash
npm run cap:sync
npm run cap:android
```

Build a debug APK (Windows, requires Android SDK + JDK):

```powershell
cd android
.\gradlew.bat assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`
