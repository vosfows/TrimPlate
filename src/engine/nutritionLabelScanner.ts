export interface ParsedNutritionLabel {
  name: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  servingLabel: string;
  servingsPerContainer: number | null;
  isPer100g: boolean;
  per100Unit: 'g' | 'ml' | null;
  rawText: string;
}

export interface NutritionLabelScanResult {
  parsed: ParsedNutritionLabel;
  confidence: number; // 0-100 from OCR engine
}

function normalize(text: string): string {
  return text
    .replace(/\r/g, '\n')
    .replace(/[|]/g, 'l')
    .replace(/[’‘`´]/g, "'")
    .replace(/[\u2012\u2013\u2014\u2015]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * OCR often confuses 1/l/I, 0/O, 5/S in text. For matching keywords we create
 * a "de-confused" version where common digit/letter swaps in alphabetic words
 * are normalized. This is ONLY for pattern matching, not for number extraction.
 */
function deconfuseForMatching(text: string): string {
  // Fix tokens that contain digits mixed into letters (OCR confusion), but do NOT touch
  // normal numeric tokens like 0g, 12g, 355ml, 2/3, 1.5.
  const fixed = text.replace(/[A-Za-z']*[0-9][A-Za-z0-9']*/g, (token) => {
    if (/^\d+(?:[.,/]\d+)?[a-zA-Z%]*$/.test(token)) return token; // 0g, 12g, 355ml, 2/3
    if (/^[A-Za-z]\d{1,3}$/.test(token)) return token; // B12, D3
    return token
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/5/g, 's')
      .replace(/8/g, 'B');
  });

  return fixed
    .replace(/I(?=[a-z])/g, 'l') // TotaI -> Total
    .replace(/caiories/gi, 'calories') // Ca1ories -> Caiories -> calories
    .replace(/caiorie/gi, 'calorie')
    .replace(/nutriition/gi, 'nutrition')
    .replace(/nutriiton/gi, 'nutrition')
    .replace(/totai/gi, 'total')
    .replace(/protei?n\b/gi, (m) => (m.toLowerCase() === 'protein' ? m : 'protein'))
    .replace(/protelin/gi, 'protein')
    .replace(/serviing/gi, 'serving')
    .replace(/sugars/gi, 'sugars');
}

function toNumber(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  let cleaned = String(raw).trim();
  // normalize decimal comma (EU) but only when it looks like decimal separator
  cleaned = cleaned.replace(/(\d),(\d)/g, '$1.$2');
  cleaned = cleaned.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const parts = cleaned.split('.');
  const normalized = parts.length <= 2 ? cleaned : parts[0] + '.' + parts.slice(1).join('');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

interface NumberMatch {
  value: number;
  index: number;
  raw: string;
}

function allNumbersNear(patterns: RegExp[], text: string): NumberMatch[] {
  const out: NumberMatch[] = [];
  for (const pattern of patterns) {
    const flags = pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g';
    const re = new RegExp(pattern.source, flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      let raw: string | undefined;
      for (let i = m.length - 1; i >= 1; i--) {
        if (m[i] != null && /[0-9]/.test(String(m[i]))) {
          raw = m[i];
          break;
        }
      }
      const n = toNumber(raw);
      if (n != null) {
        out.push({ value: n, index: m.index, raw: raw ?? '' });
      }
      if (!re.global) break;
    }
  }
  return out;
}

function pickNumber(patterns: RegExp[], text: string): number | null {
  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) {
      for (let i = m.length - 1; i >= 1; i--) {
        if (m[i] != null && /[0-9]/.test(String(m[i]))) {
          const n = toNumber(m[i]);
          if (n != null) return n;
        }
      }
    }
  }
  return null;
}

function detectPerServingColumn(text: string): boolean {
  // True when a label shows BOTH per-100 and per-serving/portion columns (EU-style tables).
  const hasPer100 = /(?:per|pour|pro)\s*100\s*(?:g|ml)\b/i.test(text) || /\b100\s*(?:g|ml)\b/i.test(text);
  const hasPerServing = /per\s*(?:serving|portion)\b/i.test(text) || /\bserving\s*\(?\s*\d+\s*(?:g|ml)\)?/i.test(text);
  return hasPer100 && hasPerServing;
}

function detectPer100(text: string): { isPer100g: boolean; per100Unit: 'g' | 'ml' | null } {
  const per100Match =
    text.match(/(?:per|pour|pro)\s*100\s*(ml|g|grams?)\b/i) ||
    text.match(/values?\s*(?:are\s*)?per\s*100\s*(ml|g)\b/i) ||
    text.match(/nutrition\s*(?:information|facts)?\s*per\s*100\s*(ml|g)\b/i) ||
    text.match(/(?:average\s+)?values?\s+per\s+100\s*(ml|g)\b/i) ||
    text.match(/100\s*(ml|g)\s*(?:contains|provide)/i);
  const per100Unit: 'g' | 'ml' | null = per100Match
    ? String(per100Match[1]).toLowerCase().startsWith('ml')
      ? 'ml'
      : 'g'
    : null;
  return { isPer100g: !!per100Unit, per100Unit };
}

function pickServingLabel(text: string, isPer100g: boolean, per100Unit: 'g' | 'ml' | null): string {
  const patterns = [
    /serving size\s*[:\-]?\s*([^\n\r]{2,70})/i,
    /serv\.?\s*size\s*[:\-]?\s*([^\n\r]{2,70})/i,
    /portion\s*(?:size)?\s*[:\-]?\s*([^\n\r]{2,70})/i,
    /amount\s*per\s*serving\s*[:\-]?\s*([^\n\r]{2,70})/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m?.[1]) {
      let label = m[1]
        .replace(/\s+/g, ' ')
        .replace(/[^a-zA-Z0-9().,/%\s-]/g, '')
        .trim();
      // cut off trailing noise like "Calories" that OCR glued on
      label = label.replace(/\s+(?:calories|energy|amount|total|%|daily|nutrition)\b.*$/i, '').trim();
      label = label.slice(0, 60);
      if (label && label.length >= 2 && !/^per\s*100/i.test(label) && !/^kcal\b/i.test(label) && !/^calories\b/i.test(label)) {
        return label;
      }
    }
  }
  if (isPer100g) return per100Unit === 'ml' ? '100 ml' : '100 g';
  // EU "Per Serving (30g)" column header without explicit "Serving size:" line
  const perServing =
    text.match(/per\s*serving\s*\(?\s*(\d+(?:[.,]\d+)?\s*(?:g|ml))\s*\)?/i) ||
    text.match(/per\s*portion\s*\(?\s*(\d+(?:[.,]\d+)?\s*(?:g|ml))\s*\)?/i);
  if (perServing?.[1]) return perServing[1].replace(/\s+/g, ' ').trim();
  return '1 serving';
}

function pickServingsPerContainer(text: string): number | null {
  return pickNumber(
    [
      /(\d+(?:[.,]\d+)?)\s*servings?\s*per\s*(?:container|package|pack|tub|bag|box)/i,
      /servings?\s*per\s*(?:container|package|pack|tub|bag|box)\s*[:\-]?\s*(?:about\s*)?(\d+(?:[.,]\d+)?)/i,
      /per\s*container\s*[:\-]?\s*(?:about\s*)?(\d+(?:[.,]\d+)?)/i,
      /contains\s*(\d+(?:[.,]\d+)?)\s*servings?/i,
    ],
    text
  );
}

function looksLikeMacroLabelLine(line: string): boolean {
  return /\b(calories|energy|protein|fat|carbohyd|carb|sugar|fibre|fiber|sodium|salt|cholesterol|vitamin|calcium|iron|potassium)\b/i.test(line);
}

function extractLabeledNumbers(text: string, labelPatterns: RegExp[]): number[] {
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const matchesLabel = labelPatterns.some((p) => p.test(line));
    if (!matchesLabel) continue;

    const collect = (s: string) => {
      const out: number[] = [];
      const numRe = /(\d+(?:[.,]\d+)?)/g;
      let m: RegExpExecArray | null;
      while ((m = numRe.exec(s)) !== null) {
        const n = toNumber(m[1]);
        if (n != null) out.push(n);
      }
      return out;
    };

    const lineNums = collect(line);
    if (lineNums.length > 0) {
      // Use only the label's own line when it has numbers (prevents bleeding into "Saturated Fat" / next row).
      return lineNums;
    }

    // No numbers on the label line (OCR split). Use next line only if it's a value-only-ish line.
    const next = lines[i + 1] ?? '';
    if (next && !looksLikeMacroLabelLine(next)) {
      const nextNums = collect(next);
      if (nextNums.length > 0) return nextNums;
    } else if (next) {
      const nextNums = collect(next);
      const mostlyNumeric = /^[\s\d.,gmkcal%()\/-]+$/i.test(next.trim());
      if (nextNums.length > 0 && mostlyNumeric) return nextNums;
    }
  }
  return [];
}

function pickMacro(
  text: string,
  labelPatterns: RegExp[],
  opts?: { preferPerServing?: boolean; maxReasonable?: number }
): number | null {
  const { preferPerServing = false, maxReasonable = 200 } = opts ?? {};
  const values = extractLabeledNumbers(text, labelPatterns);

  if (values.length === 0) {
    // Fallback: whole-text first number after label keyword
    for (const p of labelPatterns) {
      const m = text.match(
        new RegExp(p.source + '[^0-9\\n]{0,12}(\\d+(?:[.,]\\d+)?)\\s*(?:g|mg)?\\b', p.flags.includes('i') ? p.flags : p.flags + 'i')
      );
      if (m?.[1]) {
        const n = toNumber(m[1]);
        if (n != null && n <= maxReasonable) return n;
      }
    }
    return null;
  }

  const reasonable = values.filter((v) => v >= 0 && v <= maxReasonable);
  const pool = reasonable.length > 0 ? reasonable : values;

  if (preferPerServing && pool.length >= 2) {
    const last = pool[pool.length - 1];
    const first = pool[0];
    if (pool.length === 2) {
      // Two-column EU label: usually "per 100g" then "per serving".
      if (first > last && last <= 120) return last;
      if (last > first && first <= 120) return first;
      return last;
    }
    // 3+ numbers can happen from "12g 5%" style rows; prefer the first gram-like value.
    return pool[0];
  }

  return pool[0];
}

function pickCalories(text: string, preferPerServing: boolean): number | null {
  const lines = text.split('\n');
  const kcalValues: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const combined = line + ' ' + (lines[i + 1] ?? '');
    if (!/(?:calories|energy|kcal|cal\b)/i.test(combined)) continue;
    if (/calories\s+from\s+fat/i.test(combined)) continue;

    // Explicit kcal/cal numbers (including "153kcal")
    const kcalRe = /(\d+(?:[.,]\d+)?)\s*(?:kcal|calories|cal)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = kcalRe.exec(combined)) !== null) {
      const n = toNumber(m[1]);
      if (n != null && n >= 0 && n <= 5000) kcalValues.push(n);
    }

    // "Calories 280" / "Energy: 540" (number after keyword). IMPORTANT: don't consume kJ.
    if (kcalValues.length === 0) {
      const patterns = [
        /(?:calories|energy)\s*[:\-]?\s*(?:kcal|cal)?\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(k\s*j|kj|kcal|cal|calories)?\b/i,
        /(\d+(?:[.,]\d+)?)\s*calories\b/i,
      ];
      for (const p of patterns) {
        const mm = combined.match(p);
        if (mm?.[1]) {
          const n = toNumber(mm[1]);
          const unit = (mm[2] ?? '').toLowerCase().replace(/\s+/g, '');
          if (n != null && n >= 0 && n <= 5000) {
            if (unit === 'kj') {
              // explicit kJ on a calories/energy line -> convert
              kcalValues.push(Math.round(n / 4.184));
            } else {
              kcalValues.push(n);
            }
            break;
          }
        }
      }
    }

    if (kcalValues.length > 0) break;
  }

  if (kcalValues.length > 0) {
    if (preferPerServing && kcalValues.length >= 2) {
      const last = kcalValues[kcalValues.length - 1];
      const first = kcalValues[0];
      if (first > last) return last;
      return last;
    }
    if (kcalValues.length >= 2 && !preferPerServing) {
      // "Energy 510kcal ... 153kcal" without explicit per-serving header but clearly two columns
      const a = kcalValues[0];
      const b = kcalValues[kcalValues.length - 1];
      if (a > 300 && b > 0 && b < a * 0.6) return b;
    }
    return kcalValues[0];
  }

  // kJ-only fallback (when kcal wasn't found)
  const kjMatches = allNumbersNear(
    [
      /(?:energy|calories?)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*k\s*j\b/gi,
      /(\d+(?:[.,]\d+)?)\s*k\s*j\b/gi,
    ],
    text
  )
    .map((x) => x.value)
    .filter((v) => v > 20 && v < 20000);

  if (kjMatches.length > 0) {
    let kj = kjMatches[0];
    if (preferPerServing && kjMatches.length >= 2) {
      const first = kjMatches[0];
      const last = kjMatches[kjMatches.length - 1];
      kj = first > last ? last : last;
    } else if (kjMatches.length >= 2) {
      const a = kjMatches[0];
      const b = kjMatches[kjMatches.length - 1];
      if (a > 1200 && b > 0 && b < a * 0.6) kj = b;
    }
    return Math.round(kj / 4.184);
  }

  // Last-resort generic number after "Calories"
  return pickNumber(
    [
      /calories\s*[:\-]?\s*(\d+(?:[.,]\d+)?)(?!\s*(?:from|kj|k\s*j)\b)/i,
      /energy\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(?:kcal|cal)\b/i,
      /(\d+(?:[.,]\d+)?)\s*kcal\b/i,
    ],
    text
  );
}

export function parseNutritionLabelText(rawText: string): ParsedNutritionLabel {
  const normalized = normalize(rawText);
  const text = deconfuseForMatching(normalized);
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const { isPer100g, per100Unit } = detectPer100(text);
  const hasPerServingColumn = detectPerServingColumn(text);
  const preferPerServing = hasPerServingColumn;

  const calories = pickCalories(text, preferPerServing);
  const proteinG = pickMacro(text, [/\bprotein\b/i, /\bproteins\b/i], { preferPerServing, maxReasonable: 150 });
  const carbsG = pickMacro(
    text,
    [/\btotal\s*carbohyd(?:rate)?s?\.?\b/i, /\bcarbohyd(?:rate)?s?\.?\b/i, /\btotal\s*carb\.?\b/i, /\bcarbs?\.?\b/i],
    { preferPerServing, maxReasonable: 300 }
  );

  let fatG: number | null = null;
  fatG = pickMacro(text, [/\btotal\s*fat\b/i, /\btotal\s*lipids?\b/i, /\blipids?\b/i], {
    preferPerServing,
    maxReasonable: 200,
  });
  if (fatG == null) {
    // Fallback: find "fat" lines that are NOT saturated/trans/poly/mono.
    const linesArr = text.split('\n');
    for (let i = 0; i < linesArr.length; i++) {
      const line = linesArr[i];
      if (!/\bfat\b/i.test(line)) continue;
      if (/(?:saturated|trans|polyunsaturated|monounsaturated|poly|mono)\s*fat/i.test(line)) continue;
      if (/calories\s+from\s+fat/i.test(line)) continue;
      const values = extractLabeledNumbers(linesArr.slice(i, i + 2).join('\n'), [/\bfat\b/i]);
      if (values.length > 0) {
        fatG = preferPerServing && values.length >= 2 ? values[values.length - 1] : values[0];
      }
      break;
    }
  }

  // For EU labels with "per 100g" and per-serving columns: mark as per-serving (not per 100g)
  // when we actually selected per-serving values.
  const effectivePer100g = isPer100g && !hasPerServingColumn;
  const servingLabel = pickServingLabel(text, effectivePer100g, per100Unit);
  const servingsPerContainer = pickServingsPerContainer(text);

  // Heuristic name: first short-ish line that isn't a common label header/value.
  const ignore =
    /nutrition facts|nutrition information|supplement facts|amount per serving|% ?daily value|daily value|serving size|servings per container|calories|ingredients|contains\b|allergen|total fat|saturated|trans fat|cholesterol|sodium|carbohydrate|dietary fiber|total sugars|added sugars|protein|vitamin|calcium|iron|potassium|salt\b|reference intake|typical values|per 100|per serving|per portion|energy|of which|serving\b/i;
  const nameLine = lines.find(
    (l) =>
      l.length >= 2 &&
      l.length <= 48 &&
      !ignore.test(l) &&
      !/^\d+[\s%]/.test(l) &&
      !/kcal|kj|serving|portion|container/i.test(l) &&
      !/^[\d\s.,:\/()%gmkcal-]+$/i.test(l)
  );
  const name = nameLine
    ? nameLine.replace(/[^a-zA-Z0-9()&'.,\-\s]/g, '').trim().slice(0, 48)
    : 'Scanned Food';

  return {
    name: name || 'Scanned Food',
    calories,
    proteinG,
    carbsG,
    fatG,
    servingLabel: servingLabel || (effectivePer100g ? (per100Unit === 'ml' ? '100 ml' : '100 g') : '1 serving'),
    servingsPerContainer,
    isPer100g: effectivePer100g,
    per100Unit: effectivePer100g ? per100Unit : null,
    rawText: normalized,
  };
}

export function scaleNutrition(
  parsed: Pick<ParsedNutritionLabel, 'calories' | 'proteinG' | 'carbsG' | 'fatG'>,
  servingsEaten: number
): { calories: number; proteinG: number; carbsG: number; fatG: number } {
  const s = Number.isFinite(servingsEaten) && servingsEaten > 0 ? servingsEaten : 1;
  const r = (n: number | null) => Math.round((n ?? 0) * s * 10) / 10;
  const ri = (n: number | null) => Math.round((n ?? 0) * s);
  return {
    calories: ri(parsed.calories),
    proteinG: r(parsed.proteinG),
    carbsG: r(parsed.carbsG),
    fatG: r(parsed.fatG),
  };
}

async function preprocessImageForOcr(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not load image for preprocessing'));
      image.src = url;
    });

    const maxDim = 2400;
    const minDim = 1400;
    let { width, height } = img;
    const largest = Math.max(width, height);
    const smallest = Math.min(width, height);
    let scale = 1;
    if (largest > maxDim) scale = maxDim / largest;
    else if (smallest < minDim) scale = Math.min(2.5, minDim / smallest);
    width = Math.round(width * scale);
    height = Math.round(height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    let minL = 255;
    let maxL = 0;
    const lums = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      lums[p] = lum;
      if (lum < minL) minL = lum;
      if (lum > maxL) maxL = lum;
    }
    const range = Math.max(1, maxL - minL);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      let v = ((lums[p] - minL) / range) * 255;
      // Mild S-curve / contrast boost
      v = v < 128 ? (v * v) / 128 : 255 - ((255 - v) * (255 - v)) / 128;
      // Slight binarization lean to help text
      const boosted = v < 110 ? Math.max(0, v * 0.55) : v > 170 ? Math.min(255, 255 - (255 - v) * 0.55) : v;
      const final = Math.round(boosted);
      data[i] = final;
      data[i + 1] = final;
      data[i + 2] = final;
    }
    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b ?? file), 'image/png', 1);
    });
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function scanNutritionLabelImage(
  file: File,
  onProgress?: (percent: number, status: string) => void
): Promise<NutritionLabelScanResult> {
  const { default: Tesseract } = await import('tesseract.js');

  let source: Blob | File = file;
  try {
    onProgress?.(1, 'preprocessing image');
    source = await preprocessImageForOcr(file);
  } catch {
    source = file;
  }

  // PSM 6 = assume a uniform block of text; good for label crops.
  const result = await Tesseract.recognize(source as File, 'eng', {
    logger: (m: { status?: string; progress?: number }) => {
      if (onProgress) {
        const pct = Math.round((m.progress ?? 0) * 100);
        onProgress(pct, m.status ?? 'processing');
      }
    },
    // @ts-expect-error - tesseract.js runtime accepts these options
    tessedit_pageseg_mode: '6',
    preserve_interword_spaces: '1',
  });

  const rawText = result.data?.text ?? '';
  const confidence = typeof result.data?.confidence === 'number' ? result.data.confidence : 0;
  const parsed = parseNutritionLabelText(rawText);
  return { parsed, confidence };
}
