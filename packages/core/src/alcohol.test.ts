import { expect, test } from "vite-plus/test";
import {
  alcoholGrams,
  alcoholSummary,
  drinkKcal,
  defaultDrink,
  drinkInfo,
  drinksOn,
  standardDrinks,
  withDrinks,
  type Drink,
} from "./alcohol.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";

const drink = (id: string, day: string, patch: Partial<Drink> = {}): Doc<Data> => ({
  id,
  updatedAt: 1,
  data: {
    kind: "drink",
    day,
    drinkType: "beer",
    name: "Beer",
    volumeMl: 500,
    abv: 5,
    ...patch,
  },
});

test("alcoholGrams, standardDrinks and drinkKcal convert drinks accurately", () => {
  const g = alcoholGrams(500, 5);
  expect(g).toBeCloseTo(19.725, 2);
  expect(standardDrinks(g)).toBeCloseTo(1.64, 2);
  expect(drinkKcal(500, 5, "beer")).toBe(Math.round(g * 7 + 17.5 * 4));
  expect(drinkKcal(40, 40, "spirits")).toBe(Math.round(alcoholGrams(40, 40) * 7));
});

test("withDrinks counts drink calories, carbs, alcohol and water into the diary", () => {
  const docs = [
    drink("d1", "2026-12-07", { volumeMl: 500, abv: 5, drinkType: "beer" }),
    drink("d2", "2026-12-07", { volumeMl: 200, abv: 12.5, drinkType: "wine" }),
  ];
  const expectedKcal = drinkKcal(500, 5, "beer") + drinkKcal(200, 12.5, "wine");
  const eaten = withDrinks(
    { kcal: 1500, protein: 120, carbs: 150, fat: 50 },
    drinksOn(docs, "2026-12-07"),
  );
  expect(eaten.kcal).toBe(1500 + expectedKcal);
  expect(eaten.carbs).toBeCloseTo(150 + 17.5 + 3, 2);
  expect(eaten.alcohol).toBeCloseTo(alcoholGrams(500, 5) + alcoholGrams(200, 12.5), 5);
  expect(eaten.water).toBeCloseTo(475 + 175, 5);
});

test("defaultDrink picks the first preset of a type; drinkInfo rounds the preview", () => {
  expect(defaultDrink("wine")).toMatchObject({ volumeMl: 200, abv: 12.5 });
  expect(defaultDrink("spirits")).toMatchObject({ volumeMl: 40, abv: 40 });
  expect(drinkInfo(500, 5, "beer")).toEqual({
    grams: 19.7,
    standardDrinks: 1.6,
    kcal: drinkKcal(500, 5, "beer"),
  });
});

test("alcoholSummary tracks day, week, alcohol-free days, trend and weekly limit", () => {
  const docs = [
    drink("prev", "2026-11-28", { volumeMl: 500, abv: 5 }),
    drink("w1", "2026-12-05", { volumeMl: 500, abv: 5 }),
    drink("w2", "2026-12-05", { volumeMl: 500, abv: 5 }),
    drink("w3", "2026-12-07", { volumeMl: 200, abv: 12.5, drinkType: "wine" }),
  ];
  const info = alcoholSummary(docs, "2026-12-07", 4);
  expect(info.today).toMatchObject({ drinks: 1, grams: 19.7, standardDrinks: 1.6 });
  expect(info.week).toMatchObject({ drinks: 3, alcoholFreeDays: 5 });
  expect(info.week.standardDrinks).toBeGreaterThanOrEqual(4.9);
  expect(info.trend).toBe("up");
  expect(info.weeklyLimit).toBe(4);
  expect(info.limitReached).toBe(true);

  const late = alcoholSummary(docs.slice(1, 3), "2026-12-07");
  expect(late.week.alcoholFreeDays).toBe(2);

  const empty = alcoholSummary([], "2026-12-07", 4);
  expect(empty.week.alcoholFreeDays).toBe(1);
  expect(empty.trend).toBeUndefined();
  expect(empty.limitReached).toBe(false);
});
