import { shiftDay, type Data } from "./diary.ts";
import type { Nutrients } from "./nutrients.ts";
import type { Doc } from "./store.ts";

export const drinkTypes = ["beer", "wine", "spirits", "cocktail"] as const;
export type DrinkType = (typeof drinkTypes)[number];

export type Drink = {
  kind: "drink";
  day: string;
  time?: string | undefined;
  drinkType: DrinkType;
  name: string;
  volumeMl: number;
  abv: number;
};

export const drinkPresets = [
  { id: "beer500", drinkType: "beer", volumeMl: 500, abv: 5 },
  { id: "beer330", drinkType: "beer", volumeMl: 330, abv: 5 },
  { id: "wine200", drinkType: "wine", volumeMl: 200, abv: 12.5 },
  { id: "spritz200", drinkType: "wine", volumeMl: 200, abv: 11 },
  { id: "shot40", drinkType: "spirits", volumeMl: 40, abv: 40 },
  { id: "cocktail250", drinkType: "cocktail", volumeMl: 250, abv: 10 },
] as const;

export type DrinkPreset = (typeof drinkPresets)[number];

const ethanolDensity = 0.789;
export const standardDrinkGrams = 12;

const carbsPer100Ml: Record<DrinkType, number> = {
  beer: 3.5,
  wine: 1.5,
  spirits: 0,
  cocktail: 8,
};

const round1 = (value: number) => Math.round(value * 10) / 10;

export const alcoholGrams = (volumeMl: number, abv: number) =>
  Math.max(0, volumeMl) * (Math.max(0, abv) / 100) * ethanolDensity;

export const standardDrinks = (grams: number) => grams / standardDrinkGrams;

export const drinkCarbs = (volumeMl: number, drinkType: DrinkType) =>
  (Math.max(0, volumeMl) / 100) * carbsPer100Ml[drinkType];

export const drinkKcal = (volumeMl: number, abv: number, drinkType: DrinkType) =>
  Math.round(alcoholGrams(volumeMl, abv) * 7 + drinkCarbs(volumeMl, drinkType) * 4);

export const drinksOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Drink> => doc.data.kind === "drink")
    .sort(
      (a, b) => (a.data.time ?? "").localeCompare(b.data.time ?? "") || a.updatedAt - b.updatedAt,
    );

export const drinksOn = (docs: Doc<Data>[], day: string) =>
  drinksOf(docs).filter(({ data }) => data.day === day);

export const drinkKcalOn = (docs: Doc<Data>[], day: string) =>
  drinksOn(docs, day).reduce(
    (sum, { data }) => sum + drinkKcal(data.volumeMl, data.abv, data.drinkType),
    0,
  );

export const withDrinks = (eaten: Nutrients, drinks: Doc<Drink>[]): Nutrients => {
  if (drinks.length === 0) return eaten;
  let kcal = eaten.kcal;
  let carbs = eaten.carbs;
  for (const { data } of drinks) {
    kcal += drinkKcal(data.volumeMl, data.abv, data.drinkType);
    carbs += drinkCarbs(data.volumeMl, data.drinkType);
  }
  return { ...eaten, kcal, carbs };
};

export type AlcoholPeriod = {
  drinks: number;
  grams: number;
  standardDrinks: number;
  kcal: number;
};

export type AlcoholSummary = {
  today: AlcoholPeriod;
  week: AlcoholPeriod & { alcoholFreeDays: number };
  prevWeek: AlcoholPeriod;
  trend?: "up" | "down" | "steady" | undefined;
  weeklyLimit?: number | undefined;
  limitReached: boolean;
};

const sumPeriod = (list: Doc<Drink>[]): AlcoholPeriod => {
  let grams = 0;
  let kcal = 0;
  for (const { data } of list) {
    grams += alcoholGrams(data.volumeMl, data.abv);
    kcal += drinkKcal(data.volumeMl, data.abv, data.drinkType);
  }
  return {
    drinks: list.length,
    grams: round1(grams),
    standardDrinks: round1(standardDrinks(grams)),
    kcal: Math.round(kcal),
  };
};

export const alcoholSummary = (
  docs: Doc<Data>[],
  day: string,
  weeklyLimit?: number,
): AlcoholSummary => {
  const all = drinksOf(docs);
  const weekFrom = shiftDay(day, -6);
  const prevFrom = shiftDay(day, -13);
  const prevTo = shiftDay(day, -7);

  const todayList = all.filter(({ data }) => data.day === day);
  const weekList = all.filter(({ data }) => data.day >= weekFrom && data.day <= day);
  const prevList = all.filter(({ data }) => data.day >= prevFrom && data.day <= prevTo);

  const today = sumPeriod(todayList);
  const weekBase = sumPeriod(weekList);
  const prevWeek = sumPeriod(prevList);
  const drinkingDays = new Set(weekList.map(({ data }) => data.day)).size;
  const week = { ...weekBase, alcoholFreeDays: 7 - drinkingDays };

  const diff = week.grams - prevWeek.grams;
  const trend =
    week.grams === 0 && prevWeek.grams === 0
      ? undefined
      : Math.abs(diff) <= 6
        ? "steady"
        : diff > 0
          ? "up"
          : "down";

  const limit = weeklyLimit !== undefined && weeklyLimit > 0 ? weeklyLimit : undefined;
  return {
    today,
    week,
    prevWeek,
    ...(trend && { trend }),
    ...(limit !== undefined && { weeklyLimit: limit }),
    limitReached: limit !== undefined && week.standardDrinks >= limit,
  };
};
