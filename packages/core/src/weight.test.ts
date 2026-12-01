import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { chart, latestWeight, weighIns, weightId } from "./weight.ts";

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

test("chart keeps the range ending on a day, places days by date and pads kg to whole numbers", () => {
  const c = chart(weighIns(docs), "2026-12-01", 30)!;
  expect([c.lo, c.hi]).toEqual([79, 83]);
  expect(c.points.map((p) => p.day)).toEqual(["2026-11-20", "2026-12-01"]);
  expect(c.points[0]!.x).toBeCloseTo(19 / 30);
  expect(c.points[0]!.y).toBeCloseTo(2.2 / 4);
  expect(c.points[1]).toMatchObject({ x: 1, y: expect.closeTo(1.4 / 4) });
  expect(chart(weighIns(docs), "2026-11-19", 30)).toBeUndefined();
});
