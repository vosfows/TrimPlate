import { useMemo, useState } from 'react';
import { Check, Plus, Search, Sparkles } from 'lucide-react';
import { FOOD_CATALOG } from '../data/foods';
import { MEAL_SLOT_META } from '../data/profileOptions';
import { searchFoods } from '../engine/foodLog';
import type {
  FoodCatalogItem,
  FoodCategory,
  MealSlot,
} from '../types/nutrition';

interface LogFoodScreenProps {
  initialSlot: MealSlot;
  customFoods: FoodCatalogItem[];
  todayCalories: number;
  targetCalories: number;
  onLogCatalogFood: (
    food: FoodCatalogItem,
    mealSlot: MealSlot,
    quantity: number
  ) => void;
  onLogCustomFood: (payload: {
    name: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    quantity: number;
    servingLabel: string;
    mealSlot: MealSlot;
    saveToCatalog: boolean;
  }) => void;
}

const CATEGORIES: (FoodCategory | 'All')[] = [
  'All',
  'Custom',
  'Meals',
  'Protein',
  'Carbs & Grains',
  'Fruits & Veg',
  'Snacks',
  'Drinks',
];

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const QUICK_QUANTITIES = [0.5, 1, 1.5, 2];

export function LogFoodScreen({
  initialSlot,
  customFoods,
  todayCalories,
  targetCalories,
  onLogCatalogFood,
  onLogCustomFood,
}: LogFoodScreenProps) {
  const [mode, setMode] = useState<'search' | 'custom'>('search');
  const [mealSlot, setMealSlot] = useState<MealSlot>(initialSlot);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FoodCategory | 'All'>('All');
  const [selectedFood, setSelectedFood] = useState<FoodCatalogItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  // Custom food form state
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customServing, setCustomServing] = useState('1 serving');
  const [customQty, setCustomQty] = useState('1');
  const [saveCustom, setSaveCustom] = useState(true);
  const [customError, setCustomError] = useState<string | null>(null);

  const combinedCatalog = useMemo(
    () => [...customFoods, ...FOOD_CATALOG],
    [customFoods]
  );

  const results = useMemo(
    () => searchFoods(query, combinedCatalog, category),
    [query, combinedCatalog, category]
  );

  const handleAddSelected = () => {
    if (!selectedFood || !Number.isFinite(quantity) || quantity <= 0) {
      return;
    }
    onLogCatalogFood(selectedFood, mealSlot, quantity);
    setSelectedFood(null);
    setQuantity(1);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);

    const parsedCalories = Number(customCalories);
    const parsedQty = Number(customQty) || 1;

    if (!customName.trim()) {
      setCustomError('Please enter what you ate.');
      return;
    }
    if (!Number.isFinite(parsedCalories) || parsedCalories < 0 || customCalories.trim() === '') {
      setCustomError('Please enter valid calories (0 or higher).');
      return;
    }
    if (parsedQty <= 0) {
      setCustomError('Servings must be greater than 0.');
      return;
    }

    onLogCustomFood({
      name: customName.trim(),
      calories: parsedCalories,
      proteinG: Number(customProtein) || 0,
      carbsG: Number(customCarbs) || 0,
      fatG: Number(customFat) || 0,
      quantity: parsedQty,
      servingLabel: customServing.trim() || '1 serving',
      mealSlot,
      saveToCatalog: saveCustom,
    });

    setCustomName('');
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setCustomServing('1 serving');
    setCustomQty('1');
  };

  return (
    <>
      <div className="screen-header">
        <div>
          <h1 className="screen-title">Log Food</h1>
          <p className="screen-subtitle">
            Today: <strong>{todayCalories}</strong> / {targetCalories} kcal
          </p>
        </div>
      </div>

      <div className="segmented">
        <button
          type="button"
          className={mode === 'search' ? 'active' : ''}
          onClick={() => setMode('search')}
        >
          Search Foods
        </button>
        <button
          type="button"
          className={mode === 'custom' ? 'active' : ''}
          onClick={() => setMode('custom')}
        >
          Custom Food
        </button>
      </div>

      <div className="field-group">
        <span className="field-label">Add to meal</span>
        <div className="chip-grid">
          {SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              className={`chip ${mealSlot === slot ? 'active' : ''}`}
              onClick={() => setMealSlot(slot)}
            >
              {MEAL_SLOT_META[slot].emoji} {MEAL_SLOT_META[slot].label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'search' ? (
        <>
          <div className="search-box">
            <Search size={18} />
            <input
              className="input"
              type="search"
              placeholder="Search foods (rice, chicken, banana, coffee...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="scroll-chips">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
                style={{ flexShrink: 0 }}
              >
                {cat === 'Custom' ? `My Foods (${customFoods.length})` : cat}
              </button>
            ))}
          </div>

          {selectedFood && (
            <div
              className="card"
              style={{
                borderColor: 'var(--primary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div className="stat-line">
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {selectedFood.name}
                  </div>
                  <div className="field-hint">{selectedFood.servingLabel}</div>
                </div>
                <div className="meal-kcal-pill">
                  {Math.round(selectedFood.calories * quantity)} kcal
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">How much did you have?</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {QUICK_QUANTITIES.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      className={`chip ${quantity === qty ? 'active' : ''}`}
                      onClick={() => setQuantity(qty)}
                    >
                      {qty}Ã—
                    </button>
                  ))}
                  <input
                    className="input"
                    type="number"
                    aria-label="Custom serving quantity"
                    step="0.25"
                    min="0.25"
                    style={{ width: 82, minHeight: 38 }}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="meal-meta-row" style={{ fontWeight: 600 }}>
                <span>P {Math.round(selectedFood.proteinG * quantity)}g</span>
                <span>C {Math.round(selectedFood.carbsG * quantity)}g</span>
                <span>F {Math.round(selectedFood.fatG * quantity)}g</span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSelectedFood(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-sm"
                  onClick={handleAddSelected}
                >
                  <Plus size={16} />
                  Add to Today ({Math.round(selectedFood.calories * quantity)} kcal)
                </button>
              </div>
            </div>
          )}

          <div className="food-list">
            {results.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 24 }}>
                <div style={{ fontWeight: 700 }}>No matching foods found</div>
                <p className="screen-subtitle" style={{ marginBottom: 12 }}>
                  Add it as a custom food and we&apos;ll save it for next time.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setCustomName(query);
                    setMode('custom');
                  }}
                >
                  <Sparkles size={15} />
                  Create &ldquo;{query || 'Custom Food'}&rdquo;
                </button>
              </div>
            ) : (
              results.map((item) => {
                const isSelected = selectedFood?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`food-pick-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedFood(item);
                      setQuantity(1);
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                        {item.name}
                      </div>
                      <div className="field-hint">
                        {item.servingLabel} Â· P {item.proteinG}g Â· C{' '}
                        {item.carbsG}g Â· F {item.fatG}g
                      </div>
                    </div>
                    <div
                      style={{
                        fontWeight: 800,
                        color: 'var(--primary-dark)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.calories} kcal
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </>
      ) : (
        <form
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          onSubmit={handleCustomSubmit}
        >
          {customError && <div className="error-box">{customError}</div>}

          <div className="field-group">
            <label className="field-label" htmlFor="custom-food-name">
              Food or meal name
            </label>
            <input
              id="custom-food-name"
              className="input"
              type="text"
              placeholder="e.g. Homemade Chicken Soup"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
          </div>

          <div className="input-row">
            <div className="field-group">
              <label className="field-label" htmlFor="custom-food-calories">
                Calories (kcal)
              </label>
              <input
                id="custom-food-calories"
                className="input"
                type="number"
                min={0}
                placeholder="e.g. 320"
                value={customCalories}
                onChange={(e) => setCustomCalories(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="custom-food-qty">
                Servings
              </label>
              <input
                id="custom-food-qty"
                className="input"
                type="number"
                step="0.25"
                min="0.25"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="custom-food-serving">
              Serving description
            </label>
            <input
              id="custom-food-serving"
              className="input"
              type="text"
              placeholder="e.g. 1 bowl, 1 plate, 2 pieces"
              value={customServing}
              onChange={(e) => setCustomServing(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Optional macros per serving (g)</span>
            <div className="input-row-3">
              <input
                className="input"
                type="number"
                min={0}
                placeholder="Protein"
                aria-label="Protein grams"
                value={customProtein}
                onChange={(e) => setCustomProtein(e.target.value)}
              />
              <input
                className="input"
                type="number"
                min={0}
                placeholder="Carbs"
                aria-label="Carbs grams"
                value={customCarbs}
                onChange={(e) => setCustomCarbs(e.target.value)}
              />
              <input
                className="input"
                type="number"
                min={0}
                placeholder="Fat"
                aria-label="Fat grams"
                value={customFat}
                onChange={(e) => setCustomFat(e.target.value)}
              />
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={saveCustom}
              onChange={(e) => setSaveCustom(e.target.checked)}
            />
            Save to &ldquo;My Foods&rdquo; for faster logging next time
          </label>

          <button type="submit" className="btn btn-primary btn-block">
            <Check size={18} />
            Save &amp; Log Food
          </button>
        </form>
      )}
    </>
  );
}


