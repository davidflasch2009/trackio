import { expect, test } from "vite-plus/test";
import {
  answered,
  checkinId,
  dueDay,
  pendingCheckin,
  scaleHistory,
  type CheckIn,
} from "./checkin.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";

test("dueDay is the latest check-in weekday whose evening has begun", () => {
  expect(dueDay(new Date(2026, 11, 6, 18, 0), 0)).toBe("2026-12-06");
  expect(dueDay(new Date(2026, 11, 6, 9, 0), 0)).toBe("2026-11-29");
  expect(dueDay(new Date(2026, 11, 9, 9, 0), 0)).toBe("2026-12-06");
  expect(dueDay(new Date(2026, 11, 9, 9, 0), 3)).toBe("2026-12-02");
  expect(dueDay(new Date(2026, 11, 9, 17, 0), 3)).toBe("2026-12-09");
});

const checkin = (day: string, status: CheckIn["status"], energy?: number): Doc<Data> => ({
  id: checkinId(day),
  updatedAt: 1,
  data: { kind: "checkin", day, status, scales: { energy }, plan: {} },
});

const stress = (day: string, value: number): Doc<Data> => ({
  id: checkinId(day),
  updatedAt: 1,
  data: { kind: "checkin", day, status: "done", scales: { stress: value }, plan: {} },
});

const weighIn = (day: string): Doc<Data> => ({
  id: `weight:${day}`,
  updatedAt: 1,
  data: { kind: "weight", day, kg: 80 },
});

test("pendingCheckin offers the due check-in until it is done or skipped", () => {
  const sunday = new Date(2026, 11, 6, 19, 0);
  const tracked = weighIn("2026-12-01");
  expect(pendingCheckin([tracked], sunday, 0)).toBe("2026-12-06");
  expect(pendingCheckin([tracked, checkin("2026-12-06", "open", 5)], sunday, 0)).toBe("2026-12-06");
  expect(pendingCheckin([tracked, checkin("2026-12-06", "done")], sunday, 0)).toBeUndefined();
  expect(pendingCheckin([tracked, checkin("2026-12-06", "skipped")], sunday, 0)).toBeUndefined();
});

test("pendingCheckin waits until a day before the due day was tracked", () => {
  const sunday = new Date(2026, 11, 6, 19, 0);
  expect(pendingCheckin([], sunday, 0)).toBeUndefined();
  expect(pendingCheckin([weighIn("2026-12-06")], sunday, 0)).toBeUndefined();
  expect(pendingCheckin([checkin("2026-11-29", "done", 5)], sunday, 0)).toBeUndefined();
  expect(pendingCheckin([weighIn("2026-12-05")], sunday, 0)).toBe("2026-12-06");
});

test("scaleHistory places done check-ins on one shared axis, scaled 1–10 to 0–1 with better up", () => {
  const docs = [
    checkin("2026-12-06", "done", 8),
    checkin("2026-11-22", "done", 1),
    checkin("2026-11-29", "skipped", 9),
    checkin("2026-11-15", "done"),
  ];
  expect(scaleHistory(docs, "energy")).toEqual([
    { day: "2026-11-22", value: 1, x: 0.5, y: 0 },
    { day: "2026-12-06", value: 8, x: 1, y: 7 / 9 },
  ]);
  expect(scaleHistory([stress("2026-11-29", 10)], "stress")).toEqual([
    { day: "2026-11-29", value: 10, x: 0.5, y: 0 },
  ]);
});

test("answered sees a check-in once a scale or plan has a value", () => {
  const empty: CheckIn = {
    kind: "checkin",
    day: "2026-12-06",
    status: "open",
    scales: {},
    plan: {},
  };
  expect(answered(empty)).toBe(false);
  expect(answered({ ...empty, scales: { energy: undefined }, plan: { travel: "" } })).toBe(false);
  expect(answered({ ...empty, scales: { energy: 3 } })).toBe(true);
  expect(answered({ ...empty, plan: { travel: "Vienna" } })).toBe(true);
});
