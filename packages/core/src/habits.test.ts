import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { habitDayId, habitDocs, habitsOn, type Habit } from "./habits.ts";
import type { Doc } from "./store.ts";

const habit = (id: string, patch: Partial<Habit>): Doc<Data> => ({
  id,
  updatedAt: 1,
  data: { kind: "habit", name: id, goal: "build", perWeek: 7, from: "2026-11-30", ...patch },
});
const marks = (id: string, days: Record<string, number>): Doc<Data>[] =>
  Object.entries(days).map(([day, count]) => ({
    id: habitDayId(id, day),
    updatedAt: 1,
    data: { kind: "habitDay", habit: id, day, count },
  }));
const on = (docs: Doc<Data>[], day: string) => habitsOn(docs, day)[0];

test("a daily habit counts its streak in days and an open today does not break it", () => {
  const docs = [
    habit("stretch", {}),
    ...marks("stretch", { "2026-12-07": 1, "2026-12-09": 1, "2026-12-10": 1 }),
  ];
  expect(on(docs, "2026-12-10")).toMatchObject({ today: 1, done: true, streak: 2, unit: "days" });
  expect(on(docs, "2026-12-11")).toMatchObject({ today: 0, done: false, streak: 2 });
  expect(on(docs, "2026-12-12")).toMatchObject({ streak: 0 });
});

test("a weekly build habit counts done days per week and streaks in weeks", () => {
  const docs = [
    habit("gym", { perWeek: 2 }),
    ...marks("gym", { "2026-11-30": 1, "2026-12-02": 1, "2026-12-08": 1 }),
  ];
  expect(on(docs, "2026-12-08")).toMatchObject({ week: 1, done: false, streak: 1, unit: "weeks" });
  const met = [...docs, ...marks("gym", { "2026-12-10": 1 })];
  expect(on(met, "2026-12-10")).toMatchObject({ week: 2, done: true, streak: 2 });
  expect(on(docs, "2026-12-15")).toMatchObject({ streak: 0 });
});

test("a quit habit counts slips: clean days for never, weeks within the limit otherwise", () => {
  const never = [
    habit("snacks", { goal: "quit", perWeek: 0 }),
    ...marks("snacks", { "2026-12-08": 2 }),
  ];
  expect(on(never, "2026-12-08")).toMatchObject({ today: 2, done: false, streak: 0, unit: "days" });
  expect(on(never, "2026-12-11")).toMatchObject({ week: 2, done: true, streak: 3 });
  expect(on(never.slice(0, 1), "2026-12-02")).toMatchObject({ streak: 3 });

  const limited = [
    habit("less", { goal: "quit", perWeek: 2 }),
    ...marks("less", { "2026-12-01": 3, "2026-12-08": 1, "2026-12-09": 1 }),
  ];
  expect(on(limited, "2026-12-09")).toMatchObject({
    week: 2,
    done: true,
    streak: 1,
    unit: "weeks",
  });
  const over = [...limited, ...marks("less", { "2026-12-10": 1 })];
  expect(on(over, "2026-12-10")).toMatchObject({ week: 3, done: false, streak: 0 });
});

test("the trend holds one count per week since the habit started, oldest first", () => {
  const docs = [
    habit("gym", { perWeek: 3 }),
    ...marks("gym", { "2026-12-01": 1, "2026-12-03": 1, "2026-12-09": 1 }),
  ];
  expect(on(docs, "2026-12-10")?.weeks).toEqual([
    { start: "2026-11-30", count: 2 },
    { start: "2026-12-07", count: 1 },
  ]);
  expect(on(docs, "2026-12-10")?.days).toEqual({
    "2026-12-01": 1,
    "2026-12-03": 1,
    "2026-12-09": 1,
  });
});

test("deleting a habit takes its marks along and leaves other habits alone", () => {
  const docs = [
    habit("a", {}),
    habit("b", {}),
    ...marks("a", { "2026-12-01": 1 }),
    ...marks("b", { "2026-12-01": 1 }),
  ];
  expect(habitDocs(docs, "a").map((d) => d.id)).toEqual(["a", habitDayId("a", "2026-12-01")]);
});
