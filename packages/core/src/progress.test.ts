import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { goalProgress } from "./progress.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const meal = (day: string, kcal: number, protein: number) =>
  doc(`f-${day}`, {
    kind: "food",
    day,
    meal: "lunch",
    food: { name: "Meal", per100g: { kcal, protein, carbs: 0, fat: 0 } },
    grams: 100,
  });

test("goalProgress compares the last 7 full days with the goals", () => {
  const docs = [
    meal("2026-12-10", 2100, 95),
    meal("2026-12-09", 2600, 60),
    meal("2026-12-11", 5000, 0),
    meal("2026-12-01", 5000, 0),
    doc("w1", { kind: "water", day: "2026-12-10", ml: 3500 }),
    doc("t1", { kind: "workout", day: "2026-12-08", sport: "running", name: "Run", startedAt: 1 }),
  ];
  expect(goalProgress(docs, "2026-12-11")).toEqual({
    days_with_food_logged: 2,
    avg_kcal: 2350,
    target_kcal: 2000,
    days_within_10pct_of_kcal: 1,
    avg_protein_g: 78,
    target_protein_g: 100,
    days_protein_reached: 1,
    avg_water_ml: 500,
    target_water_ml: 2500,
    workouts: 1,
    planned_workouts_per_week: undefined,
  });
});
