import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Droplets,
  Minus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { MEAL_SLOT_META } from '../data/profileOptions';
import { parseDateKey } from '../storage/appStorage';
import type {
  DailyMealPlan,
  DailyProgress,
  DailyTotals,
  MealSlot,
  NutritionPlan,
  PlannedMeal,
  UserProfile,
} from '../types/nutrition';
import { CalorieRing } from './CalorieRing';

interface TodayScreenProps {
  profile: UserProfile;
  nutritionPlan: NutritionPlan;
  dateKey: string;
  todayKey: string;
  onShiftDate: (delta: number) => void;
  onJumpToday: () => void;
  dailyTotals: DailyTotals;
  dailyProgress: DailyProgress;
  mealPlan: DailyMealPlan;
  waterGlasses: number;
  onAdjustWater: (delta: number) => void;
  onLogPlannedMeal: (planned: PlannedMeal) => void;
  onUpdateLogEntry: (
    id: string,
    updates: { quantity: number; mealSlot: MealSlot }
  ) => void;
  onDeleteLogEntry: (id: string) => void;
  hasYesterdayLogs: boolean;
  onCopyYesterday: () => void;
  onOpenLogFood: (slot?: MealSlot) => void;
  onOpenMealPlan: () => void;
}

const SLOTS_ORDER: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function formatHumanDate(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) {
    return 'Today';
  }
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function TodayScreen({
  profile,
  nutritionPlan,
  dateKey,
  todayKey,
  onShiftDate,
  onJumpToday,
  dailyTotals,
  dailyProgress,
  mealPlan,
  waterGlasses,
  onAdjustWater,
  onLogPlannedMeal,
  onUpdateLogEntry,
  onDeleteLogEntry,
  hasYesterdayLogs,
  onCopyYesterday,
  onOpenLogFood,
  onOpenMealPlan,
}: TodayScreenProps) {
  const [planOpen, setPlanOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('1');
  const [editSlot, setEditSlot] = useState<MealSlot>('breakfast');
  const [openSlots, setOpenSlots] = useState<Record<MealSlot, boolean>>({
    breakfast: true,
    lunch: true,
    dinner: true,
    snack: false,
  });

  const startEdit = (entry: {
    id: string;
    quantity: number;
    mealSlot: MealSlot;
  }) => {
    setEditingId(entry.id);
    setEditQty(String(entry.quantity));
    setEditSlot(entry.mealSlot);
  };

  const commitEdit = (id: string) => {
    const parsed = Number(editQty);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onUpdateLogEntry(id, { quantity: parsed, mealSlot: editSlot });
    setEditingId(null);
  };

  const loggedMealIds = new Set(
    SLOTS_ORDER.flatMap((slot) =>
      dailyTotals.bySlot[slot].items
        .map((item) => item.sourceMealId)
        .filter((id): id is string => Boolean(id))
    )
  );

  const macroBarPct = (consumed: number, target: number) =>
    Math.min(100, Math.round((consumed / Math.max(1, target)) * 100));

  return (
    <>
      <div className="screen-header">
        <div>
          <h1 className="screen-title">Hi, {profile.name}</h1>
          <p className="screen-subtitle">
            {nutritionPlan.goalDirection === 'lose'
              ? `Target ${profile.targetWeightKg} kg · ${nutritionPlan.dailyDeficit} kcal daily deficit`
              : nutritionPlan.goalDirection === 'gain'
              ? `Target ${profile.targetWeightKg} kg · Lean surplus`
              : `Maintaining ${profile.targetWeightKg} kg`}
          </p>
        </div>
        {dateKey !== todayKey && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onJumpToday}
          >
            Today
          </button>
        )}
      </div>

      <div className="date-bar">
        <button
          type="button"
          className="date-nav-btn"
          aria-label="Previous day"
          onClick={() => onShiftDate(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <span className="date-label">{formatHumanDate(dateKey, todayKey)}</span>
        <button
          type="button"
          className="date-nav-btn"
          aria-label="Next day"
          onClick={() => onShiftDate(1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="today-grid">
        <div className="today-col-main">
          <div className="card calorie-hero">
        <div className="calorie-ring-row">
          <CalorieRing progress={dailyProgress} />

          <div className="calorie-stats">
            <div className="stat-line">
              <span className="stat-line-label">Daily goal</span>
              <span className="stat-line-value">
                {dailyProgress.targetCalories} kcal
              </span>
            </div>
            <div className="stat-line">
              <span className="stat-line-label">Eaten</span>
              <span className="stat-line-value">
                {dailyProgress.consumedCalories} kcal
              </span>
            </div>
            <div className="stat-line">
              <span className="stat-line-label">
                {dailyProgress.overByCalories > 0 ? 'Over by' : 'Remaining'}
              </span>
              <span
                className="stat-line-value"
                style={{
                  color:
                    dailyProgress.overByCalories > 0
                      ? 'var(--danger)'
                      : 'var(--primary-dark)',
                }}
              >
                {dailyProgress.overByCalories > 0
                  ? `+${dailyProgress.overByCalories} kcal`
                  : `${dailyProgress.remainingCalories} kcal`}
              </span>
            </div>
          </div>
        </div>

        <div className="macro-grid">
          <div className="macro-box">
            <div className="macro-label-row">
              <span>Protein</span>
              <span>
                {dailyTotals.proteinG}/{nutritionPlan.proteinG}g
              </span>
            </div>
            <div className="macro-bar-track">
              <div
                className="macro-bar-fill"
                style={{
                  width: `${macroBarPct(dailyTotals.proteinG, nutritionPlan.proteinG)}%`,
                  background: 'var(--accent-protein)',
                }}
              />
            </div>
          </div>

          <div className="macro-box">
            <div className="macro-label-row">
              <span>Carbs</span>
              <span>
                {dailyTotals.carbsG}/{nutritionPlan.carbsG}g
              </span>
            </div>
            <div className="macro-bar-track">
              <div
                className="macro-bar-fill"
                style={{
                  width: `${macroBarPct(dailyTotals.carbsG, nutritionPlan.carbsG)}%`,
                  background: 'var(--accent-carbs)',
                }}
              />
            </div>
          </div>

          <div className="macro-box">
            <div className="macro-label-row">
              <span>Fat</span>
              <span>
                {dailyTotals.fatG}/{nutritionPlan.fatG}g
              </span>
            </div>
            <div className="macro-bar-track">
              <div
                className="macro-bar-fill"
                style={{
                  width: `${macroBarPct(dailyTotals.fatG, nutritionPlan.fatG)}%`,
                  background: 'var(--accent-fat)',
                }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={() => onOpenLogFood()}
        >
          <Plus size={18} />
          Log Something You Ate
        </button>
      </div>

      {/* Quick water tracker */}
      <div className="card water-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: '#E0F2FE',
              color: '#0284C7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Droplets size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              Water Intake
            </div>
            <div className="field-hint">{waterGlasses} / 8 glasses today</div>
          </div>
        </div>
        <div className="water-controls">
          <button
            type="button"
            className="icon-btn"
            aria-label="Remove water glass"
            onClick={() => onAdjustWater(-1)}
          >
            <Minus size={16} />
          </button>
          <span style={{ fontWeight: 800, minWidth: 22, textAlign: 'center' }}>
            {waterGlasses}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Add water glass"
            onClick={() => onAdjustWater(1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Compact Meal Plan Quick-Check */}
      <div className="card">
        <div className="section-heading" style={{ marginBottom: planOpen ? 10 : 0 }}>
          <button
            type="button"
            className="collapse-toggle"
            onClick={() => setPlanOpen((v) => !v)}
            aria-expanded={planOpen}
            aria-controls="planned-meals-panel"
          >
            <span>Planned Meals</span>
            <ChevronDown size={16} className={`collapse-chevron ${planOpen ? 'open' : ''}`} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenMealPlan}
          >
            Full plan
          </button>
        </div>
        {planOpen && (
          <div id="planned-meals-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {mealPlan.slots.map((slot) => {
              const planned = mealPlan.meals[slot];
              if (!planned) return null;
              const logged = loggedMealIds.has(planned.template.id);
              return (
                <div
                  key={slot}
                  className="card-subtle"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="meal-slot-tag">
                      {MEAL_SLOT_META[slot].emoji} {MEAL_SLOT_META[slot].label}
                    </div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {planned.template.name}
                    </div>
                    <div className="field-hint">{planned.calories} kcal</div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${logged ? 'btn-outline' : 'btn-secondary'}`}
                    onClick={() => onLogPlannedMeal(planned)}
                  >
                    {logged ? <Check size={15} /> : <Plus size={15} />}
                    {logged ? 'Logged' : 'Log'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </div>

      {/* Logged Foods Breakdown */}
      <div className="today-col-log">
        <div className="section-heading">
          <span>What You Ate ({dailyTotals.itemCount} items)</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {hasYesterdayLogs && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onCopyYesterday}
                style={{ fontSize: '0.78rem', padding: '4px 8px' }}
              >
                <Copy size={13} />
                Copy Yesterday
              </button>
            )}
            <span style={{ fontSize: '0.85rem', color: 'var(--primary-dark)' }}>
              {dailyTotals.calories} kcal total
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {SLOTS_ORDER.map((slot) => {
            const group = dailyTotals.bySlot[slot];
            const isOpen = !!openSlots[slot];
            return (
              <div key={slot} className="card log-slot-card" style={{ padding: 12 }}>
                <div className="log-slot-header">
                  <button
                    type="button"
                    className="collapse-toggle"
                    style={{ flex: 1, minWidth: 0 }}
                    onClick={() =>
                      setOpenSlots((prev) => ({ ...prev, [slot]: !prev[slot] }))
                    }
                    aria-expanded={isOpen}
                    aria-controls={`log-slot-${slot}`}
                  >
                    <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                      {MEAL_SLOT_META[slot].emoji} {MEAL_SLOT_META[slot].label}
                      <span className="field-hint" style={{ marginLeft: 8, fontWeight: 700 }}>
                        {group.calories} kcal
                      </span>
                      <span className="field-hint" style={{ marginLeft: 6 }}>
                        ({group.items.length})
                      </span>
                    </span>
                    <ChevronDown size={16} className={`collapse-chevron ${isOpen ? 'open' : ''}`} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenLogFood(slot)}
                    style={{ flexShrink: 0, marginLeft: 8 }}
                  >
                    <Plus size={15} />
                    Add
                  </button>
                </div>

                {isOpen && (
                  <div id={`log-slot-${slot}`}>
                    {group.items.length === 0 ? (
                      <div className="field-hint" style={{ paddingTop: 4 }}>Nothing logged yet</div>
                    ) : (
                      <div>
                        {group.items.map((entry) => {
                          const isEditing = editingId === entry.id;
                          return (
                            <div key={entry.id} className="log-item-row" style={isEditing ? { flexDirection: 'column', alignItems: 'stretch' } : undefined}>
                              {isEditing ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{entry.name}</div>
                                  <div className="input-row">
                                    <input
                                      className="input"
                                      type="number"
                                      step="0.25"
                                      min="0.25"
                                      aria-label={`Edit servings for ${entry.name}`}
                                      value={editQty}
                                      onChange={(e) => setEditQty(e.target.value)}
                                    />
                                    <select
                                      className="input"
                                      aria-label={`Edit meal slot for ${entry.name}`}
                                      value={editSlot}
                                      onChange={(e) => setEditSlot(e.target.value as MealSlot)}
                                    >
                                      {SLOTS_ORDER.map((s) => (
                                        <option key={s} value={s}>
                                          {MEAL_SLOT_META[s].label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                    <button
                                      type="button"
                                      className="btn btn-outline btn-sm"
                                      onClick={() => setEditingId(null)}
                                    >
                                      <X size={14} />
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      onClick={() => commitEdit(entry.id)}
                                    >
                                      <Check size={14} />
                                      Save
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div style={{ minWidth: 0 }}>
                                    <div className="log-item-title">{entry.name}</div>
                                    <div className="log-item-sub">
                                      {entry.quantity}× {entry.servingLabel} · P{' '}
                                      {entry.proteinG}g · C {entry.carbsG}g · F{' '}
                                      {entry.fatG}g
                                    </div>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      flexShrink: 0,
                                    }}
                                  >
                                    <span style={{ fontWeight: 800, fontSize: '0.92rem', marginRight: 2 }}>
                                      {entry.calories} kcal
                                    </span>
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      aria-label={`Edit ${entry.name}`}
                                      onClick={() => startEdit(entry)}
                                    >
                                      <Pencil size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      aria-label={`Delete ${entry.name}`}
                                      onClick={() => onDeleteLogEntry(entry.id)}
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </>
  );
}
