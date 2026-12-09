import { expect, test } from "vite-plus/test";
import {
  answered,
  checkinId,
  dueDay,
  followUpQuestions,
  followUpsFor,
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

test("scaleHistory places done check-ins by date on one shared axis, scaled 1–10 to 0–1", () => {
  const docs = [
    checkin("2026-12-06", "done", 8),
    checkin("2026-11-29", "done", 1),
    checkin("2026-11-22", "skipped", 9),
    checkin("2026-11-01", "done"),
  ];
  expect(scaleHistory(docs, "energy")).toEqual([
    { day: "2026-11-29", value: 1, x: 4 / 5, y: 0 },
    { day: "2026-12-06", value: 8, x: 1, y: 7 / 9 },
  ]);
  expect(scaleHistory([stress("2026-11-29", 10)], "stress")).toEqual([
    { day: "2026-11-29", value: 10, x: 0.5, y: 1 },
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
  expect(answered({ ...empty, followUps: { stress: "Work calmed down" } })).toBe(true);
});

const entry = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("followUpsFor picks stress/mood follow-up from the previous done check-in", () => {
  const day = "2026-12-06";
  expect(followUpsFor([], day)).toEqual([]);
  expect(
    followUpsFor(
      [
        entry("c1", {
          kind: "checkin",
          day: "2026-11-29",
          status: "done",
          scales: { stress: 6, mood: 5 },
          plan: {},
        }),
      ],
      day,
    ),
  ).toEqual([]);
  expect(
    followUpsFor(
      [
        entry("c1", {
          kind: "checkin",
          day: "2026-11-29",
          status: "done",
          scales: { stress: 7 },
          plan: {},
        }),
      ],
      day,
    ),
  ).toEqual(["stress"]);
  expect(
    followUpsFor(
      [
        entry("c1", {
          kind: "checkin",
          day: "2026-11-29",
          status: "done",
          scales: { mood: 4 },
          plan: {},
        }),
      ],
      day,
    ),
  ).toEqual(["stress"]);
  expect(
    followUpsFor(
      [
        entry("c1", {
          kind: "checkin",
          day: "2026-11-29",
          status: "skipped",
          scales: { stress: 9 },
          plan: {},
        }),
      ],
      day,
    ),
  ).toEqual([]);
  const stressedOn = (d: string) =>
    followUpsFor(
      [entry("c1", { kind: "checkin", day: d, status: "done", scales: { stress: 9 }, plan: {} })],
      day,
    );
  expect(stressedOn("2026-11-22")).toEqual(["stress"]);
  expect(stressedOn("2026-11-21")).toEqual([]);
});

test("followUpsFor picks digestion follow-up on weight jumps or digestion trouble", () => {
  const day = "2026-12-06";
  // Steady weights and normal stools do not trigger
  expect(
    followUpsFor(
      [
        entry("w0", { kind: "weight", day: "2026-09-01", kg: 90 }),
        entry("w1", { kind: "weight", day: "2026-12-01", kg: 80 }),
        entry("w2", { kind: "weight", day: "2026-12-03", kg: 80.4 }),
        entry("b1", { kind: "bowel", day: "2026-12-02", time: "08:00", consistency: "normal" }),
        entry("b2", { kind: "bowel", day: "2026-12-04", time: "08:00", consistency: "soft" }),
      ],
      day,
    ),
  ).toEqual([]);

  // Consecutive jump >= 1.5 kg in the week
  expect(
    followUpsFor(
      [
        entry("w1", { kind: "weight", day: "2026-12-02", kg: 80 }),
        entry("w2", { kind: "weight", day: "2026-12-03", kg: 81.6 }),
      ],
      day,
    ),
  ).toEqual(["digestion"]);

  // 7-day trend delta >= 1 kg
  expect(
    followUpsFor(
      [
        entry("w1", { kind: "weight", day: "2026-11-26", kg: 80 }),
        entry("w2", { kind: "weight", day: "2026-12-03", kg: 81.1 }),
      ],
      day,
    ),
  ).toEqual(["digestion"]);

  // Two non-normal bowel entries in the week
  expect(
    followUpsFor(
      [
        entry("b1", { kind: "bowel", day: "2026-12-01", time: "08:00", consistency: "soft" }),
        entry("b2", { kind: "bowel", day: "2026-12-03", time: "09:00", consistency: "hard" }),
      ],
      day,
    ),
  ).toEqual(["digestion"]);

  // Extreme Bristol 7 or bloated morning weigh-in
  expect(
    followUpsFor(
      [
        entry("b1", {
          kind: "bowel",
          day: "2026-12-02",
          time: "08:00",
          consistency: "soft",
          bristol: 7,
        }),
      ],
      day,
    ),
  ).toEqual(["digestion"]);
  expect(
    followUpsFor(
      [entry("w1", { kind: "weight", day: "2026-12-04", kg: 80, stomach: "bloated" })],
      day,
    ),
  ).toEqual(["digestion"]);
});

test("followUpsFor picks illness follow-up from the week's health logs and keeps answered keys", () => {
  const day = "2026-12-06";
  expect(
    followUpsFor(
      [
        entry("h0", { kind: "health", day: "2026-11-28", status: "cold" }),
        entry("h1", { kind: "health", day: "2026-12-03", status: "fit" }),
      ],
      day,
    ),
  ).toEqual([]);

  expect(
    followUpsFor([entry("h1", { kind: "health", day: "2026-12-03", status: "cold" })], day),
  ).toEqual(["illness"]);

  expect(
    followUpsFor(
      [entry("h1", { kind: "health", day: "2026-12-04", status: "fit", symptoms: "headache" })],
      day,
    ),
  ).toEqual(["illness"]);

  const saved: CheckIn = {
    kind: "checkin",
    day,
    status: "open",
    scales: {},
    plan: {},
    followUps: { stress: "Still busy" },
  };
  expect(
    followUpQuestions(
      [entry("h1", { kind: "health", day: "2026-12-03", status: "unwell" })],
      saved,
    ),
  ).toEqual(["stress", "illness"]);
});
