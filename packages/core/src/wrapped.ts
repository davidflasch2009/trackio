import { shiftDay, type Data } from "./diary.ts";
import type { Doc } from "./store.ts";

export const wrapped = (docs: Doc<Data>[], from: string, to: string) => {
  const within = (day: string) => day >= from && day <= to;
  let kcal = 0;
  let waterMl = 0;
  let workouts = 0;
  let trainingSec = 0;
  const foods = new Map<string, number>();
  const logged = new Set<string>();
  const weights: { day: string; kg: number }[] = [];
  for (const { data } of docs) {
    if (!("day" in data) || typeof data.day !== "string" || !within(data.day)) continue;
    if (data.kind === "food") {
      kcal += (data.food.per100g.kcal * data.grams) / 100;
      foods.set(data.food.name, (foods.get(data.food.name) ?? 0) + 1);
      logged.add(data.day);
    } else if (data.kind === "water") waterMl += data.ml;
    else if (data.kind === "workout") {
      workouts += 1;
      trainingSec +=
        data.durationSec ?? (data.endedAt ? Math.max(0, data.endedAt - data.startedAt) / 1000 : 0);
    } else if (data.kind === "weight") weights.push({ day: data.day, kg: data.kg });
  }
  let streak = 0;
  for (const day of [...logged].sort()) {
    let length = 1;
    while (logged.has(shiftDay(day, -length))) length += 1;
    streak = Math.max(streak, length);
  }
  weights.sort((a, b) => a.day.localeCompare(b.day));
  const first = weights[0];
  const last = weights.at(-1);
  return {
    daysLogged: logged.size,
    kcal: Math.round(kcal),
    waterMl: Math.round(waterMl),
    workouts,
    trainingMin: Math.round(trainingSec / 60),
    longestStreak: streak,
    topFoods: [...foods]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([name, count]) => ({ name, count })),
    weightChangeKg: first && last && first !== last ? last.kg - first.kg : undefined,
  };
};
