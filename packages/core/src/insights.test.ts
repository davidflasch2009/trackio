import { expect, test } from "vite-plus/test";
import { shiftDay, type Data } from "./diary.ts";
import type { Profile } from "./goals.ts";
import { translator } from "./i18n.ts";
import { healthInsights } from "./insights.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const day = "2026-12-13";
const days = Array.from({ length: 7 }, (_, i) => shiftDay(day, -i));
const profile: Profile = {
  kind: "profile",
  activity: "light",
  aim: "lose",
  targets: {},
  targetWeight: 70,
};

test("health shows nothing it cannot back with data", () => {
  expect(healthInsights(translator("en"), "en", [], day)).toEqual({
    cards: [],
    trends: [],
    goal: undefined,
  });
});

test("health turns a week of logs into a nutrient gap, trends and the goal", () => {
  const docs = [
    doc("profile", profile),
    ...days.flatMap((d, i) => [
      doc(`weight:${d}`, { kind: "weight", day: d, kg: 72.4 }),
      doc(`health:${d}`, { kind: "health", day: d, bed: "23:30", wake: "06:30" }),
      doc(`food:${d}`, {
        kind: "food",
        day: d,
        meal: "lunch",
        grams: 100,
        food: { name: "Rice", per100g: { kcal: 350, protein: 7, carbs: 77, fat: 1, iron: 0.8 } },
      }),
      doc(`journal:${d}`, { kind: "journal", day: d, mood: i < 4 ? 4 : 5 }),
    ]),
    doc("drink:a", {
      kind: "drink",
      day,
      drinkType: "beer",
      name: "Beer",
      volumeMl: 500,
      abv: 5,
    }),
  ];
  const { cards, trends, goal } = healthInsights(translator("en"), "en", docs, day);
  expect(cards).toEqual([
    {
      title: "Nutrients · 7 days",
      text: "Iron is at 6 % of what you need. Foods rich in it close the gap.",
    },
  ]);
  expect(trends.map(({ title, text }) => [title, text])).toEqual([
    ["Weight", "72.4 kg"],
    ["Sleep", "Ø 7 h"],
    ["Alcohol", "1 drink · 6 days without"],
    ["Mood", "Ø 🙂"],
  ]);
  expect(goal).toEqual({ title: "Goal 70 kg", text: "2.4 kg to go", panel: "weight" });
});
