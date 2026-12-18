import { describe, expect, it } from 'vitest';
import { parseNutritionLabelText, scaleNutrition } from '../nutritionLabelScanner';

describe('parseNutritionLabelText', () => {
  it('parses a standard US-style nutrition label', () => {
    const text = `
Nutrition Facts
Serving Size 1 cup (228g)
Servings Per Container 2
Amount Per Serving
Calories 250
Total Fat 12g
Saturated Fat 3g
Trans Fat 1.5g
Cholesterol 30mg
Sodium 470mg
Total Carbohydrate 31g
Dietary Fiber 0g
Total Sugars 5g
Protein 5g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(250);
    expect(p.proteinG).toBe(5);
    expect(p.carbsG).toBe(31);
    expect(p.fatG).toBe(12);
    expect(p.servingLabel.toLowerCase()).toContain('cup');
    expect(p.servingsPerContainer).toBe(2);
  });

  it('parses a label with kcal and macros in different order', () => {
    const text = `
Granola Bar
Energy 210 kcal
Protein 6 g
Carbohydrate 28 g
Fat 9 g
Serving size 1 bar (45g)
`;
    const p = parseNutritionLabelText(text);
    expect(p.name.toLowerCase()).toContain('granola');
    expect(p.calories).toBe(210);
    expect(p.proteinG).toBe(6);
    expect(p.carbsG).toBe(28);
    expect(p.fatG).toBe(9);
  });

  it('parses kcal from kJ when kcal not written (approx conversion)', () => {
    const text = `
Energy 1046 kJ
Protein 5 g
Carbohydrate 31 g
Fat 12 g
Serving size 1 cup
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(Math.round(1046 / 4.184));
    expect(p.proteinG).toBe(5);
    expect(p.carbsG).toBe(31);
    expect(p.fatG).toBe(12);
  });

  it('returns nulls when values are missing', () => {
    const p = parseNutritionLabelText('random text with no nutrition');
    expect(p.calories).toBeNull();
    expect(p.proteinG).toBeNull();
    expect(p.carbsG).toBeNull();
    expect(p.fatG).toBeNull();
  });

  it('handles noisy OCR text and common OCR character mistakes', () => {
    const text = `
Nutr1tion Facts
Serv1ng S1ze 1 cup (228g)
Ca1ories 250
TotaI Fat 12g
TotaI Carbohydrate 31g
Prote1n 5g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(250);
    expect(p.proteinG).toBe(5);
    expect(p.carbsG).toBe(31);
    expect(p.fatG).toBe(12);
  });

  it('parses calories when written as "Amount Per Serving Calories 280" on one line', () => {
    const text = `
Nutrition Facts
8 servings per container
Serving size 2/3 cup (55g)
Amount Per Serving Calories 280
Total Fat 14g
Total Carbohydrate 34g
Protein 3g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(280);
    expect(p.fatG).toBe(14);
    expect(p.carbsG).toBe(34);
    expect(p.proteinG).toBe(3);
    expect(p.servingsPerContainer).toBe(8);
  });

  it('parses European-style label with per 100g/per serving columns preferring per serving', () => {
    const text = `
Nutrition Information
Per 100g Per Serving (30g)
Energy 2134kJ/510kcal 640kJ/153kcal
Fat 26g 7.8g
of which saturates 15g 4.5g
Carbohydrate 61g 18g
of which sugars 48g 14g
Protein 6.9g 2.1g
Salt 0.28g 0.08g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(153);
    expect(p.fatG).toBeCloseTo(7.8, 1);
    expect(p.carbsG).toBeCloseTo(18, 1);
    expect(p.proteinG).toBeCloseTo(2.1, 1);
  });

  it('parses label where macros omit g in some places or use commas', () => {
    const text = `
Nutrition Facts
Serving Size 1 bar
Calories 200
Total Fat 8,5 g
Total Carbohydrate 24,0 g
Protein 12,0 g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(200);
    expect(p.fatG).toBeCloseTo(8.5, 1);
    expect(p.carbsG).toBeCloseTo(24.0, 1);
    expect(p.proteinG).toBeCloseTo(12.0, 1);
  });

  it('does not confuse saturated fat with total fat', () => {
    const text = `
Calories 160
Saturated Fat 2.5g
Total Fat 7g
Trans Fat 0g
Total Carbohydrate 20g
Protein 4g
`;
    const p = parseNutritionLabelText(text);
    expect(p.fatG).toBe(7);
    expect(p.carbsG).toBe(20);
  });

  it('parses "Energy kcal 540" / reversed formats', () => {
    const text = `
Per serving
Energy kcal 540
Fat 20 g
Carbohydrate 60 g
Protein 25 g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(540);
    expect(p.fatG).toBe(20);
    expect(p.carbsG).toBe(60);
    expect(p.proteinG).toBe(25);
  });

  it('parses label with "Calories 120 kcal" and sugar/fiber lines nearby', () => {
    const text = `
Nutrition Facts
Serving size 1 bottle (355ml)
Calories 120 kcal
Total Fat 0g
Sodium 35mg
Total Carbohydrate 30g
Total Sugars 28g
Includes 28g Added Sugars
Protein 0g
`;
    const p = parseNutritionLabelText(text);
    expect(p.calories).toBe(120);
    expect(p.fatG).toBe(0);
    expect(p.carbsG).toBe(30);
    expect(p.proteinG).toBe(0);
  });
});

describe('scaleNutrition', () => {
  it('scales per-serving values by servings eaten', () => {
    const scaled = scaleNutrition({ calories: 250, proteinG: 5, carbsG: 31, fatG: 12 }, 2);
    expect(scaled).toEqual({ calories: 500, proteinG: 10, carbsG: 62, fatG: 24 });
  });

  it('handles missing values as zero and defaults invalid servings to 1', () => {
    const scaled = scaleNutrition({ calories: 100, proteinG: null, carbsG: null, fatG: null }, 0);
    expect(scaled).toEqual({ calories: 100, proteinG: 0, carbsG: 0, fatG: 0 });
  });
});
