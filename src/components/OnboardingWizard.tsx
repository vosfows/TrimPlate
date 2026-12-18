import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, X } from 'lucide-react';
import {
  ALLERGY_OPTIONS,
  DIET_OPTIONS,
  EXERCISE_OPTIONS,
  GENDER_OPTIONS,
  GOAL_PACE_OPTIONS,
  WORK_ACTIVITY_OPTIONS,
} from '../data/profileOptions';
import {
  calculateNutritionPlan,
  validateProfile,
} from '../engine/calorieCalculator';
import type { Allergy, UserProfile } from '../types/nutrition';

interface OnboardingWizardProps {
  onComplete: (profile: UserProfile) => void;
}

const DEFAULT_DRAFT: UserProfile = {
  name: '',
  age: 28,
  gender: 'male',
  heightCm: 172,
  currentWeightKg: 78,
  targetWeightKg: 70,
  workActivity: 'sedentary',
  exerciseLevel: 'light',
  allergies: [],
  customAllergies: [],
  dietPreference: 'none',
  goalPace: 'steady',
  mealsPerDay: 4,
};

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<UserProfile>(DEFAULT_DRAFT);
  const [customAllergyInput, setCustomAllergyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewPlan = useMemo(() => calculateNutritionPlan(draft), [draft]);

  const toggleAllergy = (allergy: Allergy) => {
    setDraft((prev) => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter((a) => a !== allergy)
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

  const removeCustomAllergy = (item: string) => {
    setDraft((prev) => ({
      ...prev,
      customAllergies: prev.customAllergies.filter((entry) => entry !== item),
    }));
  };

  const handleNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!Number.isFinite(draft.age) || draft.age < 13 || draft.age > 100) {
        setErrorMsg('Please enter an age between 13 and 100.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const errors = validateProfile(draft);
      if (errors.length > 0) {
        setErrorMsg(errors[0]);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
    }
  };

  const handleFinish = () => {
    const errors = validateProfile(draft);
    if (errors.length > 0) {
      setErrorMsg(errors[0]);
      return;
    }
    onComplete({
      ...draft,
      name: draft.name.trim() || 'Friend',
    });
  };

  return (
    <div className="onboarding-shell">
      <div className="progress-dots" aria-label={`Step ${step} of 4`}>
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className={`progress-segment ${index <= step ? 'filled' : ''}`}
          />
        ))}
      </div>

      <div>
        <span className="badge badge-primary">
          <Sparkles size={14} /> Step {step} of 4
        </span>
        <h1 className="screen-title" style={{ marginTop: 10 }}>
          {step === 1 && 'Welcome to TrimPlate'}
          {step === 2 && 'Your Body & Target Weight'}
          {step === 3 && 'Work & Exercise Routine'}
          {step === 4 && 'Allergies & Meal Style'}
        </h1>
        <p className="screen-subtitle">
          {step === 1 &&
            'Tell us a few quick details so we can calculate your daily calorie budget and meal plan.'}
          {step === 2 &&
            'We use your measurements and goal weight to build a safe, realistic calorie target.'}
          {step === 3 &&
            'Both your job and weekly workouts shape how many calories you burn each day.'}
          {step === 4 &&
            'Select any food allergies or diet preferences so every planned meal stays safe for you.'}
        </p>
      </div>

      {errorMsg && <div className="error-box">{errorMsg}</div>}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {step === 1 && (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="onb-name">
                Your name
              </label>
              <input
                id="onb-name"
                className="input"
                type="text"
                placeholder="e.g. Alex"
                value={draft.name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="onb-age">
                Age (years)
              </label>
              <input
                id="onb-age"
                className="input"
                type="number"
                min={13}
                max={100}
                value={draft.age}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    age: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="field-group">
              <span className="field-label">Gender</span>
              <div className="chip-grid">
                {GENDER_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`chip ${draft.gender === option.value ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, gender: option.value }))
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="onb-height">
                Height (cm)
              </label>
              <input
                id="onb-height"
                className="input"
                type="number"
                min={100}
                max={250}
                value={draft.heightCm}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    heightCm: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="input-row">
              <div className="field-group">
                <label className="field-label" htmlFor="onb-weight">
                  Current weight (kg)
                </label>
                <input
                  id="onb-weight"
                  className="input"
                  type="number"
                  step="0.5"
                  min={30}
                  max={300}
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
                <label className="field-label" htmlFor="onb-target">
                  Target weight (kg)
                </label>
                <input
                  id="onb-target"
                  className="input"
                  type="number"
                  step="0.5"
                  min={30}
                  max={300}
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
              <span className="field-label">Weight-loss pace</span>
              <div className="option-stack">
                {GOAL_PACE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`option-card ${draft.goalPace === option.value ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, goalPace: option.value }))
                    }
                  >
                    <span className="option-card-title">{option.label}</span>
                    <span className="option-card-desc">{option.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="card-subtle">
              <div className="stat-line">
                <span className="stat-line-label">Estimated daily target</span>
                <span className="stat-line-value" style={{ color: 'var(--primary-dark)' }}>
                  {previewPlan.calories} kcal / day
                </span>
              </div>
              {previewPlan.estimatedWeeksToGoal && (
                <div className="field-hint" style={{ marginTop: 4 }}>
                  Estimated ~{previewPlan.estimatedWeeksToGoal} weeks to reach{' '}
                  {draft.targetWeightKg} kg
                </div>
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="field-group">
              <span className="field-label">What is your typical workday like?</span>
              <div className="option-stack">
                {WORK_ACTIVITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`option-card ${draft.workActivity === option.value ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        workActivity: option.value,
                      }))
                    }
                  >
                    <span className="option-card-title">{option.label}</span>
                    <span className="option-card-desc">{option.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">How often do you exercise?</span>
              <div className="option-stack">
                {EXERCISE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`option-card ${draft.exerciseLevel === option.value ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        exerciseLevel: option.value,
                      }))
                    }
                  >
                    <span className="option-card-title">{option.label}</span>
                    <span className="option-card-desc">{option.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="field-group">
              <span className="field-label">Any food allergies? (Tap all that apply)</span>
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
                      {active && <Check size={14} />}
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="onb-custom-allergy">
                Other ingredient to avoid (optional)
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="onb-custom-allergy"
                  className="input"
                  type="text"
                  placeholder="e.g. avocado, mushroom, kiwi"
                  value={customAllergyInput}
                  onChange={(e) => setCustomAllergyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomAllergy();
                    }
                  }}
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
                      onClick={() => removeCustomAllergy(item)}
                    >
                      {item}
                      <X size={13} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="field-group">
              <span className="field-label">Diet style</span>
              <div className="chip-grid">
                {DIET_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`chip ${draft.dietPreference === option.value ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        dietPreference: option.value,
                      }))
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Daily meal structure</span>
              <div className="segmented">
                <button
                  type="button"
                  className={draft.mealsPerDay === 4 ? 'active' : ''}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, mealsPerDay: 4 }))
                  }
                >
                  3 Meals + Snack
                </button>
                <button
                  type="button"
                  className={draft.mealsPerDay === 3 ? 'active' : ''}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, mealsPerDay: 3 }))
                  }
                >
                  3 Meals Only
                </button>
              </div>
            </div>

            <div className="card-subtle">
              <div className="stat-line">
                <span className="stat-line-label">Your daily budget</span>
                <span className="stat-line-value" style={{ color: 'var(--primary-dark)' }}>
                  {previewPlan.calories} kcal
                </span>
              </div>
              <div className="field-hint" style={{ marginTop: 4 }}>
                Protein {previewPlan.proteinG}g · Carbs {previewPlan.carbsG}g · Fat{' '}
                {previewPlan.fatG}g
              </div>
            </div>
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
        {step > 1 && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setErrorMsg(null);
              setStep((s) => s - 1);
            }}
          >
            <ArrowLeft size={18} />
            Back
          </button>
        )}
        {step < 4 ? (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={handleNext}
          >
            Next
            <ArrowRight size={18} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={handleFinish}
          >
            <Check size={18} />
            Create My Plan
          </button>
        )}
      </div>
    </div>
  );
}
