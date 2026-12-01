import type { Profile } from "./goals.ts";
import type { Settings } from "./settings.ts";
import type { Doc } from "./store.ts";

export const meals = ["breakfast", "lunch", "dinner", "snacks"] as const;
export const nutrients = ["kcal", "protein", "carbs", "fat"] as const;

export type Meal = (typeof meals)[number];
export type Nutrient = (typeof nutrients)[number];
export type Nutrients = Record<Nutrient, number>;
export type Food = { name: string; per100g: Nutrients; source?: string };
export type Entry =
  | { day: string; kind: "water"; ml: number }
  | { day: string; kind: "food"; meal: Meal; food: Food; grams: number }
  | { day: string; kind: "weight"; kg: number };
export type Data = Entry | Settings | Profile;
export type EntryDoc<K extends Entry["kind"]> = Doc<Extract<Entry, { kind: K }>>;

const pad = (n: number) => String(n).padStart(2, "0");

export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const shiftDay = (day: string, days: number) => {
  const date = new Date(`${day}T00:00`);
  date.setDate(date.getDate() + days);
  return dayOf(date);
};

export const shiftMonth = (day: string, months: number) => {
  const date = new Date(`${day.slice(0, 8)}01T00:00`);
  date.setMonth(date.getMonth() + months);
  return dayOf(date);
};

const daysFromMonday = (day: string, length: number) => {
  const start = shiftDay(day, -((new Date(`${day}T00:00`).getDay() + 6) % 7));
  return Array.from({ length }, (_, i) => shiftDay(start, i));
};

export const weekOf = (day: string) => daysFromMonday(day, 7);

export const monthGrid = (day: string) => daysFromMonday(`${day.slice(0, 8)}01`, 42);

export const onDay = <K extends Entry["kind"]>(docs: Doc<Data>[], day: string, kind: K) =>
  docs.filter(
    (doc): doc is EntryDoc<K> =>
      doc.data.kind === kind && "day" in doc.data && doc.data.day === day,
  );

export const waterMl = (docs: EntryDoc<"water">[]) =>
  docs.reduce((sum, doc) => sum + doc.data.ml, 0);

const each = <T>(f: (n: Nutrient) => T): Record<Nutrient, T> => ({
  kcal: f("kcal"),
  protein: f("protein"),
  carbs: f("carbs"),
  fat: f("fat"),
});

export const nutrientsOf = (food: Food, grams: number) =>
  each((n) => (food.per100g[n] * grams) / 100);

export const total = (docs: EntryDoc<"food">[]) =>
  each((n) => docs.reduce((sum, { data }) => sum + nutrientsOf(data.food, data.grams)[n], 0));

export const recentFoods = (docs: Doc<Data>[], query = "") => {
  const seen = new Map<string, Food>();
  const needle = query.trim().toLowerCase();
  for (const { data } of docs.toSorted((a, b) => b.updatedAt - a.updatedAt)) {
    if (data.kind !== "food" || !data.food.name.toLowerCase().includes(needle)) continue;
    const key = data.food.source ?? data.food.name.toLowerCase();
    if (!seen.has(key)) seen.set(key, data.food);
  }
  return [...seen.values()];
};

export const parseAmount = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : undefined;
};

export const parseFood = (name: string, per100g: Record<Nutrient, string>): Food | undefined => {
  const values = each((n) => parseAmount(per100g[n] || "0") ?? Number.NaN);
  return name.trim() && !Object.values(values).some(Number.isNaN)
    ? { name: name.trim(), per100g: values }
    : undefined;
};
