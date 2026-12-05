import type { Data, Food } from "./diary.ts";
import { addUp, all, type Nutrients } from "./nutrients.ts";
import type { Doc } from "./store.ts";

export type Recipe = {
  kind: "recipe";
  name: string;
  items: { food: Food; grams: number }[];
  servings: number;
  cookedGrams?: number | undefined;
};

export const rawGrams = ({ items }: Recipe) => items.reduce((sum, item) => sum + item.grams, 0);

export const recipeFood = (id: string, recipe: Recipe): Food => {
  const weight = recipe.cookedGrams || rawGrams(recipe);
  const totals = addUp(recipe.items.map((item) => [item.food.per100g, item.grams]));
  const per100g: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const n of all) {
    const value = totals[n];
    if (value !== undefined && weight > 0)
      per100g[n] = Number(((value * 100) / weight).toPrecision(4));
  }
  return {
    name: recipe.name,
    per100g,
    source: `recipe:${id}`,
    ...(weight > 0 && { serving: Math.round(weight / Math.max(recipe.servings, 1)) }),
  };
};

export const recipesOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Recipe> => doc.data.kind === "recipe")
    .sort((a, b) => a.data.name.localeCompare(b.data.name));

export const recipeFoods = (docs: Doc<Data>[], query = "") => {
  const needle = query.trim().toLowerCase();
  return recipesOf(docs)
    .filter(({ data }) => data.name.toLowerCase().includes(needle))
    .map(({ id, data }) => recipeFood(id, data));
};
