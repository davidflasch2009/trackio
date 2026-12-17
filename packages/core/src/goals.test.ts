import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  eatenOn,
  goalsOf,
  needsOnboarding,
  overridesFrom,
  profileId,
  setTarget,
  week,
  weeklyKg,
  splitFor,
  withTrainingNotes,
  type Profile,
} from "./goals.ts";
import { createStore, type Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const profile: Profile = {
  kind: "profile",
  height: 180,
  born: 1996,
  sex: "male",
  activity: "medium",
  aim: "keep",
  targets: {},
};
const weighed = [
  doc("weight:2026-11-01", { day: "2026-11-01", kind: "weight", kg: 90 }),
  doc("weight:2026-12-01", { day: "2026-12-01", kind: "weight", kg: 80 }),
];

test("goalsOf falls back to fixed goals until body data and a weight exist", () => {
  const fixed = { kcal: 2000, protein: 100, carbs: 250, fat: 70, waterMl: 2500 };
  expect(goalsOf([], "2026-12-01")).toMatchObject({ goals: fixed, personal: false });
  expect(goalsOf([doc(profileId, profile)], "2026-12-01").goals).toEqual(fixed);
  expect(
    goalsOf([doc(profileId, { ...profile, sex: undefined }), ...weighed], "2026-12-01").goals,
  ).toEqual(fixed);
});

test("goalsOf suggests from the latest weight on or before the day", () => {
  const docs = [doc(profileId, profile), ...weighed];
  expect(goalsOf(docs, "2026-12-01").personal).toBe(true);
  expect(goalsOf(docs, "2026-12-01").goals).toEqual({
    kcal: 2760,
    protein: 128,
    carbs: 436,
    fat: 56,
    waterMl: 2750,
  });
  expect(goalsOf(docs, "2026-11-15").goals.kcal).toBe(2910);
});

test("aim shifts kcal and protein; overrides win per value", () => {
  const lose = { ...profile, aim: "lose" as const, targets: { fat: 60, waterMl: undefined } };
  const { goals, suggested } = goalsOf([doc(profileId, lose), ...weighed], "2026-12-01");
  expect(suggested).toMatchObject({ kcal: 2260, protein: 160, carbs: 279, fat: 56 });
  expect(goals).toEqual({ ...suggested, fat: 60 });
  expect(weeklyKg("lose")).toBeCloseTo(-0.45);
  expect(weeklyKg("keep")).toBe(0);
  expect(weeklyKg("gain")).toBeCloseTo(0.27);
});

test("week shows each day's kcal against its goal and averages the days with food", () => {
  const bread = { name: "Bread", per100g: { kcal: 250, protein: 0, carbs: 0, fat: 0 } };
  const eat = (day: string, grams: number) =>
    doc(`food:${day}`, { day, kind: "food", meal: "lunch", food: bread, grams });
  const beer = doc("drink:1", {
    kind: "drink",
    day: "2026-12-02",
    drinkType: "beer",
    name: "Beer",
    volumeMl: 500,
    abv: 5,
  });
  const docs = [eat("2026-11-30", 400), eat("2026-12-01", 1200), eat("2026-12-07", 100), beer];
  const { days, average } = week(docs, "2026-12-03");
  expect(days.map((d) => d.kcal)).toEqual([1000, 3000, 208, 0, 0, 0, 0]);
  expect(days[0]).toEqual({ day: "2026-11-30", kcal: 1000, goal: 2000 });
  expect(average).toBe((1000 + 3000 + 208) / 3);
  expect(week([], "2026-12-03").average).toBe(0);
});

test("eatenOn adds the day's drinks and supplement intakes to its food", () => {
  const supplement = doc("supp", {
    kind: "supplement",
    name: "D3",
    dose: 1,
    form: "drop",
    timing: "any",
    every: 1,
    ingredients: [{ name: "Vitamin D", amount: 20, unit: "µg", nutrient: "vitaminD" }],
    periods: [{ from: "2026-12-01" }],
  });
  const docs = [
    supplement,
    doc("intake", { kind: "intake", day: "2026-12-02", supplement: "supp", doses: 2, at: 1 }),
    doc("food", {
      day: "2026-12-02",
      kind: "food",
      meal: "lunch",
      food: { name: "Bread", per100g: { kcal: 250, protein: 8, carbs: 50, fat: 2 } },
      grams: 100,
    }),
    doc("drink", {
      kind: "drink",
      day: "2026-12-02",
      drinkType: "spirits",
      name: "Shot",
      volumeMl: 40,
      abv: 40,
    }),
  ];
  expect(eatenOn(docs, "2026-12-02")).toMatchObject({
    kcal: 250 + 88,
    carbs: 50,
    vitaminD: 40,
    water: 24,
  });
  expect(eatenOn(docs, "2026-12-03")).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
});

test("needsOnboarding only on a device without any data", () => {
  expect(needsOnboarding([])).toBe(true);
  expect(needsOnboarding(weighed)).toBe(false);
  expect(needsOnboarding([doc(profileId, { ...profile, onboarded: true })])).toBe(false);
});

const change = (id: string, value: number, from: string, until: string, updatedAt: number) => ({
  id,
  updatedAt,
  data: { kind: "override", target: "kcal", value, from, until, reason: "Vacation" } as const,
});

test("a temporary goal change applies from its first to its last day, the latest one winning", () => {
  const docs = [
    change("o1", 2400, "2026-12-05", "2026-12-10", 1),
    change("o2", 2600, "2026-12-08", "2026-12-08", 2),
  ];
  expect(goalsOf(docs, "2026-12-04").goals.kcal).toBe(2000);
  expect(goalsOf(docs, "2026-12-05").goals.kcal).toBe(2400);
  expect(goalsOf(docs, "2026-12-08").goals.kcal).toBe(2600);
  expect(goalsOf(docs, "2026-12-10").goals.kcal).toBe(2400);
  expect(goalsOf(docs, "2026-12-11").goals.kcal).toBe(2000);
  expect(overridesFrom(docs, "2026-12-09").map(({ id }) => id)).toEqual(["o1"]);
});

test("withTrainingNotes sets typed notes, clears blank ones and keeps the rest", () => {
  const training = { days: 3, injuries: "knee", avoid: "dips" } as const;
  expect(
    withTrainingNotes(training, { injuries: "knee", weakSpots: " calves ", avoid: " " }),
  ).toEqual({ days: 3, injuries: "knee", weakSpots: "calves" });
});

test("a lasting goal change shows as the own goal until a manual edit of that goal replaces it", async () => {
  const store = createStore<Data>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  await store.put({ kind: "override", target: "kcal", value: 2400, from: "2026-12-05" }, "o1");
  await store.put({ kind: "override", target: "fat", value: 80, from: "2026-12-05" }, "o2");
  expect(goalsOf(store.docs(), "2026-12-04").goals.kcal).toBe(2000);
  const later = goalsOf(store.docs(), "2027-03-01");
  expect([later.goals.kcal, later.own.kcal, later.own.fat]).toEqual([2400, 2400, 80]);
  expect(overridesFrom(store.docs(), "2027-03-01").map(({ id }) => id)).toEqual(["o1", "o2"]);
  await setTarget(store, "kcal", 2100);
  expect(goalsOf(store.docs(), "2027-03-01").goals).toMatchObject({ kcal: 2100, fat: 80 });
  expect(overridesFrom(store.docs(), "2027-03-01").map(({ id }) => id)).toEqual(["o2"]);
});

test("splitFor fits full body to few days, upper/lower to 4 and push/pull/legs to more", () => {
  expect([1, 2, 3, 4, 5, 6, 7].map(splitFor)).toEqual([
    "fullBody",
    "fullBody",
    "fullBody",
    "upperLower",
    "pushPullLegs",
    "pushPullLegs",
    "pushPullLegs",
  ]);
});
