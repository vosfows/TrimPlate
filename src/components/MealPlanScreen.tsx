import { useState } from 'react';
import { Check, ChevronDown, Clock, RefreshCw, ShieldCheck, Shuffle, Utensils } from 'lucide-react';
import { formatAllergyLabel, MEAL_SLOT_META } from '../data/profileOptions';
import type {
  DailyMealPlan,
  DailyTotals,
  MealSlot,
  NutritionPlan,
  PlannedMeal,
  UserProfile,
} from '../types/nutrition';

interface MealPlanScreenProps {
  profile: UserProfile;
  nutritionPlan: NutritionPlan;
  mealPlan: DailyMealPlan;
  dailyTotals: DailyTotals;
  onShufflePlan: () => void;
  onSwapMeal: (slot: MealSlot) => void;
  onLogPlannedMeal: (planned: PlannedMeal) => void;
}

export function MealPlanScreen({
  profile,
  nutritionPlan,
  mealPlan,
  dailyTotals,
  onShufflePlan,
  onSwapMeal,
  onLogPlannedMeal,
}: MealPlanScreenProps) {
  const [openSlots, setOpenSlots] = useState<Record<MealSlot, boolean>>({
    breakfast: true,
    lunch: false,
    dinner: false,
    snack: false,
  });

  const allergyLabels = [
    ...profile.allergies.map(formatAllergyLabel),
    ...profile.customAllergies,
  ];

  const loggedMealIds = new Set(
    Object.values(dailyTotals.bySlot).flatMap((slot) =>
      slot.items
        .map((item) => item.sourceMealId)
        .filter((id): id is string => Boolean(id))
    )
  );

  return (
    <>
      <div className="screen-header">
        <div>
          <h1 className="screen-title">Today&apos;s Meal Plan</h1>
          <p className="screen-subtitle">
            Tailored for your {nutritionPlan.calories} kcal daily goal
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onShufflePlan}
        >
          <Shuffle size={15} />
          Shuffle Day
        </button>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="stat-line">
          <span className="stat-line-label">Planned day total</span>
          <span className="stat-line-value" style={{ color: 'var(--primary-dark)' }}>
            {mealPlan.totalCalories} kcal
          </span>
        </div>
        <div className="meal-meta-row">
          <span>Protein {mealPlan.totalProteinG}g</span>
          <span>Carbs {mealPlan.totalCarbsG}g</span>
          <span>Fat {mealPlan.totalFatG}g</span>
        </div>

        {allergyLabels.length > 0 && (
          <div className="badge badge-primary" style={{ alignSelf: 'flex-start' }}>
            <ShieldCheck size={14} />
            Avoiding: {allergyLabels.join(', ')}
          </div>
        )}

        {mealPlan.fallbackNotice && (
          <div className="badge badge-warn" style={{ borderRadius: 12, padding: '8px 10px' }}>
            {mealPlan.fallbackNotice}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {mealPlan.slots.map((slot) => {
          const planned = mealPlan.meals[slot];
          if (!planned) return null;
          const isLogged = loggedMealIds.has(planned.template.id);
          const meta = MEAL_SLOT_META[slot];

          return (
            <div
              key={slot}
              className="card meal-card"
              data-testid={`planned-meal-${slot}`}
            >
              <div className="meal-card-top">
                <div>
                  <span className="meal-slot-tag">
                    {meta.emoji} {meta.label}
                  </span>
                  <h2 className="meal-name">{planned.template.name}</h2>
                </div>
                <div
                  className="meal-kcal-pill"
                  data-testid="planned-meal-calories"
                >
                  {planned.calories} kcal
                </div>
              </div>

              <div className="meal-meta-row">
                <span>
                  <Utensils size={13} style={{ verticalAlign: '-2px' }} />{' '}
                  {planned.servings}× ({planned.template.servingDesc})
                </span>
                <span>
                  <Clock size={13} style={{ verticalAlign: '-2px' }} />{' '}
                  {planned.template.prepMinutes} min
                </span>
              </div>

              <div className="meal-meta-row" style={{ fontWeight: 600 }}>
                <span style={{ color: 'var(--accent-protein)' }}>
                  P {planned.proteinG}g
                </span>
                <span style={{ color: 'var(--accent-carbs)' }}>
                  C {planned.carbsG}g
                </span>
                <span style={{ color: 'var(--accent-fat)' }}>
                  F {planned.fatG}g
                </span>
              </div>

              <div className="card-subtle" style={{ padding: 0, overflow: 'hidden' }}>
                <button
                  type="button"
                  className="collapse-toggle"
                  style={{ width: '100%', padding: '10px 12px' }}
                  onClick={() =>
                    setOpenSlots((prev) => ({ ...prev, [slot]: !prev[slot] }))
                  }
                  aria-expanded={!!openSlots[slot]}
                  aria-controls={`meal-details-${slot}`}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                    {openSlots[slot] ? 'Hide details' : 'Show ingredients & steps'}
                  </span>
                  <ChevronDown size={16} className={`collapse-chevron ${openSlots[slot] ? 'open' : ''}`} />
                </button>
                {openSlots[slot] && (
                  <div id={`meal-details-${slot}`} style={{ padding: '0 12px 12px', fontSize: '0.82rem', lineHeight: 1.45 }}>
                    <div>
                      <strong>Ingredients:</strong>{' '}
                      {planned.template.ingredients.join(', ')}
                    </div>
                    <div style={{ marginTop: 6, color: 'var(--text-muted)' }}>
                      {planned.template.instructions}
                    </div>
                  </div>
                )}
              </div>

              <div className="meal-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onSwapMeal(slot)}
                >
                  <RefreshCw size={15} />
                  Swap
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${isLogged ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => onLogPlannedMeal(planned)}
                >
                  <Check size={15} />
                  {isLogged ? 'Logged — Add Again' : 'I Ate This'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
