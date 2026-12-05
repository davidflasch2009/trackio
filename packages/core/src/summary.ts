import { onDay, total, waterMl, type Data } from "./diary.ts";
import { goalsOf } from "./goals.ts";
import { mealName, settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { translator } from "./i18n.ts";
import { latestWeight, weekTrend } from "./weight.ts";

const goal = { lose: "fat_loss", keep: "maintain", gain: "muscle_gain" } as const;
const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const t = translator("en");

export const summary = (docs: Doc<Data>[], day: string, now: Date) => {
  const { profile, goals } = goalsOf(docs, day);
  const settings = settingsOf(docs);
  const foods = onDay(docs, day, "food");
  const eaten = total(foods);
  const latest = latestWeight(docs, day);
  const trend = weekTrend(docs, day);
  const before =
    trend.kg !== undefined && trend.delta !== undefined ? trend.kg - trend.delta : undefined;
  return {
    export_meta: { app: "Trackio", schema_version: "1.0.0", generated_at: now.toISOString() },
    user_baseline_profile: {
      ...(profile.born && { age: Number(day.slice(0, 4)) - profile.born }),
      ...(profile.sex && { sex: profile.sex }),
      ...(profile.height && { height_cm: round(profile.height) }),
      activity: profile.activity,
      goal: goal[profile.aim],
      daily_targets: {
        calories_kcal: round(goals.kcal),
        protein_g: round(goals.protein),
        carbs_g: round(goals.carbs),
        fat_g: round(goals.fat),
        water_ml: round(goals.waterMl),
      },
    },
    ...(latest && {
      weight_and_digestion_summary: {
        latest_weight_kg: round(latest.kg, 2),
        latest_weight_date: latest.day,
        ...(trend.kg !== undefined && { rolling_7d_avg_kg: round(trend.kg, 2) }),
        ...(before !== undefined && { previous_7d_avg_kg: round(before, 2) }),
        ...(trend.delta !== undefined && { weekly_delta_kg: round(trend.delta, 2) }),
      },
    }),
    today_context: {
      date: day,
      nutrition_logged: {
        calories_kcal: round(eaten.kcal),
        protein_g: round(eaten.protein),
        carbs_g: round(eaten.carbs),
        fat_g: round(eaten.fat),
        open_calories_kcal: round(goals.kcal - eaten.kcal),
        open_protein_g: round(goals.protein - eaten.protein),
        foods: foods.map(({ data }) => ({
          meal: mealName(t, settings, data.meal),
          name: data.food.name,
          grams: round(data.grams),
          calories_kcal: round((data.food.per100g.kcal * data.grams) / 100),
        })),
      },
      water_ml: round(waterMl(onDay(docs, day, "water"))),
    },
  };
};

type Value = string | number | Value[] | { [key: string]: Value };

const label = (key: string) => key.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase());

const inline = (value: Value): string =>
  Array.isArray(value)
    ? value.map(inline).join(", ")
    : typeof value === "object"
      ? Object.entries(value)
          .map(([key, item]) => `${label(key)}: ${inline(item)}`)
          .join(", ")
      : String(value);

const lines = (value: { [key: string]: Value }, indent: string): string =>
  Object.entries(value)
    .map(([key, item]) =>
      Array.isArray(item) && item.length === 0
        ? `${indent}- ${label(key)}: none`
        : Array.isArray(item)
          ? `${indent}- ${label(key)}:${item.map((entry) => `\n${indent}  - ${inline(entry)}`).join("")}`
          : typeof item === "object"
            ? `${indent}- ${label(key)}:\n${lines(item, `${indent}  `)}`
            : `${indent}- ${label(key)}: ${item}`,
    )
    .join("\n");

export const summaryMarkdown = ({ export_meta, ...sections }: ReturnType<typeof summary>) =>
  [
    "# Trackio summary",
    lines(export_meta, ""),
    ...Object.entries(sections).map(
      ([key, value]: [string, { [key: string]: Value }]) =>
        `## ${label(key)}\n\n${lines(value, "")}`,
    ),
  ].join("\n\n") + "\n";
