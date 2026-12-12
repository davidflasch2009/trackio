import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import {
  dueOn,
  dueSupplements,
  fromSupplements,
  intakesOf,
  intakeId,
  lowOn,
  firstMealAt,
  pause,
  resume,
  stockLeft,
  supplementNotices,
  supplementReminders,
  withSupplements,
  type Supplement,
} from "./supplements.ts";
import { notificationPlan } from "./notify.ts";

const d3: Supplement = {
  kind: "supplement",
  name: "D3+K2",
  dose: 1,
  form: "drop",
  timing: "fatty",
  every: 1,
  ingredients: [
    { name: "Vitamin D", amount: 50, unit: "µg", nutrient: "vitaminD" },
    { name: "Vitamin K2", amount: 100, unit: "µg", nutrient: "vitaminK" },
  ],
  periods: [{ from: "2026-11-01", to: "2026-11-20" }, { from: "2026-12-01" }],
};
const intake = (day: string, at: number, doses = 1): Doc<Data> => ({
  id: intakeId("d3", day),
  updatedAt: at,
  data: { kind: "intake", day, supplement: "d3", doses, at },
});

test("dueOn follows the active period and the interval from its start", () => {
  expect(dueOn(d3, "2026-11-10")).toBe(true);
  expect(dueOn(d3, "2026-11-20")).toBe(false);
  expect(dueOn(d3, "2026-11-25")).toBe(false);
  expect(dueOn(d3, "2026-12-03")).toBe(true);
  const weekly = { ...d3, every: 7 } as const;
  expect(dueOn(weekly, "2026-12-08")).toBe(true);
  expect(dueOn(weekly, "2026-12-09")).toBe(false);
});

test("dueSupplements lists what is due on a day and what was taken although not due", () => {
  const docs: Doc<Data>[] = [
    { id: "d3", updatedAt: 1, data: d3 },
    { id: "weekly", updatedAt: 1, data: { ...d3, name: "Weekly", every: 7 } },
    { ...intake("2026-12-02", 1), id: intakeId("weekly", "2026-12-02") },
    intake("2026-12-03", 1),
  ];
  const due = (day: string) => dueSupplements(docs, day).map((s) => [s.id, !!s.taken]);
  expect(due("2026-12-02")).toEqual([
    ["d3", false],
    ["weekly", true],
  ]);
  expect(due("2026-12-03")).toEqual([["d3", true]]);
  expect(due("2026-11-25")).toEqual([]);
  docs.push({ id: "zinc", updatedAt: 1, data: { ...d3, name: "Zinc", timing: "any" } });
  expect(due("2026-12-03").map(([id]) => id)).toEqual(["zinc", "d3"]);
});

test("pause ends the active period on a day, resume starts a new one and keeps the old ones", () => {
  const paused = { ...d3, periods: pause(d3, "2026-12-10") };
  expect(paused.periods).toEqual([d3.periods[0], { from: "2026-12-01", to: "2026-12-10" }]);
  expect(dueOn(paused, "2026-12-10")).toBe(false);
  expect(resume(paused, "2026-12-15")).toEqual([...paused.periods, { from: "2026-12-15" }]);
  expect(resume(d3, "2026-12-15")).toBe(d3.periods);
});

test("stockLeft subtracts doses taken after the stock was counted; lowOn warns a week ahead", () => {
  const counted = { ...d3, stock: { count: 10, at: 100 } };
  const intakes = [
    intake("2026-12-01", 50),
    intake("2026-12-02", 150),
    intake("2026-12-03", 200, 2),
  ];
  const left = stockLeft(counted, intakesOf(intakes, "d3"));
  expect(left).toBe(7);
  expect(lowOn(counted, left)).toBe(true);
  expect(lowOn(counted, 8)).toBe(false);
  expect(lowOn({ ...counted, lowAt: 3 }, 7)).toBe(false);
  expect(stockLeft(d3, [])).toBeUndefined();
});

test("checked-off ingredients add to the day's nutrients", () => {
  const docs: Doc<Data>[] = [
    { id: "d3", updatedAt: 1, data: d3 },
    intake("2026-12-02", 1, 2),
    intake("2026-12-03", 1),
  ];
  const extra = fromSupplements(docs, "2026-12-02");
  expect(extra).toEqual({ vitaminD: 100, vitaminK: 200 });
  expect(
    withSupplements({ kcal: 500, protein: 20, carbs: 50, fat: 10, vitaminD: 2 }, extra),
  ).toEqual({
    kcal: 500,
    protein: 20,
    carbs: 50,
    fat: 10,
    vitaminD: 102,
    vitaminK: 200,
  });
});

const omega: Supplement = { ...d3, name: "Omega-3", timing: "fatty" };
const mag: Supplement = { ...d3, name: "Magnesium", timing: "sleep" };
const creatine: Supplement = { ...d3, name: "Creatine", timing: "any" };
const base: Doc<Data>[] = [
  { id: "d3", updatedAt: 1, data: d3 },
  { id: "omega", updatedAt: 1, data: omega },
  { id: "mag", updatedAt: 1, data: mag },
  { id: "creatine", updatedAt: 1, data: creatine },
];
const at = (hour: number, minute = 0, date = 3) => new Date(2026, 11, date, hour, minute).getTime();
const food = (meal: string, loggedAt: number): Doc<Data> => ({
  id: `food:${meal}`,
  updatedAt: loggedAt,
  data: {
    kind: "food",
    day: "2026-12-03",
    meal,
    grams: 200,
    food: { name: "Eggs", per100g: { kcal: 155, protein: 13, carbs: 1, fat: 11 } },
  },
});

const reasons = (docs: Doc<Data>[], now: number, reminderAt = "20:00") =>
  supplementReminders(docs, "2026-12-03", now, reminderAt).map((r) => [r.id, r.reason]);

test("supplementReminders holds fat-soluble supplements until first meal and catches open ones in the evening", () => {
  expect(reasons(base, at(11))).toEqual([["creatine", "any"]]);
  const lunch = [...base, food("lunch", at(13))];
  expect(reasons(lunch, at(13))).toEqual([
    ["creatine", "any"],
    ["d3", "meal"],
    ["omega", "meal"],
  ]);
  expect(reasons([...lunch, intake("2026-12-03", 3)], at(20, 30))).toEqual([
    ["creatine", "evening"],
    ["omega", "meal"],
    ["mag", "evening"],
  ]);
  expect(reasons(base, at(23), "")).toEqual([["creatine", "any"]]);
});

test("food logged ahead counts as eaten only once its meal has begun", () => {
  const planned = [...base, food("dinner", at(8))];
  expect(firstMealAt(planned, "2026-12-03")).toBe(at(17));
  expect(supplementReminders(planned, "2026-12-03", at(9)).map((r) => r.id)).toEqual(["creatine"]);
  expect(firstMealAt([...base, food("snacks", at(20, 0, 2))], "2026-12-03")).toBe(at(6));
  expect(firstMealAt(base, "2026-12-03")).toBe(Infinity);
});

test("supplementNotices schedules meal and evening reminders ahead; notificationPlan diffs them", () => {
  const titles = { meal: "With food", evening: "Tonight" };
  const notices = supplementNotices(
    [...base, food("dinner", at(8))],
    "2026-12-03",
    "20:00",
    at(9),
    titles,
    2,
  );
  expect(notices.map((n) => [n.id, n.at, n.title, n.body])).toEqual([
    ["trackio-supp-meal:2026-12-03", at(17), "With food", "D3+K2, Omega-3"],
    ["trackio-supp-evening:2026-12-03", at(20), "Tonight", "Creatine, D3+K2, Omega-3, Magnesium"],
    [
      "trackio-supp-evening:2026-12-04",
      at(20, 0, 4),
      "Tonight",
      "Creatine, D3+K2, Omega-3, Magnesium",
    ],
  ]);
  expect(supplementNotices(base, "2026-12-03", "", at(9), titles, 2)).toEqual([]);
  expect(supplementNotices(base, "2026-12-03", "20:00", at(21), titles, 1)).toEqual([]);

  const [meal, evening, tomorrow] = notices;
  if (!meal || !evening || !tomorrow) throw new Error("expected 3 notices");
  const fewer = { ...evening, body: "Creatine" };
  expect(notificationPlan([], notices)).toEqual({ cancel: [], schedule: notices });
  expect(notificationPlan(notices, notices)).toEqual({ cancel: [], schedule: [] });
  expect(notificationPlan(notices, [fewer, tomorrow])).toEqual({
    cancel: [meal.id, evening.id],
    schedule: [fewer],
  });
});
