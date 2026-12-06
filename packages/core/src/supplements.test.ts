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
  pause,
  resume,
  stockLeft,
  withSupplements,
  type Supplement,
} from "./supplements.ts";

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
