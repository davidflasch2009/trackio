import { expect, test } from "vite-plus/test";
import { afterLog, dayView, healthLine, mealTitle, type MealPanel } from "./day.ts";
import type { Data } from "./diary.ts";
import { translator } from "./i18n.ts";
import { settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { metric } from "./units.ts";

const now = new Date(2026, 11, 10, 12);

test("dayView is computed once per docs, day and minute", () => {
  const docs: Doc<Data>[] = [];
  const view = dayView(docs, "2026-12-10", now);
  expect(dayView(docs, "2026-12-10", new Date(now))).toBe(view);
  expect(dayView([], "2026-12-10", now)).not.toBe(view);
  expect(dayView(docs, "2026-12-11", now).planned).toBe(true);
  expect(dayView(docs, "2026-12-10", new Date(now.getTime() + 60_000))).not.toBe(view);
});

test("healthLine lists only what was recorded", () => {
  const t = translator("en");
  expect(healthLine(t, "en", metric, { kind: "health", day: "2026-12-10" })).toEqual([]);
  expect(
    healthLine(t, "en", metric, {
      kind: "health",
      day: "2026-12-10",
      bed: "23:00",
      wake: "06:20",
      steps: 4000,
    }),
  ).toEqual([t("health.slept", { hours: 7.3 }), t("health.stepCount", { steps: 4000 })]);
});

test("mealTitle names the meal until a food is picked", () => {
  const t = translator("en");
  const settings = settingsOf([]);
  expect(mealTitle(t, settings, { meal: "lunch", step: "add" })).toBe(t("meal.lunch"));
  expect(mealTitle(t, settings, { meal: "lunch", step: "new", name: "x" })).toBe(t("food.new"));
});

test("afterLog returns to an empty search, or to where the food was opened from", () => {
  const list: MealPanel = { meal: "lunch", step: "list" };
  const add: MealPanel = { meal: "lunch", step: "add", query: "apple", back: list };
  const food = { name: "Apple", per100g: { kcal: 52, protein: 0, fat: 0, carbs: 14 } };
  expect(afterLog({ meal: "lunch", step: "amount", food, back: add })).toEqual({
    ...add,
    query: "",
  });
  expect(afterLog({ meal: "lunch", step: "amount", food, back: list })).toBe(list);
  expect(afterLog({ meal: "lunch", step: "amount", food })).toBeNull();
});
