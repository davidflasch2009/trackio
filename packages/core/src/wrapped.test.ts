import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { wrapped } from "./wrapped.ts";

let n = 0;
const doc = (data: Data): Doc<Data> => ({ id: `d${n++}`, updatedAt: 1, data });
const food = (day: string, name: string, kcal: number) =>
  doc({
    kind: "food",
    day,
    meal: "lunch",
    grams: 100,
    food: { name, per100g: { kcal, protein: 0, carbs: 0, fat: 0 } },
  });

test("wrapped sums the period, ranks foods and finds the longest logging streak", () => {
  const docs = [
    food("2026-01-01", "Oats", 300),
    food("2026-01-02", "Oats", 300),
    food("2026-01-03", "Apple", 50),
    food("2026-01-05", "Oats", 300),
    food("2025-12-31", "Cake", 999),
    doc({ kind: "water", day: "2026-01-01", ml: 1500 }),
    doc({
      kind: "workout",
      day: "2026-01-02",
      sport: "running",
      name: "Run",
      startedAt: 0,
      durationSec: 1800,
    }),
    doc({
      kind: "workout",
      day: "2026-01-04",
      sport: "strength",
      name: "Push",
      startedAt: 0,
      endedAt: 3_600_000,
    }),
    doc({ kind: "weight", day: "2026-01-01", kg: 80 }),
    doc({ kind: "weight", day: "2026-01-05", kg: 78.5 }),
  ];
  expect(wrapped(docs, "2026-01-01", "2026-12-31")).toEqual({
    daysLogged: 4,
    kcal: 950,
    waterMl: 1500,
    workouts: 2,
    trainingMin: 90,
    longestStreak: 3,
    topFoods: [
      { name: "Oats", count: 3 },
      { name: "Apple", count: 1 },
    ],
    weightChangeKg: -1.5,
  });
  expect(wrapped([], "2026-01-01", "2026-12-31")).toMatchObject({
    daysLogged: 0,
    longestStreak: 0,
    weightChangeKg: undefined,
  });
});
