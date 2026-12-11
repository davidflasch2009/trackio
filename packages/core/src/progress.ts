import { onDay, shiftDay, waterMl, type Data } from "./diary.ts";
import { eatenOn, goalsOf, profileOf } from "./goals.ts";
import type { Doc } from "./store.ts";
import { workoutsOf } from "./workouts.ts";

const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : undefined;

export const goalProgress = (docs: Doc<Data>[], day: string) => {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(day, -i - 1));
  const logged = days.filter((d) => onDay(docs, d, "food").length > 0);
  const per = logged.map((d) => ({ eaten: eatenOn(docs, d), goals: goalsOf(docs, d).goals }));
  const { goals } = goalsOf(docs, day);
  return {
    days_with_food_logged: logged.length,
    avg_kcal: average(per.map(({ eaten }) => eaten.kcal)),
    target_kcal: Math.round(goals.kcal),
    days_within_10pct_of_kcal: per.filter(
      ({ eaten, goals: g }) => Math.abs(eaten.kcal - g.kcal) <= g.kcal * 0.1,
    ).length,
    avg_protein_g: average(per.map(({ eaten }) => eaten.protein)),
    target_protein_g: Math.round(goals.protein),
    days_protein_reached: per.filter(({ eaten, goals: g }) => eaten.protein >= g.protein * 0.9)
      .length,
    avg_water_ml: average(days.map((d) => waterMl(onDay(docs, d, "water")))),
    target_water_ml: Math.round(goals.waterMl),
    workouts: workoutsOf(docs).filter(({ data }) => days.includes(data.day)).length,
    planned_workouts_per_week: profileOf(docs).training?.days,
  };
};
