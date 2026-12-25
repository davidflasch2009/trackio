import { expect, test } from "vite-plus/test";
import { metric } from "./units.ts";
import { translator } from "./i18n.ts";
import { extras, references, shareOf } from "./nutrients.ts";
import {
  mealName,
  mealsOn,
  moveMeal,
  schemeOf,
  settingsOf,
  shownExtras,
  toggleNutrient,
  workoutFinaleOf,
} from "./settings.ts";

test("settingsOf falls back to auto theme, the first accent, only the macros and metric units, also for settings saved before these existed", () => {
  const fallback = {
    kind: "settings",
    theme: "auto",
    accent: "#1f9d55",
    nutrients: [],
    units: metric,
    meals: [{ id: "breakfast" }, { id: "lunch" }, { id: "dinner" }, { id: "snacks" }],
    urineCheck: false,
    checkinDay: 0,
  };
  expect(settingsOf([])).toEqual(fallback);
  const old = { kind: "settings", theme: "dark", accent: "#ff375f" };
  // @ts-expect-error a doc synced from an older version
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: old }])).toEqual({
    ...old,
    nutrients: [],
    units: metric,
    meals: fallback.meals,
    urineCheck: false,
    checkinDay: 0,
  });
  const partial = { ...old, units: { weight: "lb" } };
  // @ts-expect-error a doc from a version that knew fewer dimensions
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: partial }]).units).toEqual({
    ...metric,
    weight: "lb",
  });
});

test("shownExtras keeps the table order of the checked nutrients; settings that hid some check the rest", () => {
  const checked = { ...settingsOf([]), nutrients: toggleNutrient(settingsOf([]), "salt") };
  expect(shownExtras({ ...checked, nutrients: toggleNutrient(checked, "fiber") })).toEqual([
    "fiber",
    "salt",
  ]);
  expect(toggleNutrient(checked, "salt")).toEqual([]);
  const hid = { kind: "settings", theme: "auto", accent: "#1f9d55", hidden: ["salt"] };
  // @ts-expect-error a doc from the version that stored hidden nutrients
  const migrated = settingsOf([{ id: "settings", updatedAt: 1, data: hid }]);
  expect(shownExtras(migrated)).toEqual(extras.filter((n) => n !== "salt"));
});

test("shareOf measures macros against the goals and the rest against the reference values", () => {
  const goals = { kcal: 2000, protein: 100, carbs: 250, fat: 70 };
  expect(shareOf("protein", 50, goals)).toBe(0.5);
  expect(shareOf("vitaminC", 40, goals)).toBe(40 / references.vitaminC);
  expect(shareOf("iron", undefined, goals)).toBe(0);
});

test("schemeOf follows the system only on auto", () => {
  expect(schemeOf("auto", true)).toBe("dark");
  expect(schemeOf("auto", false)).toBe("light");
  expect(schemeOf("light", true)).toBe("light");
});

const food = (meal: string) => ({
  id: meal,
  updatedAt: 1,
  data: {
    day: "2026-12-01",
    kind: "food" as const,
    meal,
    food: { name: "x", per100g: { kcal: 1, protein: 0, carbs: 0, fat: 0 } },
    grams: 1,
  },
});

test("mealsOn shows removed meals and meals unknown to the settings only on days they were used", () => {
  const settings = {
    ...settingsOf([]),
    meals: [
      { id: "breakfast" },
      { id: "brunch", name: "Brunch", removed: true as const },
      { id: "x1" },
    ],
  };
  expect(mealsOn(settings, [])).toEqual(["breakfast", "x1"]);
  expect(mealsOn(settings, [food("brunch"), food("lunch")])).toEqual([
    "breakfast",
    "brunch",
    "x1",
    "lunch",
  ]);
});

test("mealName prefers the own name, then the translated built-in one", () => {
  const t = translator("de");
  const settings = {
    ...settingsOf([]),
    meals: [{ id: "lunch", name: "Jause" }, { id: "dinner", name: "" }, { id: "x1" }],
  };
  expect(mealName(t, settings, "lunch")).toBe("Jause");
  expect(mealName(t, settings, "dinner")).toBe("Abendessen");
  expect(mealName(t, settings, "snacks")).toBe("Snacks");
  expect(mealName(t, settings, "x1")).toBe("Neue Mahlzeit");
});

test("moveMeal reorders the shown meals and keeps removed ones in place", () => {
  const meals = [{ id: "a" }, { id: "gone", removed: true as const }, { id: "b" }, { id: "c" }];
  expect(moveMeal(meals, 2, 0).map((m) => m.id)).toEqual(["c", "gone", "a", "b"]);
  expect(moveMeal(meals, 0, 1).map((m) => m.id)).toEqual(["b", "gone", "a", "c"]);
});

test("workoutFinaleOf defaults to off and accepts wave or fight", () => {
  expect(workoutFinaleOf(settingsOf([]))).toBe("off");
  expect(workoutFinaleOf({ workoutFinale: "wave" })).toBe("wave");
  expect(workoutFinaleOf({ workoutFinale: "fight" })).toBe("fight");
});
