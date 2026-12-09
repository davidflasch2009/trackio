import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { exerciseById } from "./exercises.ts";
import { createStore } from "./store.ts";
import { importTrainioBackup, isTrainioBackupText, parseTrainioBackup } from "./trainio.ts";
import { weighIns } from "./weight.ts";
import { activePlanOf, plansOf, templatesOf, workoutsOf } from "./workouts.ts";

const makeStore = async (initial: unknown[] = []) => {
  const s = createStore<Data>({
    load: async () => initial,
    save: async () => {},
    clear: async () => {},
  });
  await s.ready;
  return s;
};

const sampleTrainio = JSON.stringify({
  app: "Trainio",
  version: 1,
  exportedAt: "2026-12-06T18:00:00.000Z",
  data: {
    meta: [{ id: "settings", activePlanId: "p1" }],
    exercises: [
      // Unmodified seed exercise -> skipped
      {
        id: "ex_bankdruecken",
        name: "Bankdrücken",
        category: "push",
        muscles: ["chest", "triceps"],
        equipment: "barbell",
        unit: "kg",
        isCustom: false,
      },
      // Seed exercise with user note -> imported as note override without overwriting localized name
      {
        id: "ex_kniebeuge",
        name: "Kniebeuge",
        category: "legs",
        muscles: ["quads"],
        equipment: "barbell",
        unit: "kg",
        note: "Belt above 100 kg",
      },
      // Seed exercise with only a note -> override keeps every seed field
      { id: "ex_schwimmen", note: "Pool" },
      // Custom exercise -> imported with full metadata
      {
        id: "custom_landmine",
        name: "Landmine Press",
        category: "push",
        muscles: ["shoulders", "chest"],
        equipment: "barbell",
        unit: "weight",
        uni: true,
        isCustom: true,
        updatedAt: 1700000001000,
      },
    ],
    templates: [
      {
        id: "t1",
        name: "Push A",
        exercises: [
          {
            exerciseId: "ex_bankdruecken",
            sets: 3,
            reps: "8-10",
            restSec: 120,
            notes: "Pause 1s",
          },
          { exerciseId: "custom_landmine", sets: 3, reps: "10-12", restSec: 90, uni: true },
        ],
        updatedAt: 1700000002000,
      },
    ],
    plans: [
      {
        id: "p1",
        name: "PPL",
        schedule: ["t1", null, "t1", null, null, null, null],
        updatedAt: 1700000003000,
      },
    ],
    workouts: [
      {
        id: "w1",
        date: "2026-12-05",
        startedAt: 1764928800000,
        endedAt: 1764931500000,
        durationSec: 2700,
        templateId: "t1",
        planId: "p1",
        name: "Push A",
        notes: "Felt great",
        entries: [
          {
            exerciseId: "ex_bankdruecken",
            exerciseName: "Bankdrücken",
            sets: [
              { weightKg: 60, reps: 8, warmup: true, done: true },
              { weightKg: 82.5, reps: 10, rpe: 8, done: true },
              { weightKg: 82.5, reps: 9, rpe: 9, done: true },
            ],
          },
          {
            exerciseId: "custom_landmine",
            exerciseName: "Landmine Press",
            uni: true,
            sets: [{ weightKg: 25, reps: 12, repsR: 11, done: true }],
          },
        ],
        updatedAt: 1764931500000,
      },
    ],
    progress: [
      { id: "pr1", date: "2026-12-05", bodyWeightKg: 78.4, updatedAt: 1764920000000 },
      { id: "pr2", date: "2026-12-06", bodyWeightKg: 78.1, updatedAt: 1765006400000 },
    ],
  },
});

test("imports Trainio and legacy GymLog JSON backups idempotently", async () => {
  expect(isTrainioBackupText(sampleTrainio)).toBe(true);
  expect(isTrainioBackupText('{"format":"trackio","docs":[]}')).toBe(false);
  expect(isTrainioBackupText("not json")).toBe(false);

  const store = await makeStore();
  // Pre-existing Trackio weigh-in on 2026-12-06 must NOT be overwritten
  await store.put({ kind: "weight", day: "2026-12-06", kg: 79.0 }, "weight:2026-12-06");

  const first = await importTrainioBackup(store, sampleTrainio, "en");
  expect(first).toEqual({
    total: 7,
    exercises: 3,
    templates: 1,
    plans: 1,
    workouts: 1,
    weights: 1,
  });

  // Seed exercise note override preserves localized seed name
  const squat = exerciseById(store.docs(), "ex_kniebeuge", "en")!;
  expect(squat.name).toBe("Squat");
  expect(squat.note).toBe("Belt above 100 kg");
  expect(exerciseById(store.docs(), "ex_schwimmen", "en")).toEqual({
    ...exerciseById([], "ex_schwimmen", "en"),
    note: "Pool",
  });

  // Custom exercise imported cleanly
  const landmine = exerciseById(store.docs(), "custom_landmine", "en")!;
  expect(landmine.name).toBe("Landmine Press");
  expect(landmine.unit).toBe("kg");
  expect(landmine.unilateral).toBe(true);

  // Template + plan linked with active flag
  const tpls = templatesOf(store.docs());
  expect(tpls).toHaveLength(1);
  expect(tpls[0]?.data.exercises[0]?.note).toBe("Pause 1s");

  const active = activePlanOf(store.docs());
  expect(active?.data.name).toBe("PPL");
  expect(active?.data.schedule[0]).toBe(tpls[0]?.id);
  expect(active?.data.schedule[1]).toBeNull();

  // Workout linked with Trainio source metadata
  const workouts = workoutsOf(store.docs());
  expect(workouts).toHaveLength(1);
  expect(workouts[0]?.data.source).toEqual({ app: "trainio", externalId: "w1" });
  expect(workouts[0]?.data.templateId).toBe(tpls[0]?.id);
  expect(workouts[0]?.data.entries?.[1]?.sets[0]).toMatchObject({
    weightKg: 25,
    reps: 12,
    repsR: 11,
  });

  // Bodyweight imported for 12-05, existing 12-06 kept untouched
  const weights = weighIns(store.docs());
  expect(weights).toEqual([
    { kind: "weight", day: "2026-12-05", kg: 78.4 },
    { kind: "weight", day: "2026-12-06", kg: 79.0 },
  ]);

  // Re-importing the exact same backup is 100% idempotent (0 new docs)
  const second = await importTrainioBackup(store, sampleTrainio, "en");
  expect(second.total).toBe(0);
  expect(workoutsOf(store.docs())).toHaveLength(1);
  expect(plansOf(store.docs())).toHaveLength(1);

  // Legacy GymLog app header is accepted too
  const gymlog = sampleTrainio.replace('"Trainio"', '"GymLog"');
  expect(parseTrainioBackup(gymlog, "en", { includeWeight: false }).counts).toMatchObject({
    workouts: 1,
    weights: 0,
  });
});

test("Trainio import does not hijack an existing active Trackio plan", async () => {
  const store = await makeStore();
  await store.put(
    {
      kind: "workoutPlan",
      name: "Current Trackio Plan",
      schedule: [null, null, null, null, null, null, null],
      active: true,
    },
    "plan_existing",
  );

  await importTrainioBackup(store, sampleTrainio, "en");
  expect(activePlanOf(store.docs())?.id).toBe("plan_existing");
  expect(plansOf(store.docs())).toHaveLength(2);
});
