import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Cloud, Download, Eye, EyeOff, LogIn, LogOut, Mail, Plus, Save, Scale, TrendingDown, Upload, UserPlus, UserRound, X } from 'lucide-react';
import {
  ALLERGY_OPTIONS,
  DIET_OPTIONS,
  EXERCISE_OPTIONS,
  GENDER_OPTIONS,
  GOAL_PACE_OPTIONS,
  WORK_ACTIVITY_OPTIONS,
} from '../data/profileOptions';
import { validateProfile } from '../engine/calorieCalculator';
import type { DayCalorieSummary } from '../engine/foodLog';
import { parseDateKey } from '../storage/appStorage';
import { InstallAppButton } from './InstallAppButton';
import { Select } from './Select';
import { WeightTrendChart } from './WeightTrendChart';
import type {
  Allergy,
  NutritionPlan,
  UserProfile,
  WeightLogEntry,
} from '../types/nutrition';

interface ProfileScreenProps {
  profile: UserProfile;
  nutritionPlan: NutritionPlan;
  recentDays: DayCalorieSummary[];
  weightHistory: WeightLogEntry[];
  accountEmail: string | null;
  authConfigured: boolean;
  syncStatus: string | null;
  authBusy: boolean;
  authError: string | null;
  authNotice: string | null;
  onSignIn: (email: string, password: string) => Promise<void> | void;
  onSignUp: (email: string, password: string) => Promise<void> | void;
  onSignOut: () => void;
  onSaveProfile: (updated: UserProfile) => void;
  onLogWeight: (weightKg: number) => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonText: string) => void;
}


function InlineAuthForm({
  authBusy,
  authError,
  authNotice,
  onSignIn,
  onSignUp,
}: {
  authBusy: boolean;
  authError: string | null;
  authNotice: string | null;
  onSignIn: (email: string, password: string) => Promise<void> | void;
  onSignUp: (email: string, password: string) => Promise<void> | void;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    if (mode === 'signin') await onSignIn(email.trim(), password);
    else await onSignUp(email.trim(), password);
  };

  return (
    <form className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={submit}>
      <div className="segmented">
        <button type="button" className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>Sign in</button>
        <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Create account</button>
      </div>
      {authError && <div className="error-box">{authError}</div>}
      {authNotice && <div className="field-hint" style={{ color: 'var(--primary-dark)' }}>{authNotice}</div>}
      <div className="search-box">
        <Mail size={16} />
        <input className="input" type="email" placeholder="Email" aria-label="Account email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={authBusy} />
      </div>
      <div className="password-box">
        <input
          className="input"
          type={showPassword ? 'text' : 'password'}
          placeholder="Password (min 6 chars)"
          aria-label="Account password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={authBusy}
        />
        <button
          type="button"
          className="password-toggle-btn"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((v) => !v)}
          disabled={authBusy}
        >
          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <button type="submit" className="btn btn-primary" disabled={authBusy || !email.trim() || password.length < 6}>
        {mode === 'signin' ? <LogIn size={16} /> : <UserPlus size={16} />}
        {authBusy ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
      </button>
    </form>
  );
}
export function ProfileScreen({
  profile,
  nutritionPlan,
  recentDays,
  weightHistory,
  accountEmail,
  authConfigured,
  syncStatus,
  authBusy,
  authError,
  authNotice,
  onSignIn,
  onSignUp,
  onSignOut,
  onSaveProfile,
  onLogWeight,
  onExportBackup,
  onImportBackup,
}: ProfileScreenProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [customAllergyInput, setCustomAllergyInput] = useState('');
  const [weightInput, setWeightInput] = useState(String(profile.currentWeightKg));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(profile);
    setWeightInput(String(profile.currentWeightKg));
  }, [profile]);

  const kgToGoal = Number(
    (profile.currentWeightKg - profile.targetWeightKg).toFixed(1)
  );

  const toggleAllergy = (allergy: Allergy) => {
    setDraft((prev) => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter((item) => item !== allergy)
        : [...prev.allergies, allergy],
    }));
  };

  const addCustomAllergy = () => {
    const cleaned = customAllergyInput.trim();
    if (!cleaned) return;
    if (
      !draft.customAllergies.some(
        (item) => item.toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setDraft((prev) => ({
        ...prev,
        customAllergies: [...prev.customAllergies, cleaned],
      }));
    }
    setCustomAllergyInput('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const errors = validateProfile(draft);
    if (errors.length > 0) {
      setErrorMsg(errors[0]);
      return;
    }
    onSaveProfile({
      ...draft,
      name: draft.name.trim() || 'Friend',
    });
  };

  const handleWeightCheckIn = () => {
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 300) {
      setErrorMsg('Weight must be between 30 kg and 300 kg.');
      return;
    }
    setErrorMsg(null);
    setDraft((prev) => ({ ...prev, currentWeightKg: val }));
    onLogWeight(val);
  };

  const maxChartCalories = Math.max(
    nutritionPlan.calories * 1.15,
    ...recentDays.map((d) => d.calories),
    1
  );

  return (
    <>
      <div className="screen-header">
        <div>
          <h1 className="screen-title">Profile &amp; Progress</h1>
          <p className="screen-subtitle">
            Keep your measurements updated for accurate targets
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="profile-col-summary">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-heading" style={{ margin: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <UserRound size={17} color="var(--primary)" />
            Account &amp; Sync
          </span>
          {accountEmail ? <span className="badge badge-primary">Signed in</span> : <span className="badge">Local only</span>}
        </div>

        {accountEmail ? (
          <>
            <div className="card-subtle" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Cloud size={18} color="var(--primary)" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', overflowWrap: 'anywhere' }}>{accountEmail}</div>
                <div className="field-hint">{syncStatus || 'Cloud sync is enabled for this account.'}</div>
              </div>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onSignOut}>
              <LogOut size={16} />
              Sign out
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Not signed in</div>
              <div className="field-hint">
                {authConfigured
                  ? 'Sign in to sync your data across devices. Your local data stays on this device until you choose to sign in.'
                  : 'Cloud sync not configured. Add Supabase keys to enable sign-in. Your data is saved on this device.'}
              </div>
            </div>
            {authConfigured && <InlineAuthForm authBusy={authBusy} authError={authError} authNotice={authNotice} onSignIn={onSignIn} onSignUp={onSignUp} />}
          </div>
        )}

        <InstallAppButton />

        {(onExportBackup || onImportBackup) && (
          <div className="input-row">
            {onExportBackup && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onExportBackup}
              >
                <Download size={15} />
                Export Backup
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    onImportBackup(text);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Upload size={15} />
                  Import Backup
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Weight goal summary & quick check-in */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-heading" style={{ margin: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <TrendingDown size={17} color="var(--primary)" />
            Weight Goal
          </span>
          {nutritionPlan.estimatedWeeksToGoal && (
            <span className="badge badge-primary">
              ~{nutritionPlan.estimatedWeeksToGoal} wks est.
            </span>
          )}
        </div>

        <div className="input-row-3">
          <div className="card-subtle">
            <div className="field-hint">Current</div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
              {profile.currentWeightKg} kg
            </div>
          </div>
          <div className="card-subtle">
            <div className="field-hint">Target</div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '1.1rem',
                color: 'var(--primary-dark)',
              }}
            >
              {profile.targetWeightKg} kg
            </div>
          </div>
          <div className="card-subtle">
            <div className="field-hint">
              {kgToGoal >= 0 ? 'To lose' : 'To gain'}
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
              {Math.abs(kgToGoal)} kg
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            className="input"
            type="number"
            step="0.1"
            aria-label="Log current weight kg"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleWeightCheckIn}
            style={{ whiteSpace: 'nowrap' }}
          >
            <Scale size={16} />
            Check-In
          </button>
        </div>

        <WeightTrendChart
          entries={weightHistory}
          targetWeightKg={profile.targetWeightKg}
        />

        {weightHistory.length > 0 && (
          <div className="field-hint">
            Latest weigh-ins:{' '}
            {weightHistory
              .slice(-4)
              .map((entry) => `${entry.dateKey.slice(5)}: ${entry.weightKg}kg`)
              .join(' · ')}
          </div>
        )}
      </div>

      {/* 7-day calorie history */}
      <div className="card">
        <div className="section-heading" style={{ marginBottom: showHistory ? 4 : 0 }}>
          <button
            type="button"
            className="collapse-toggle"
            onClick={() => setShowHistory((v) => !v)}
            aria-expanded={showHistory}
            aria-controls="history-panel"
          >
            <span>Last 7 Days Calories</span>
            <ChevronDown size={16} className={`collapse-chevron ${showHistory ? 'open' : ''}`} />
          </button>
          <span className="field-hint">Goal: {nutritionPlan.calories}</span>
        </div>
        {showHistory && (
          <div id="history-panel" className="history-bars">
            {recentDays.map((day) => {
              const pct = Math.min(
                100,
                Math.round((day.calories / maxChartCalories) * 100)
              );
              const over = day.calories > day.targetCalories * 1.05;
              const dayName = parseDateKey(day.dateKey).toLocaleDateString(
                undefined,
                { weekday: 'narrow' }
              );
              return (
                <div key={day.dateKey} className="history-col">
                  <span className="history-kcal-label">
                    {day.calories > 0 ? day.calories : '–'}
                  </span>
                  <div className="history-bar-wrap">
                    <div
                      className="history-bar-fill"
                      style={{
                        height: `${pct}%`,
                        background: over ? 'var(--danger)' : 'var(--primary)',
                      }}
                    />
                  </div>
                  <span className="history-day-label">{dayName}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Calorie Math Breakdown */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: showFormula ? 8 : 0 }}>
        <div className="section-heading" style={{ margin: 0 }}>
          <button
            type="button"
            className="collapse-toggle"
            onClick={() => setShowFormula((v) => !v)}
            aria-expanded={showFormula}
            aria-controls="formula-panel"
          >
            <span>Daily Calorie Formula</span>
            <ChevronDown size={16} className={`collapse-chevron ${showFormula ? 'open' : ''}`} />
          </button>
          <span className="field-hint">{nutritionPlan.calories} kcal target</span>
        </div>
        {showFormula && (
          <div id="formula-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            <div className="stat-line">
              <span className="stat-line-label">Resting burn (BMR)</span>
              <span className="stat-line-value">{nutritionPlan.bmr} kcal</span>
            </div>
            <div className="stat-line">
              <span className="stat-line-label">Total daily burn (TDEE)</span>
              <span className="stat-line-value">{nutritionPlan.tdee} kcal</span>
            </div>
            <div className="stat-line">
              <span className="stat-line-label">Target daily intake</span>
              <span
                className="stat-line-value"
                style={{ color: 'var(--primary-dark)' }}
              >
                {nutritionPlan.calories} kcal
              </span>
            </div>
            {nutritionPlan.safetyFloorApplied && (
              <div className="badge badge-warn" style={{ borderRadius: 10, padding: '6px 10px' }}>
                Minimum safe daily intake floor applied for healthy weight loss.
              </div>
            )}
          </div>
        )}
      </div>
        </div>

      {/* Editable Profile Form */}
      <form
        className="card profile-col-form"
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        onSubmit={handleSave}
      >
        <div className="section-heading" style={{ margin: 0 }}>
          Edit Your Profile
        </div>

        {errorMsg && <div className="error-box">{errorMsg}</div>}

        <div className="input-row">
          <div className="field-group">
            <label className="field-label" htmlFor="prof-name">
              Name
            </label>
            <input
              id="prof-name"
              className="input"
              value={draft.name}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, name: e.target.value }))
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="prof-age">
              Age
            </label>
            <input
              id="prof-age"
              className="input"
              type="number"
              value={draft.age}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, age: Number(e.target.value) }))
              }
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="prof-gender">
            Gender
          </label>
          <Select
            id="prof-gender"
            value={draft.gender}
            onChange={(val) =>
              setDraft((prev) => ({
                ...prev,
                gender: val as UserProfile['gender'],
              }))
            }
            options={GENDER_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
        </div>

        <div className="input-row-3">
          <div className="field-group">
            <label className="field-label" htmlFor="prof-height">
              Height (cm)
            </label>
            <input
              id="prof-height"
              className="input"
              type="number"
              value={draft.heightCm}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  heightCm: Number(e.target.value),
                }))
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="prof-weight">
              Weight (kg)
            </label>
            <input
              id="prof-weight"
              className="input"
              type="number"
              step="0.5"
              value={draft.currentWeightKg}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  currentWeightKg: Number(e.target.value),
                }))
              }
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="prof-target">
              Target (kg)
            </label>
            <input
              id="prof-target"
              className="input"
              type="number"
              step="0.5"
              value={draft.targetWeightKg}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  targetWeightKg: Number(e.target.value),
                }))
              }
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="prof-work">
            Work activity
          </label>
          <Select
            id="prof-work"
            value={draft.workActivity}
            onChange={(val) =>
              setDraft((prev) => ({
                ...prev,
                workActivity: val as UserProfile['workActivity'],
              }))
            }
            options={WORK_ACTIVITY_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
              description: o.desc,
            }))}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="prof-exercise">
            Exercise frequency
          </label>
          <Select
            id="prof-exercise"
            value={draft.exerciseLevel}
            onChange={(val) =>
              setDraft((prev) => ({
                ...prev,
                exerciseLevel: val as UserProfile['exerciseLevel'],
              }))
            }
            options={EXERCISE_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
              description: o.desc,
            }))}
          />
        </div>

        <div className="input-row">
          <div className="field-group">
            <label className="field-label" htmlFor="prof-pace">
              Goal pace
            </label>
            <Select
              id="prof-pace"
              value={draft.goalPace}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  goalPace: val as UserProfile['goalPace'],
                }))
              }
              options={GOAL_PACE_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
                description: o.desc,
              }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="prof-diet">
              Diet style
            </label>
            <Select
              id="prof-diet"
              value={draft.dietPreference}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  dietPreference: val as UserProfile['dietPreference'],
                }))
              }
              options={DIET_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
                description: o.desc,
              }))}
            />
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Allergies</span>
          <div className="chip-grid">
            {ALLERGY_OPTIONS.map((option) => {
              const active = draft.allergies.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`chip ${active ? 'active' : ''}`}
                  onClick={() => toggleAllergy(option.value)}
                >
                  {active && <Check size={13} />}
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="prof-custom-allergy">
            Custom allergies
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="prof-custom-allergy"
              className="input"
              placeholder="Add ingredient to avoid..."
              value={customAllergyInput}
              onChange={(e) => setCustomAllergyInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addCustomAllergy}
              aria-label="Add custom allergy"
            >
              <Plus size={18} />
            </button>
          </div>
          {draft.customAllergies.length > 0 && (
            <div className="chip-grid" style={{ marginTop: 6 }}>
              {draft.customAllergies.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="chip active"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      customAllergies: prev.customAllergies.filter(
                        (a) => a !== item
                      ),
                    }))
                  }
                >
                  {item}
                  <X size={13} />
                </button>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-block">
          <Save size={17} />
          Save Profile &amp; Refresh Plan
        </button>
      </form>
      </div>
    </>
  );
}
