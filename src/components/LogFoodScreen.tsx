import { useMemo, useRef, useState } from 'react';
import { Camera, Check, Clock, Loader2, Plus, ScanLine, Search, Sparkles } from 'lucide-react';
import { FOOD_CATALOG } from '../data/foods';
import { MEAL_SLOT_META } from '../data/profileOptions';
import { searchFoods } from '../engine/foodLog';
import { scaleNutrition, scanNutritionLabelImage } from '../engine/nutritionLabelScanner';
import type {
  FoodCatalogItem,
  FoodCategory,
  MealSlot,
} from '../types/nutrition';

interface LogFoodScreenProps {
  initialSlot: MealSlot;
  customFoods: FoodCatalogItem[];
  recentFoods?: FoodCatalogItem[];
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
  recentFoods = [],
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

  // Label scan state
  const [scanBusy, setScanBusy] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanPercent, setScanPercent] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanRawText, setScanRawText] = useState<string | null>(null);
  const [showScanRaw, setShowScanRaw] = useState(false);
  const [scanIsPer100g, setScanIsPer100g] = useState(false);
  const [scanPer100Unit, setScanPer100Unit] = useState<'g' | 'ml'>('g');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleScanLabel = async (file: File | null) => {
    if (!file) return;
    setScanError(null);
    setScanBusy(true);
    setScanPercent(0);
    setScanStatus('Starting scan...');
    setScanRawText(null);
    setShowScanRaw(false);
    setScanIsPer100g(false);
    setScanPer100Unit('g');
    const preview = URL.createObjectURL(file);
    setScanPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });

    try {
      const { parsed, confidence } = await scanNutritionLabelImage(file, (pct, status) => {
        setScanPercent(pct);
        setScanStatus(status.replace(/[_-]+/g, ' '));
      });

      setScanRawText(parsed.rawText || null);

      if (parsed.name && parsed.name !== 'Scanned Food') setCustomName(parsed.name);
      if (parsed.calories != null) setCustomCalories(String(parsed.calories));
      if (parsed.proteinG != null) setCustomProtein(String(parsed.proteinG));
      if (parsed.carbsG != null) setCustomCarbs(String(parsed.carbsG));
      if (parsed.fatG != null) setCustomFat(String(parsed.fatG));
      if (parsed.servingLabel) setCustomServing(parsed.servingLabel);
      setCustomQty('1');
      setScanIsPer100g(parsed.isPer100g);
      setScanPer100Unit(parsed.per100Unit ?? 'g');

      const found = [parsed.calories, parsed.proteinG, parsed.carbsG, parsed.fatG].filter((v) => v != null).length;
      if (found === 0) {
        setScanError(
          'Could not read nutrition values clearly. Try: crop to the Nutrition Facts panel, keep text upright, good light, no glare. Or fill manually.'
        );
      } else if (confidence > 0 && confidence < 55) {
        setScanError(
          `Scan confidence is low (${Math.round(confidence)}%). Double-check numbers (try a straighter, brighter photo).` +
            (parsed.isPer100g
              ? ' Looks like “per 100g”; serving set to 100g — set Servings to how many 100g portions you ate.'
              : '')
        );
      } else {
        setScanStatus(
          `Scan complete (${found}/4 values found).` +
            (parsed.isPer100g
              ? ' Detected “per 100g”; serving set to 100g. Enter how many 100g portions in “Servings” (or grams).'
              : ' Review and adjust if needed.')
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scan failed.';
      setScanError(`Scan failed: ${msg}. You can still enter values manually.`);
    } finally {
      setScanBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
          Custom / Scan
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

          {!query.trim() && category === 'All' && recentFoods.length > 0 && !selectedFood && (
            <div className="field-group">
              <span className="field-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={14} color="var(--primary)" />
                Recently Logged
              </span>
              <div className="scroll-chips">
                {recentFoods.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="chip"
                    style={{ flexShrink: 0 }}
                    onClick={() => {
                      setSelectedFood(item);
                      setQuantity(1);
                    }}
                  >
                    {item.name} · {item.calories} kcal
                  </button>
                ))}
              </div>
            </div>
          )}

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
                      {qty}×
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
                        {item.servingLabel} · P {item.proteinG}g · C{' '}
                        {item.carbsG}g · F {item.fatG}g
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
        <>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ScanLine size={18} color="var(--primary)" />
                Scan Nutrition Facts
              </div>
              <p className="field-hint" style={{ marginTop: 4 }}>
                Take or upload a clear photo of the label (crop tight, good light, text horizontal). We’ll read calories and macros, then you review and log.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              void handleScanLabel(file);
            }}
          />

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanBusy}
            >
              {scanBusy ? <Loader2 size={15} className="spin" /> : <Camera size={15} />}
              {scanBusy ? 'Scanning...' : (scanPreviewUrl ? 'Scan Another Photo' : 'Scan Label Photo')}
            </button>
            {scanPreviewUrl && !scanBusy && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setScanPreviewUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return null; });
                  setScanRawText(null);
                  setScanError(null);
                  setScanStatus(null);
                }}
              >
                Clear photo
              </button>
            )}
          </div>

          {scanPreviewUrl && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <img
                  src={scanPreviewUrl}
                  alt="Nutrition label preview"
                  style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  {scanBusy ? (
                    <div>
                      <div className="field-hint" style={{ marginBottom: 6 }}>
                        {scanStatus || 'Reading label...'} {scanPercent > 0 ? `(${scanPercent}%)` : ''}
                      </div>
                      <div className="macro-bar-track">
                        <div className="macro-bar-fill" style={{ width: `${Math.max(8, scanPercent)}%`, background: 'var(--primary)' }} />
                      </div>
                    </div>
                  ) : scanStatus ? (
                    <div className="field-hint" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>
                      {scanStatus}
                    </div>
                  ) : (
                    <div className="field-hint">Photo ready.</div>
                  )}
                </div>
              </div>
              {!scanBusy && (
                <details className="scan-tips">
                  <summary>Retake tips (better OCR)</summary>
                  <ul>
                    <li>Crop tight to the Nutrition Facts box.</li>
                    <li>Keep text upright (no rotation).</li>
                    <li>Use bright, even light; avoid glare/shadows.</li>
                    <li>Hold steady; focus before capture.</li>
                  </ul>
                </details>
              )}
            </div>
          )}

          {scanError && <div className="error-box">{scanError}</div>}

          {scanRawText && !scanBusy && (
            <div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowScanRaw((v) => !v)}
                style={{ paddingLeft: 0 }}
              >
                {showScanRaw ? 'Hide' : 'Show'} scanned text
              </button>
              {showScanRaw && (
                <pre className="scan-raw-text">{scanRawText.slice(0, 1200) || '(no text detected)'}</pre>
              )}
            </div>
          )}
        </div>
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
                {scanIsPer100g ? (scanPer100Unit === 'ml' ? '100 ml portions' : '100 g portions') : 'Servings'}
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
              {scanPreviewUrl && scanIsPer100g && (
                <div className="field-hint" style={{ marginTop: 4 }}>
                  ≈ {Math.round((Number(customQty) || 0) * 100)} {scanPer100Unit} eaten (per 100{scanPer100Unit} values)
                </div>
              )}
              {scanPreviewUrl && scanIsPer100g && (
                <div style={{ marginTop: 6 }}>
                  <label className="field-hint" htmlFor="custom-food-grams" style={{ display: 'block', marginBottom: 2 }}>
                    Or enter amount directly (g/ml)
                  </label>
                  <input
                    id="custom-food-grams"
                    className="input"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 150"
                    value={String(Math.round((Number(customQty) || 0) * 100))}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      if (!Number.isFinite(g) || g < 0) return;
                      setCustomQty(String(Math.round((g / 100) * 100) / 100));
                    }}
                  />
                </div>
              )}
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

          {scanPreviewUrl && (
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
                checked={scanIsPer100g}
                onChange={(e) => setScanIsPer100g(e.target.checked)}
              />
              Label values are per 100g (set Servings = grams ÷ 100)
            </label>
          )}

          <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>This will log (per logged entry)</div>
            <div className="field-hint">
              {(() => {
                const scaled = scaleNutrition(
                  {
                    calories: customCalories.trim() === '' ? null : Number(customCalories),
                    proteinG: customProtein.trim() === '' ? null : Number(customProtein),
                    carbsG: customCarbs.trim() === '' ? null : Number(customCarbs),
                    fatG: customFat.trim() === '' ? null : Number(customFat),
                  },
                  Number(customQty) || 1
                );
                return `${scaled.calories} kcal · P ${scaled.proteinG}g · C ${scaled.carbsG}g · F ${scaled.fatG}g (${customQty || '1'} × ${customServing || '1 serving'})`;
              })()}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block">
            <Check size={18} />
            Save &amp; Log Food
          </button>
        </form>
        </>
      )}
    </>
  );
}
