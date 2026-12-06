import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { burnedKcal, healthId, healthOn, sleptHours } from "./health.ts";
import type { Doc } from "./store.ts";

test("healthOn finds the day's entry or an empty one", () => {
  const docs: Doc<Data>[] = [
    {
      id: healthId("2026-12-01"),
      updatedAt: 1,
      data: { kind: "health", day: "2026-12-01", steps: 8450 },
    },
  ];
  expect(healthOn(docs, "2026-12-01").steps).toBe(8450);
  expect(healthOn(docs, "2026-12-02")).toEqual({ kind: "health", day: "2026-12-02" });
});

test("sleptHours counts from bed to wake across midnight", () => {
  const day = "2026-12-01";
  expect(sleptHours({ kind: "health", day, bed: "23:30", wake: "07:00" })).toBe(7.5);
  expect(sleptHours({ kind: "health", day, bed: "01:15", wake: "09:00" })).toBe(7.75);
  expect(sleptHours({ kind: "health", day, bed: "23:30" })).toBeUndefined();
});

const steps = (day: string, count: number): Doc<Data> => ({
  id: healthId(day),
  updatedAt: 1,
  data: { kind: "health", day, steps: count },
});

test("burnedKcal estimates the day's steps from the latest weight, 70 kg without one", () => {
  const docs: Doc<Data>[] = [
    steps("2026-12-01", 8000),
    steps("2026-12-03", 10_000),
    { id: "w", updatedAt: 1, data: { kind: "weight", day: "2026-12-02", kg: 90 } },
  ];
  expect(burnedKcal(docs, "2026-12-01")).toBe(280);
  expect(burnedKcal(docs, "2026-12-03")).toBe(450);
  expect(burnedKcal(docs, "2026-12-04")).toBe(0);
});
