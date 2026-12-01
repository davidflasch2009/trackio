import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { goalsOf, profileId, type Profile } from "./goals.ts";
import type { Doc } from "./store.ts";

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
    carbs: 355,
    fat: 92,
    waterMl: 2750,
  });
  expect(goalsOf(docs, "2026-11-15").goals.kcal).toBe(2910);
});

test("aim shifts kcal and protein; overrides win per value", () => {
  const lose = { ...profile, aim: "lose" as const, targets: { fat: 60, waterMl: undefined } };
  const { goals, suggested } = goalsOf([doc(profileId, lose), ...weighed], "2026-12-01");
  expect(suggested).toMatchObject({ kcal: 2260, protein: 160, fat: 75 });
  expect(goals).toEqual({ ...suggested, fat: 60 });
});
