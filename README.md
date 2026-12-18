# TrimPlate — Weight-Loss Meal Planner & Calorie Tracker (Android)

TrimPlate is a personal Android weight-loss app built with **React, TypeScript, Vite, and Capacitor**.

## Features

- **Personalized Profile & Calorie Engine**: Captures age, gender, height, current weight, target weight, work activity level, exercise frequency, food allergies (including custom ingredients), diet style, and weight-loss pace. Computes BMR (Mifflin-St Jeor), TDEE, safe calorie deficit (with minimum daily safety floors), macro targets, and estimated weeks to your target weight.
- **Allergy-Safe Daily Meal Plan**: Generates a balanced daily meal plan (Breakfast, Lunch, Dinner, and optional Snack) scaled to match your calorie target while strictly excluding all selected and custom allergies. Swap individual meals, shuffle the whole day, or tap **I Ate This** to log a meal straight into your daily calorie count.
- **Fast Food Logging & Automatic Daily Totals**: Search 60+ built-in everyday foods & drinks with serving multipliers, or add any custom food/meal (saved to **My Foods** for faster reuse). Automatically computes total daily calories, remaining/over-budget calories, macros, slot subtotals, and a 7-day calorie history.
- **Offline-First Local Storage**: All profile settings, daily logs, custom foods, weight check-ins, and water intake persist locally on your device.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` on your PC, or open the Network URL printed by Vite on your Android phone over Wi-Fi and tap **Add to Home screen** in Chrome to use it immediately like an installed app.

## Building an Android APK

The native Android project is already generated in `android/`.

1. Install **Android Studio** (includes the Android SDK and Gradle toolchain).
2. Whenever you edit the app, rebuild and sync web assets into the Android project:
   ```bash
   npm run cap:sync
   ```
3. Open the `android/` folder in Android Studio, connect your Android phone (or launch an emulator), and click **Run** or **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Scripts

- `npm run dev` — Start local development server (accessible on local Wi-Fi via `--host`)
- `npm test` — Run the Vitest unit & UI integration test suite
- `npm run build` — Type-check with TypeScript and build production assets to `dist/`
- `npm run cap:sync` — Build production assets and sync them into `android/`
