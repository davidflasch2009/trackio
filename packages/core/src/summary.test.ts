import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { profileId } from "./goals.ts";
import type { Doc } from "./store.ts";
import { summary, summaryMarkdown } from "./summary.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const oats = { name: "Oats", per100g: { kcal: 370, protein: 13, carbs: 59, fat: 7 } };
const now = new Date("2026-12-04T16:15:00Z");

test("summary leaves out what was never logged", () => {
  expect(summary([], "2026-12-04", now)).toEqual({
    export_meta: {
      app: "Trackio",
      schema_version: "1.0.0",
      generated_at: "2026-12-04T16:15:00.000Z",
    },
    user_baseline_profile: {
      activity: "light",
      goal: "maintain",
      daily_targets: {
        calories_kcal: 2000,
        protein_g: 100,
        carbs_g: 250,
        fat_g: 70,
        water_ml: 2500,
      },
    },
    today_context: {
      date: "2026-12-04",
      nutrition_logged: {
        calories_kcal: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        open_calories_kcal: 2000,
        open_protein_g: 100,
        foods: [],
      },
      water_ml: 0,
    },
  });
});

test("summary carries profile, goals, the weight trend and the day's food and water", () => {
  const docs = [
    doc(profileId, {
      kind: "profile",
      height: 182,
      born: 2002,
      sex: "male",
      activity: "medium",
      aim: "lose",
      targets: { protein: 170 },
    }),
    doc("w1", { day: "2026-11-26", kind: "weight", kg: 82 }),
    doc("w2", { day: "2026-12-01", kind: "weight", kg: 81.5 }),
    doc("w3", { day: "2026-12-03", kind: "weight", kg: 81.2 }),
    doc("f1", { day: "2026-12-04", kind: "food", meal: "lunch", food: oats, grams: 80 }),
    doc("f2", { day: "2026-12-03", kind: "food", meal: "lunch", food: oats, grams: 500 }),
    doc("h1", { day: "2026-12-04", kind: "water", ml: 500 }),
  ];
  const s = summary(docs, "2026-12-04", now);
  expect(s.user_baseline_profile).toMatchObject({
    age: 24,
    sex: "male",
    height_cm: 182,
    goal: "fat_loss",
    daily_targets: { protein_g: 170 },
  });
  expect(s.weight_and_digestion_summary).toEqual({
    latest_weight_kg: 81.2,
    latest_weight_date: "2026-12-03",
    rolling_7d_avg_kg: 81.35,
    previous_7d_avg_kg: 82,
    weekly_delta_kg: -0.65,
  });
  expect(s.today_context.nutrition_logged).toMatchObject({
    calories_kcal: 296,
    protein_g: 10,
    foods: [{ meal: "Lunch", name: "Oats", grams: 80, calories_kcal: 296 }],
  });
  expect(s.today_context.water_ml).toBe(500);

  const markdown = summaryMarkdown(s);
  expect(markdown).toContain("## User baseline profile\n\n- Age: 24\n");
  expect(markdown).toContain("  - Protein g: 170\n");
  expect(markdown).toContain(
    "- Foods:\n    - Meal: Lunch, Name: Oats, Grams: 80, Calories kcal: 296\n",
  );
  expect(markdown).not.toContain("[object Object]");
  expect(summaryMarkdown(summary([], "2026-12-04", now))).toContain("  - Foods: none\n");
});
