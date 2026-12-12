import { shiftDay, weekOf, type Data } from "./diary.ts";
import type { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";

export const habitGoals = ["build", "quit"] as const;

export type Habit = {
  kind: "habit";
  name: string;
  goal: (typeof habitGoals)[number];
  perWeek: number;
  from: string;
  coach?: false | undefined;
};
export type HabitDay = { kind: "habitDay"; habit: string; day: string; count: number };

export const habitDayId = (habit: string, day: string) => `habitDay:${habit}:${day}`;

export const habitsOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Habit> => doc.data.kind === "habit")
    .sort((a, b) => a.data.from.localeCompare(b.data.from) || a.id.localeCompare(b.id));

export const habitDocs = (docs: Doc<Data>[], id: string) =>
  docs.filter(
    ({ id: docId, data }) => docId === id || (data.kind === "habitDay" && data.habit === id),
  );

const trendWeeks = 8;

export const habitsOn = (docs: Doc<Data>[], day: string) => {
  const counts = new Map<string, Record<string, number>>();
  for (const { data } of docs) {
    if (data.kind !== "habitDay" || data.count <= 0) continue;
    counts.set(data.habit, { ...counts.get(data.habit), [data.day]: data.count });
  }
  return habitsOf(docs).map(({ id, data }) => {
    const days = counts.get(id) ?? {};
    const count = (d: string) => days[d] ?? 0;
    const build = data.goal === "build";
    const daily = build ? data.perWeek >= 7 : data.perWeek <= 0;
    const tally = (start: string) =>
      weekOf(start).reduce((sum, d) => sum + (build ? Math.min(1, count(d)) : count(d)), 0);
    const kept = daily
      ? (d: string) => (build ? count(d) > 0 : count(d) === 0)
      : (d: string) => (build ? tally(d) >= data.perWeek : tally(d) <= data.perWeek);
    const step = daily ? 1 : 7;
    const first = daily ? data.from : (weekOf(data.from)[0] ?? data.from);
    let from = kept(day) ? day : build ? shiftDay(day, -step) : undefined;
    let streak = 0;
    while (from !== undefined && from >= first && kept(from)) {
      streak += 1;
      from = shiftDay(from, -step);
    }
    const monday = weekOf(day)[0] ?? day;
    const weeks = Array.from({ length: trendWeeks }, (_, i) =>
      shiftDay(monday, (i + 1 - trendWeeks) * 7),
    )
      .filter((start) => shiftDay(start, 6) >= data.from)
      .map((start) => ({ start, count: tally(start) }));
    return {
      id,
      habit: data,
      today: count(day),
      week: tally(day),
      done: kept(day),
      streak,
      unit: daily ? "days" : "weeks",
      weeks,
      days,
    } as const;
  });
};

export const habitLine = (
  t: ReturnType<typeof translator>,
  { habit, week, streak }: ReturnType<typeof habitsOn>[number],
) => {
  const target = habit.perWeek;
  if (habit.goal === "quit")
    return target <= 0
      ? t("habit.clean", { count: streak })
      : t("habit.weekQuit", { count: week, target });
  if (target >= 7) return t("habit.streakDays", { count: streak });
  const line = t("habit.weekBuild", { count: week, target });
  return streak ? `${line} · ${t("habit.streakWeeks", { count: streak })}` : line;
};
