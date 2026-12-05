import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { metric } from "./units.ts";
import {
  chart,
  flagsOf,
  latestWeight,
  sameWeighIn,
  weekTrend,
  weighIns,
  weightId,
} from "./weight.ts";

const weigh = (day: string, kg: number): Doc<Data> => ({
  id: weightId(day),
  updatedAt: 1,
  data: { day, kind: "weight", kg },
});
const docs = [
  weigh("2026-12-01", 80.4),
  { id: "w", updatedAt: 2, data: { day: "2026-11-01", kind: "water", ml: 250 } } as Doc<Data>,
  weigh("2026-10-15", 82),
  weigh("2026-11-20", 81.2),
];

test("weighIns lists weights by day; latestWeight is the last one on or before a day", () => {
  expect(weighIns(docs).map((w) => w.day)).toEqual(["2026-10-15", "2026-11-20", "2026-12-01"]);
  expect(latestWeight(docs, "2026-11-30")?.kg).toBe(81.2);
  expect(latestWeight(docs, "2026-12-01")?.kg).toBe(80.4);
  expect(latestWeight(docs, "2026-10-14")).toBeUndefined();
});

test("chart keeps the range ending on a day, places days by date and pads the unit to whole numbers", () => {
  const c = chart(weighIns(docs), "2026-12-01", 30, metric)!;
  expect([c.lo, c.hi]).toEqual([79, 83]);
  expect(c.points.map((p) => p.day)).toEqual(["2026-11-20", "2026-12-01"]);
  expect(c.points[0]!.x).toBeCloseTo(19 / 30);
  expect(c.points[0]!.y).toBeCloseTo(2.2 / 4);
  expect(c.points[1]).toMatchObject({ x: 1, y: expect.closeTo(1.4 / 4) });
  expect(chart(weighIns(docs), "2026-11-19", 30, metric)).toBeUndefined();
  const lb = chart(weighIns(docs), "2026-12-01", 30, { ...metric, weight: "lb" })!;
  expect([lb.lo, lb.hi]).toEqual([176, 181]);
  expect(lb.points[1]!.y).toBeCloseTo((80.4 / 0.45359237 - 176) / 5);
});

test("weekTrend averages the 7 days up to a day and compares them with the 7 days before", () => {
  const ins = [
    weigh("2026-11-16", 82),
    weigh("2026-11-20", 81),
    weigh("2026-11-24", 80.5),
    weigh("2026-11-25", 81.5),
    weigh("2026-11-30", 80),
  ];
  const end = weekTrend(ins, "2026-11-30");
  expect(end.kg).toBeCloseTo(242 / 3);
  expect(end.delta).toBeCloseTo(242 / 3 - 81);
  expect(weekTrend(ins, "2026-11-23")).toEqual({ kg: 81, delta: -1 });
  expect(weekTrend(ins, "2026-11-19")).toEqual({ kg: 82, delta: undefined });
  expect(weekTrend(ins, "2026-12-07")).toEqual({ kg: undefined, delta: undefined });
  expect(weekTrend(ins, "2026-11-15")).toEqual({ kg: undefined, delta: undefined });
});

test("flagsOf names the set flags; sameWeighIn treats a missing fasted flag as not fasted", () => {
  const old = { day: "2026-12-01", kind: "weight", kg: 80 } as const;
  expect(flagsOf(old)).toEqual([]);
  expect(flagsOf({ ...old, fasted: true, bowel: "after" })).toEqual([
    "weight.fasted",
    "weight.after",
  ]);
  expect(sameWeighIn(old, { ...old, fasted: false })).toBe(true);
  expect(sameWeighIn(old, { ...old, time: "07:00" })).toBe(false);
  expect(sameWeighIn({ ...old, bowel: "before" }, { ...old, bowel: "after" })).toBe(false);
  expect(sameWeighIn(undefined, old)).toBe(false);
  expect(sameWeighIn(old, { ...old, stomach: "full" })).toBe(false);
});
