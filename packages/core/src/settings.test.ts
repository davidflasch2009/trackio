import { expect, test } from "vite-plus/test";
import { extras } from "./nutrients.ts";
import { metric } from "./units.ts";
import { translator } from "./i18n.ts";
import { mealName, mealsOn, moveMeal, schemeOf, settingsOf, shownExtras } from "./settings.ts";

test("settingsOf falls back to auto theme, the first accent, no hidden nutrients and metric units, also for settings saved before these existed", () => {
  const fallback = {
    kind: "settings",
    theme: "auto",
    accent: "#1f9d55",
    hidden: [],
    units: metric,
    meals: [{ id: "breakfast" }, { id: "lunch" }, { id: "dinner" }, { id: "snacks" }],
    urineCheck: false,
  };
  expect(settingsOf([])).toEqual(fallback);
  const old = { kind: "settings", theme: "dark", accent: "#ff375f" };
  // @ts-expect-error a doc synced from an older version
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: old }])).toEqual({
    ...old,
    hidden: [],
    units: metric,
    meals: fallback.meals,
    urineCheck: false,
  });
  const partial = { ...old, hidden: [], units: { weight: "lb" } };
  // @ts-expect-error a doc from a version that knew fewer dimensions
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: partial }]).units).toEqual({
    ...metric,
    weight: "lb",
  });
});

test("shownExtras keeps the table order without the hidden ones", () => {
  const shown = shownExtras({ ...settingsOf([]), hidden: ["salt", "fiber"] });
  expect(shown).toEqual(extras.filter((n) => n !== "salt" && n !== "fiber"));
  expect(shown).toHaveLength(extras.length - 2);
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
