import type { FoodCatalogItem } from '../types/nutrition';

export const FOOD_CATALOG: FoodCatalogItem[] = [
  // ================= MEALS =================
  { id: 'f-chicken-rice', name: 'Chicken & Rice Bowl', category: 'Meals', calories: 520, proteinG: 42, carbsG: 56, fatG: 12, servingLabel: '1 bowl', aliases: ['chicken rice', 'teriyaki bowl'] },
  { id: 'f-fried-rice', name: 'Egg Fried Rice', category: 'Meals', calories: 450, proteinG: 14, carbsG: 62, fatG: 16, servingLabel: '1 plate (280g)', aliases: ['yangzhou', 'chinese rice'] },
  { id: 'f-caesar-salad', name: 'Grilled Chicken Salad', category: 'Meals', calories: 380, proteinG: 36, carbsG: 16, fatG: 18, servingLabel: '1 bowl', aliases: ['salad', 'caesar'] },
  { id: 'f-beef-burger', name: 'Classic Cheeseburger', category: 'Meals', calories: 540, proteinG: 28, carbsG: 42, fatG: 28, servingLabel: '1 burger', aliases: ['burger', 'fast food'] },
  { id: 'f-pizza-slice', name: 'Cheese Pizza Slice', category: 'Meals', calories: 285, proteinG: 12, carbsG: 36, fatG: 10, servingLabel: '1 slice', aliases: ['pizza', 'pepperoni'] },
  { id: 'f-ramen', name: 'Pork or Chicken Ramen', category: 'Meals', calories: 580, proteinG: 28, carbsG: 68, fatG: 20, servingLabel: '1 bowl', aliases: ['noodles', 'soup noodles'] },
  { id: 'f-sushi-roll', name: 'Salmon Sushi Roll', category: 'Meals', calories: 310, proteinG: 14, carbsG: 44, fatG: 8, servingLabel: '6 pieces', aliases: ['sushi', 'maki'] },
  { id: 'f-burrito-bowl', name: 'Chicken Burrito Bowl', category: 'Meals', calories: 590, proteinG: 40, carbsG: 64, fatG: 18, servingLabel: '1 bowl', aliases: ['chipotle', 'mexican'] },
  { id: 'f-turkey-sandwich', name: 'Whole-Wheat Turkey Sandwich', category: 'Meals', calories: 360, proteinG: 27, carbsG: 38, fatG: 10, servingLabel: '1 sandwich', aliases: ['sandwich', 'sub'] },
  { id: 'f-pasta-marinara', name: 'Pasta with Tomato Sauce', category: 'Meals', calories: 410, proteinG: 14, carbsG: 72, fatG: 7, servingLabel: '1 plate (300g)', aliases: ['spaghetti', 'noodles'] },
  { id: 'f-dumplings', name: 'Steamed Dumplings', category: 'Meals', calories: 260, proteinG: 12, carbsG: 34, fatG: 8, servingLabel: '6 pieces', aliases: ['gyoza', 'dim sum'] },
  { id: 'f-tacos', name: 'Grilled Chicken Tacos', category: 'Meals', calories: 350, proteinG: 26, carbsG: 34, fatG: 12, servingLabel: '2 tacos', aliases: ['taco'] },
  { id: 'f-pad-thai', name: 'Chicken Pad Thai', category: 'Meals', calories: 610, proteinG: 28, carbsG: 76, fatG: 21, servingLabel: '1 plate', aliases: ['thai noodles'] },
  { id: 'f-dal-rice', name: 'Lentil Dal & Steamed Rice', category: 'Meals', calories: 440, proteinG: 16, carbsG: 78, fatG: 7, servingLabel: '1 bowl', aliases: ['curry', 'indian'] },

  // ================= PROTEIN =================
  { id: 'f-chicken-breast', name: 'Grilled Chicken Breast', category: 'Protein', calories: 165, proteinG: 31, carbsG: 0, fatG: 4, servingLabel: '100g cooked', aliases: ['chicken'] },
  { id: 'f-boiled-egg', name: 'Large Boiled Egg', category: 'Protein', calories: 72, proteinG: 6, carbsG: 0, fatG: 5, servingLabel: '1 large egg', aliases: ['egg', 'hard boiled'] },
  { id: 'f-scrambled-eggs', name: 'Scrambled Eggs', category: 'Protein', calories: 195, proteinG: 13, carbsG: 2, fatG: 15, servingLabel: '2 eggs', aliases: ['omelette', 'breakfast eggs'] },
  { id: 'f-salmon', name: 'Baked Salmon Fillet', category: 'Protein', calories: 230, proteinG: 25, carbsG: 0, fatG: 14, servingLabel: '115g cooked', aliases: ['fish', 'salmon'] },
  { id: 'f-tuna-can', name: 'Canned Tuna in Water', category: 'Protein', calories: 120, proteinG: 26, carbsG: 0, fatG: 1, servingLabel: '1 drained can (110g)', aliases: ['tuna', 'fish'] },
  { id: 'f-tofu', name: 'Pan-Seared Firm Tofu', category: 'Protein', calories: 145, proteinG: 15, carbsG: 4, fatG: 8, servingLabel: '120g', aliases: ['soy', 'plant protein'] },
  { id: 'f-greek-yogurt', name: 'Plain Greek Yogurt (2%)', category: 'Protein', calories: 130, proteinG: 17, carbsG: 7, fatG: 3, servingLabel: '170g cup', aliases: ['yogurt'] },
  { id: 'f-lean-beef', name: 'Lean Beef Steak', category: 'Protein', calories: 210, proteinG: 29, carbsG: 0, fatG: 10, servingLabel: '100g cooked', aliases: ['steak', 'sirloin'] },
  { id: 'f-shrimp', name: 'Steamed Shrimp', category: 'Protein', calories: 105, proteinG: 22, carbsG: 1, fatG: 1, servingLabel: '100g cooked', aliases: ['prawns', 'seafood'] },
  { id: 'f-whey-shake', name: 'Protein Shake', category: 'Protein', calories: 130, proteinG: 25, carbsG: 4, fatG: 2, servingLabel: '1 scoop with water', aliases: ['whey', 'protein powder'] },
  { id: 'f-cottage-cheese', name: 'Low-Fat Cottage Cheese', category: 'Protein', calories: 110, proteinG: 14, carbsG: 6, fatG: 3, servingLabel: '1/2 cup (115g)', aliases: ['cheese'] },

  // ================= CARBS & GRAINS =================
  { id: 'f-white-rice', name: 'Steamed White Rice', category: 'Carbs & Grains', calories: 205, proteinG: 4, carbsG: 45, fatG: 0, servingLabel: '1 cup cooked (158g)', aliases: ['rice', 'jasmine rice'] },
  { id: 'f-brown-rice', name: 'Steamed Brown Rice', category: 'Carbs & Grains', calories: 215, proteinG: 5, carbsG: 45, fatG: 2, servingLabel: '1 cup cooked (195g)', aliases: ['rice', 'whole grain'] },
  { id: 'f-oatmeal', name: 'Cooked Oatmeal', category: 'Carbs & Grains', calories: 160, proteinG: 6, carbsG: 28, fatG: 3, servingLabel: '1 cup cooked', aliases: ['oats', 'porridge'] },
  { id: 'f-wheat-bread', name: 'Whole-Wheat Bread', category: 'Carbs & Grains', calories: 85, proteinG: 4, carbsG: 15, fatG: 1, servingLabel: '1 slice', aliases: ['toast', 'bread'] },
  { id: 'f-sweet-potato', name: 'Baked Sweet Potato', category: 'Carbs & Grains', calories: 130, proteinG: 3, carbsG: 30, fatG: 0, servingLabel: '1 medium (150g)', aliases: ['yam', 'potato'] },
  { id: 'f-quinoa', name: 'Cooked Quinoa', category: 'Carbs & Grains', calories: 220, proteinG: 8, carbsG: 39, fatG: 4, servingLabel: '1 cup cooked', aliases: ['grain'] },
  { id: 'f-bagel', name: 'Plain Bagel', category: 'Carbs & Grains', calories: 270, proteinG: 10, carbsG: 53, fatG: 2, servingLabel: '1 medium bagel', aliases: ['breakfast bread'] },
  { id: 'f-tortilla', name: 'Whole-Wheat Tortilla', category: 'Carbs & Grains', calories: 130, proteinG: 4, carbsG: 22, fatG: 3, servingLabel: '1 medium wrap', aliases: ['wrap', 'flatbread'] },
  { id: 'f-fries', name: 'French Fries (Medium)', category: 'Carbs & Grains', calories: 340, proteinG: 4, carbsG: 44, fatG: 16, servingLabel: '1 medium order', aliases: ['chips', 'potatoes'] },

  // ================= FRUITS & VEG =================
  { id: 'f-banana', name: 'Banana', category: 'Fruits & Veg', calories: 105, proteinG: 1, carbsG: 27, fatG: 0, servingLabel: '1 medium', aliases: ['fruit'] },
  { id: 'f-apple', name: 'Apple', category: 'Fruits & Veg', calories: 95, proteinG: 0, carbsG: 25, fatG: 0, servingLabel: '1 medium', aliases: ['fruit'] },
  { id: 'f-avocado', name: 'Avocado', category: 'Fruits & Veg', calories: 120, proteinG: 2, carbsG: 6, fatG: 11, servingLabel: '1/2 medium avocado', aliases: ['guac'] },
  { id: 'f-blueberries', name: 'Fresh Blueberries', category: 'Fruits & Veg', calories: 85, proteinG: 1, carbsG: 21, fatG: 0, servingLabel: '1 cup (148g)', aliases: ['berries'] },
  { id: 'f-orange', name: 'Orange', category: 'Fruits & Veg', calories: 65, proteinG: 1, carbsG: 16, fatG: 0, servingLabel: '1 medium', aliases: ['citrus'] },
  { id: 'f-mango', name: 'Sliced Mango', category: 'Fruits & Veg', calories: 100, proteinG: 1, carbsG: 25, fatG: 1, servingLabel: '1 cup (165g)', aliases: ['tropical fruit'] },
  { id: 'f-broccoli', name: 'Steamed Broccoli', category: 'Fruits & Veg', calories: 55, proteinG: 4, carbsG: 11, fatG: 1, servingLabel: '1 cup', aliases: ['veggies', 'greens'] },
  { id: 'f-mixed-salad', name: 'Mixed Green Salad (Light Dressing)', category: 'Fruits & Veg', calories: 90, proteinG: 3, carbsG: 9, fatG: 5, servingLabel: '1 side bowl', aliases: ['lettuce', 'greens'] },

  // ================= SNACKS =================
  { id: 'f-almonds', name: 'Roasted Almonds', category: 'Snacks', calories: 170, proteinG: 6, carbsG: 6, fatG: 15, servingLabel: '1 handful (28g)', aliases: ['nuts'] },
  { id: 'f-peanut-butter', name: 'Peanut Butter', category: 'Snacks', calories: 95, proteinG: 4, carbsG: 3, fatG: 8, servingLabel: '1 tbsp (16g)', aliases: ['pb', 'spread'] },
  { id: 'f-protein-bar', name: 'Protein Bar', category: 'Snacks', calories: 210, proteinG: 20, carbsG: 22, fatG: 7, servingLabel: '1 bar', aliases: ['energy bar'] },
  { id: 'f-potato-chips', name: 'Potato Chips', category: 'Snacks', calories: 160, proteinG: 2, carbsG: 15, fatG: 10, servingLabel: '1 small bag (28g)', aliases: ['crisps', 'lays'] },
  { id: 'f-dark-chocolate', name: 'Dark Chocolate (70%)', category: 'Snacks', calories: 170, proteinG: 2, carbsG: 13, fatG: 12, servingLabel: '3 squares (28g)', aliases: ['chocolate', 'candy'] },
  { id: 'f-popcorn', name: 'Air-Popped Popcorn', category: 'Snacks', calories: 95, proteinG: 3, carbsG: 19, fatG: 1, servingLabel: '3 cups', aliases: ['movie snack'] },
  { id: 'f-hummus-carrots', name: 'Hummus & Baby Carrots', category: 'Snacks', calories: 145, proteinG: 4, carbsG: 18, fatG: 6, servingLabel: '2 tbsp + 1 cup carrots', aliases: ['dip'] },
  { id: 'f-cookie', name: 'Chocolate Chip Cookie', category: 'Snacks', calories: 180, proteinG: 2, carbsG: 24, fatG: 9, servingLabel: '1 medium cookie', aliases: ['biscuit', 'dessert'] },
  { id: 'f-ice-cream', name: 'Vanilla Ice Cream', category: 'Snacks', calories: 210, proteinG: 4, carbsG: 24, fatG: 11, servingLabel: '1 scoop (100g)', aliases: ['dessert', 'gelato'] },
  { id: 'f-rice-cakes', name: 'Plain Rice Cakes', category: 'Snacks', calories: 70, proteinG: 2, carbsG: 14, fatG: 0, servingLabel: '2 cakes', aliases: ['light snack'] },

  // ================= DRINKS =================
  { id: 'f-black-coffee', name: 'Black Coffee / Americano', category: 'Drinks', calories: 5, proteinG: 0, carbsG: 0, fatG: 0, servingLabel: '1 cup (240ml)', aliases: ['coffee', 'espresso'] },
  { id: 'f-iced-latte', name: 'Iced Latte (2% Milk)', category: 'Drinks', calories: 130, proteinG: 8, carbsG: 13, fatG: 5, servingLabel: '1 medium (350ml)', aliases: ['coffee', 'starbucks', 'milk coffee'] },
  { id: 'f-boba-tea', name: 'Milk Tea with Boba', category: 'Drinks', calories: 340, proteinG: 3, carbsG: 62, fatG: 9, servingLabel: '1 medium cup', aliases: ['bubble tea', 'milk tea'] },
  { id: 'f-cola', name: 'Cola Soda', category: 'Drinks', calories: 140, proteinG: 0, carbsG: 39, fatG: 0, servingLabel: '1 can (355ml)', aliases: ['coke', 'pepsi', 'soda', 'soft drink'] },
  { id: 'f-orange-juice', name: 'Orange Juice', category: 'Drinks', calories: 110, proteinG: 2, carbsG: 26, fatG: 0, servingLabel: '1 glass (240ml)', aliases: ['oj', 'juice'] },
  { id: 'f-green-tea', name: 'Unsweetened Green Tea', category: 'Drinks', calories: 0, proteinG: 0, carbsG: 0, fatG: 0, servingLabel: '1 cup (240ml)', aliases: ['tea', 'matcha'] },
  { id: 'f-fruit-smoothie', name: 'Berry Banana Smoothie', category: 'Drinks', calories: 240, proteinG: 6, carbsG: 48, fatG: 3, servingLabel: '1 tall glass (350ml)', aliases: ['smoothie'] },
  { id: 'f-beer', name: 'Regular Lager Beer', category: 'Drinks', calories: 150, proteinG: 1, carbsG: 13, fatG: 0, servingLabel: '1 bottle/can (355ml)', aliases: ['alcohol', 'drink'] },
];
