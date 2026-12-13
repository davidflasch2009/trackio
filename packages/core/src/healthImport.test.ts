import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  importedWorkoutId,
  importedWorkoutsToPut,
  mapExternalSport,
  mergeImportedHealth,
  removeImportedHealthData,
  sleepClockRange,
  sleepWindowMs,
  trackerSummary7d,
} from "./healthImport.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("mapExternalSport normalizes Apple Health and Health Connect activity names", () => {
  expect(mapExternalSport("HKWorkoutActivityTypeRunning")).toBe("running");
  expect(mapExternalSport("traditionalStrengthTraining")).toBe("strength");
  expect(mapExternalSport("EXERCISE_TYPE_BIKING_STATIONARY")).toBe("cycling");
  expect(mapExternalSport("EXERCISE_TYPE_SWIMMING_POOL")).toBe("swimming");
  expect(mapExternalSport("unknown_activity")).toBe("other");
});

test("mergeImportedHealth merges steps and sleep without overwriting manual data", () => {
  const empty = { kind: "health" as const, day: "2026-12-13" };
  const merged = mergeImportedHealth(empty, {
    steps: 8420,
    sleep: { hours: 7.5, bed: "23:00", wake: "06:30" },
  });
  expect(merged).toEqual({
    kind: "health",
    day: "2026-12-13",
    steps: 8420,
    sleepHours: 7.5,
    bed: "23:00",
    wake: "06:30",
  });

  // Idempotent when nothing changes or lower steps arrive
  expect(
    mergeImportedHealth(merged!, {
      steps: 8000,
      sleep: { hours: 7.5, bed: "23:00", wake: "06:30" },
    }),
  ).toBeNull();

  // Higher step count updates, manual bed/wake is preserved
  const manual = {
    kind: "health" as const,
    day: "2026-12-13",
    steps: 5000,
    bed: "22:45",
    wake: "06:15",
  };
  expect(
    mergeImportedHealth(manual, {
      steps: 9100,
      sleep: { hours: 8, bed: "23:00", wake: "07:00" },
    }),
  ).toEqual({
    kind: "health",
    day: "2026-12-13",
    steps: 9100,
    bed: "22:45",
    wake: "06:15",
  });
});

test("sleepClockRange merges overlapping segments into total hours and bed/wake", () => {
  const t1 = new Date("2026-12-12T23:00:00").getTime();
  const t2 = new Date("2026-12-13T03:00:00").getTime();
  const t3 = new Date("2026-12-13T02:30:00").getTime();
  const t4 = new Date("2026-12-13T06:30:00").getTime();
  expect(
    sleepClockRange([
      { startMs: t3, endMs: t4 },
      { startMs: t1, endMs: t2 },
    ]),
  ).toEqual({ hours: 7.5, bed: "23:00", wake: "06:30" });
  expect(sleepClockRange([])).toBeNull();
});

test("sleepWindowMs spans 18:00 previous day to 18:00 current day capped at now", () => {
  const noon = new Date("2026-12-13T12:00:00").getTime();
  expect(sleepWindowMs("2026-12-13", noon)).toEqual({
    startMs: new Date("2026-12-12T18:00:00").getTime(),
    endMs: noon,
  });
});

test("importedWorkoutsToPut deduplicates by externalId and overlapping manual workouts", () => {
  const start = new Date("2026-12-13T08:00:00").getTime();
  const end = new Date("2026-12-13T08:45:00").getTime();
  const existing: Doc<Data>[] = [
    doc(importedWorkoutId("apple_health", "ext-1"), {
      kind: "workout",
      day: "2026-12-13",
      sport: "running",
      name: "Morning Run",
      startedAt: start,
      endedAt: end,
      durationSec: 2700,
      source: { app: "apple_health", externalId: "ext-1" },
    }),
    doc("workout:manual-1", {
      kind: "workout",
      day: "2026-12-13",
      sport: "cycling",
      name: "Ride",
      startedAt: start + 3_600_000,
      endedAt: end + 3_600_000,
      durationSec: 2700,
    }),
  ];

  const toPut = importedWorkoutsToPut(
    existing,
    "apple_health",
    [
      { externalId: "ext-1", sport: "running", startedAt: start, endedAt: end },
      {
        externalId: "ext-2",
        sport: "cycling",
        startedAt: start + 3_600_000 + 60_000,
        endedAt: end + 3_600_000 + 60_000,
      },
      {
        externalId: "ext-3",
        sport: "swimming",
        startedAt: start + 7_200_000,
        endedAt: end + 7_200_000,
        distanceM: 1500,
        kcal: 420,
      },
    ],
    (sport) => sport,
  );

  expect(toPut).toHaveLength(1);
  expect(toPut[0]).toEqual({
    id: importedWorkoutId("apple_health", "ext-3"),
    data: {
      kind: "workout",
      day: "2026-12-13",
      sport: "swimming",
      name: "swimming",
      startedAt: start + 7_200_000,
      endedAt: end + 7_200_000,
      durationSec: 2700,
      metrics: { distanceM: 1500, kcal: 420 },
      source: { app: "apple_health", externalId: "ext-3" },
    },
  });
});

test("mergeImportedHealth, trackerSummary7d and removeImportedHealthData handle tracker metrics", () => {
  const day = "2026-12-13";
  const merged = mergeImportedHealth(
    { kind: "health", day },
    {
      steps: 9000,
      tracker: {
        source: "apple_health",
        restingHr: 52.4,
        hrvMs: 68.2,
        activeKcal: 540,
        vo2Max: 49.36,
        spo2Pct: 98.4,
        sleepStages: { deepMin: 85, remMin: 110, lightMin: 240 },
      },
    },
  );
  expect(merged?.tracker).toEqual({
    source: "apple_health",
    restingHr: 52,
    hrvMs: 68,
    activeKcal: 540,
    vo2Max: 49.4,
    spo2Pct: 98.4,
    sleepStages: { deepMin: 85, remMin: 110, lightMin: 240 },
  });

  const docs: Doc<Data>[] = [
    doc("health:2026-12-13", merged!),
    doc("workout:apple_health:w1", {
      kind: "workout",
      day,
      sport: "running",
      name: "Run",
      startedAt: 1000,
      endedAt: 4000,
      source: { app: "apple_health", externalId: "w1" },
    }),
    doc("workout:manual", {
      kind: "workout",
      day,
      sport: "strength",
      name: "Gym",
      startedAt: 5000,
      endedAt: 8000,
    }),
  ];

  expect(trackerSummary7d(docs, day)).toEqual({
    days: 1,
    avgRestingHr: 52,
    avgHrvMs: 68,
    avgActiveKcal: 540,
    avgVo2Max: 49.4,
    avgSpo2Pct: 98.4,
    avgStress: undefined,
  });

  const removed = removeImportedHealthData(docs, "apple_health");
  expect(removed.healthUpdates).toEqual([
    { id: "health:2026-12-13", data: { kind: "health", day, steps: 9000 } },
  ]);
  expect(removed.workoutRemovals).toEqual(["workout:apple_health:w1"]);
});
