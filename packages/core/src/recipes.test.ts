import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { rawGrams, recipeFood, recipeFoods, type Recipe } from "./recipes.ts";
import type { Doc } from "./store.ts";

const pasta = { name: "Pasta", per100g: { kcal: 350, protein: 12, carbs: 70, fat: 1.5, fiber: 3 } };
const sauce = { name: "Tomato sauce", per100g: { kcal: 40, protein: 1.5, carbs: 7, fat: 0.5 } };
const recipe: Recipe = {
  kind: "recipe",
  name: "Pasta al pomodoro",
  items: [
    { food: pasta, grams: 400 },
    { food: sauce, grams: 500 },
  ],
  servings: 4,
};

test("recipeFood spreads the totals over the raw weight, or the cooked weight when given", () => {
  expect(rawGrams(recipe)).toBe(900);
  const raw = recipeFood("r1", recipe);
  expect(raw).toMatchObject({ name: "Pasta al pomodoro", source: "recipe:r1", serving: 225 });
  expect(raw.per100g.kcal).toBeCloseTo((1400 + 200) / 9, 1);
  expect(raw.per100g.fiber).toBeCloseTo(12 / 9, 2);
  const cooked = recipeFood("r1", { ...recipe, cookedGrams: 1600 });
  expect(cooked.per100g.kcal).toBe(100);
  expect(cooked.serving).toBe(400);
});

test("an empty recipe has no serving and no energy", () => {
  const empty = recipeFood("r2", { ...recipe, items: [] });
  expect(empty.per100g).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  expect(empty.serving).toBeUndefined();
});

test("recipeFoods finds recipes by name", () => {
  const docs: Doc<Data>[] = [
    { id: "r1", updatedAt: 1, data: recipe },
    { id: "r2", updatedAt: 1, data: { ...recipe, name: "Overnight oats" } },
  ];
  expect(recipeFoods(docs, "OATS").map((f) => f.source)).toEqual(["recipe:r2"]);
  expect(recipeFoods(docs).map((f) => f.name)).toEqual(["Overnight oats", "Pasta al pomodoro"]);
});
