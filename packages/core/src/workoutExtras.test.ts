import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import {
  barbellPlates,
  estimatedMaxHr,
  heartZones,
  hiitStateAt,
  hiitTotalSec,
  muscleZone,
  prependWarmupSets,
  trainingScore,
  warmupSets,
  workoutScore,
} from "./workoutExtras.ts";
import { addDraftExercise, startDraft, workoutStats } from "./workouts.ts";
import { exerciseById } from "./exercises.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("barbell plate calculator and warmup generator produce clean loads", () => {
  const plates = barbellPlates(100, 20);
  expect(plates.achievedKg).toBe(100);
  expect(plates.diffKg).toBe(0);
  expect(plates.perSide).toEqual([
    { plateKg: 25, count: 1 },
    { plateKg: 15, count: 1 },
  ]);

  const odd = barbellPlates(63, 20);
  expect(odd.achievedKg).toBe(62.5);
  expect(odd.diffKg).toBe(0.5);

  const warmups = warmupSets(100, 20);
  expect(warmups.map((s) => [s.weightKg, s.reps, s.warmup])).toEqual([
    [20, 10, true],
    [55, 6, true],
    [72.5, 4, true],
    [85, 2, true],
  ]);

  // Prepending warmups onto a live draft replaces existing warmups without duplicating
  const bench = exerciseById([], "ex_bankdruecken", "en")!;
  let draft = startDraft("Push", 1000);
  draft = addDraftExercise(draft, bench, [], "u1");
  draft = prependWarmupSets(draft, "u1", 100, 20);
  expect(draft.entries[0]?.sets.filter((s) => s.warmup)).toHaveLength(4);
  expect(draft.entries[0]?.sets.filter((s) => !s.warmup)).toHaveLength(3);
});

test("HIIT timer phases, HR zones and muscle set ratings", () => {
  const tabata = { workSec: 20, restSec: 10, rounds: 8 };
  expect(hiitTotalSec(tabata)).toBe(230);
  expect(hiitStateAt(tabata, 0)).toMatchObject({ phase: "work", round: 1, remainingSec: 20 });
  expect(hiitStateAt(tabata, 20)).toMatchObject({ phase: "rest", round: 1, remainingSec: 10 });
  expect(hiitStateAt(tabata, 30)).toMatchObject({ phase: "work", round: 2, remainingSec: 20 });
  expect(hiitStateAt(tabata, 230)).toMatchObject({ phase: "done", round: 8, remainingSec: 0 });

  const profileDocs = [
    doc("profile", { kind: "profile", aim: "keep", activity: "medium", born: 1996, targets: {} }),
  ];
  // 2026 - 1996 = 30 -> 208 - 21 = 187 bpm
  const maxHr = estimatedMaxHr(profileDocs, "2026-12-07");
  expect(maxHr).toBe(187);
  const zones = heartZones(maxHr);
  expect(zones).toHaveLength(5);
  expect(zones[1]).toMatchObject({ zone: 2, minPct: 60, maxPct: 70 });

  expect(muscleZone(0)).toBe("none");
  expect(muscleZone(4)).toBe("low");
  expect(muscleZone(8)).toBe("good");
  expect(muscleZone(14)).toBe("optimal");
  expect(muscleZone(24)).toBe("high");
});

test("workoutScore and trainingScore derive meaningful 0-100 scores", () => {
  const t1 = new Date("2026-12-01T10:00:00").getTime();
  const t2 = new Date("2026-12-07T10:00:00").getTime();
  const docs: Doc<Data>[] = [
    doc("w1", {
      kind: "workout",
      day: "2026-12-01",
      sport: "strength",
      name: "Push 1",
      startedAt: t1,
      durationSec: 2700,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: Array.from({ length: 6 }, () => ({ weightKg: 80, reps: 8, rpe: 8, done: true })),
        },
      ],
    }),
    doc("w2", {
      kind: "workout",
      day: "2026-12-07",
      sport: "strength",
      name: "Push 2",
      startedAt: t2,
      durationSec: 2700,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: Array.from({ length: 6 }, () => ({ weightKg: 85, reps: 10, rpe: 8.5, done: true })),
        },
      ],
    }),
  ];

  const s1 = workoutScore(docs, "w1")!;
  const s2 = workoutScore(docs, "w2")!;
  expect(s2.score).toBeGreaterThan(s1.score);
  expect(s2.score).toBeGreaterThanOrEqual(80);
  expect(["S", "A"]).toContain(s2.grade);

  const emptyEntries = [
    {
      exerciseId: "ex_bankdruecken",
      exerciseName: "Bench Press",
      sets: Array.from({ length: 3 }, () => ({ weightKg: 80, reps: 0, done: true })),
    },
  ];
  const empty = doc("w3", {
    kind: "workout",
    day: "2026-12-07",
    sport: "strength",
    name: "Empty",
    startedAt: t2 + 1,
    entries: emptyEntries,
  });
  expect(workoutScore([...docs, empty], "w3")).toBeUndefined();
  expect(workoutStats({ entries: emptyEntries, startedAt: 0 }).sets).toBe(0);

  const ts = trainingScore(docs, "2026-12-07", "en")!;
  expect(ts.score).toBeGreaterThan(0);
  expect(ts.score).toBeLessThanOrEqual(100);
  expect(ts.sessions28d).toBe(2);
  expect(ts.prs28d).toBe(1);
});
