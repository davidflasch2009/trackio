import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { healthId, healthOn, parseClocks, sleptHours } from "./health.ts";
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

test("parseClocks reads a list of times in order and rejects it if one is no time", () => {
  expect(parseClocks("14:30, 8:00;0915")).toEqual(["08:00", "09:15", "14:30"]);
  expect(parseClocks("")).toEqual([]);
  expect(parseClocks("8:00, later")).toBeUndefined();
});
