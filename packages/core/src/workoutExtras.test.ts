import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import {
  barbellPlates,
  estimatedMaxHr,
  heartZones,
  hiitState,
  hiitWorkout,
  muscleZone,
  toggleHiit,
  prependWarmupSets,
  trainingScore,
  type TrainingScore,
  warmupSets,
  workoutScore,
  zoneMinutes,
} from "./workoutExtras.ts";
import { addDraftExercise, startDraft, workoutStats, type Workout } from "./workouts.ts";
import { exerciseById } from "./exercises.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("barbell plate calculator and warmup generator work in the user's unit", () => {
  const plates = barbellPlates(100, 20, "kg");
  expect(plates.achieved).toBe(100);
  expect(plates.diff).toBe(0);
  expect(plates.perSide).toEqual([
    { plate: 25, count: 1 },
    { plate: 15, count: 1 },
  ]);
  expect(barbellPlates(63, 20, "kg")).toMatchObject({ achieved: 62.5, diff: 0.5 });
  expect(barbellPlates(225, 45, "lb")).toMatchObject({
    achieved: 225,
    perSide: [{ plate: 45, count: 2 }],
  });

  expect(warmupSets(100, 20, 2.5).map((s) => [s.weight, s.reps])).toEqual([
    [20, 10],
    [55, 6],
    [72.5, 4],
    [85, 2],
  ]);
  expect(warmupSets(225, 45, 5).map((s) => s.weight)).toEqual([45, 125, 160, 190]);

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
  const t0 = 1_000_000;
  const at = (sec: number) => t0 + sec * 1000;
  const run = { startedAt: t0 };
  expect(hiitState(tabata, undefined, t0)).toMatchObject({
    phase: "work",
    remainingSec: 20,
    totalSec: 230,
    running: false,
  });
  expect(hiitState(tabata, run, at(20))).toMatchObject({
    phase: "rest",
    round: 1,
    remainingSec: 10,
  });
  expect(hiitState(tabata, run, at(30))).toMatchObject({ phase: "work", round: 2, running: true });
  expect(hiitState(tabata, run, at(999))).toMatchObject({
    phase: "done",
    round: 8,
    running: false,
  });
  expect(hiitState({ workSec: 0, restSec: -3, rounds: Number.NaN }, undefined, t0).totalSec).toBe(
    1,
  );

  const paused = toggleHiit(tabata, run, at(25));
  expect(hiitState(tabata, paused, at(500))).toMatchObject({ elapsedSec: 25, running: false });
  const resumed = toggleHiit(tabata, paused, at(500));
  expect(hiitState(tabata, resumed, at(505))).toMatchObject({
    elapsedSec: 30,
    phase: "work",
    round: 2,
  });
  expect(toggleHiit(tabata, run, at(999))).toEqual({ startedAt: at(999) });

  const now = new Date("2026-12-07T10:00:00").getTime();
  expect(hiitWorkout(tabata, paused, now, "HIIT")).toMatchObject({
    sport: "hiit",
    day: "2026-12-07",
    durationSec: 25,
    startedAt: now - 25_000,
    endedAt: now,
    notes: "20s / 10s × 8",
  });
  expect(hiitWorkout({ workSec: 2, restSec: 0, rounds: 0 }, undefined, now, "HIIT")).toMatchObject({
    durationSec: 2,
    notes: "2s / 0s × 1",
  });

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

const benchDay = (id: string, day: string, kg: number, extra: Partial<Workout> = {}) =>
  doc(id, {
    kind: "workout",
    day,
    sport: "strength",
    name: id,
    startedAt: new Date(`${day}T10:00:00`).getTime(),
    durationSec: 3600,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: Array.from({ length: 3 }, () => ({ weightKg: kg, reps: 8, done: true })),
      },
    ],
    ...extra,
  });

const climbing = [
  benchDay("a", "2026-11-20", 60),
  benchDay("b", "2026-11-27", 62.5),
  benchDay("c", "2026-12-04", 65),
];

const profile = (aim: "lose" | "keep", experience?: "beginner" | "intermediate") =>
  doc("profile", {
    kind: "profile",
    activity: "light",
    aim,
    targets: {},
    ...(experience ? { training: { experience } } : {}),
  });

test.each<[string, Doc<Data>[], Partial<TrainingScore>]>([
  ["2 pr sessions, no profile", climbing, { sessions28d: 3, prs28d: 2, progression: 28 }],
  [
    "beginners are expected more prs",
    [...climbing, profile("keep", "beginner")],
    { progression: 21 },
  ],
  ["a cut halves the expected prs", [...climbing, profile("lose")], { progression: 35 }],
  [
    "empty workouts are no sessions",
    [...climbing, benchDay("e", "2026-12-05", 0, { entries: [] })],
    { sessions28d: 3 },
  ],
  [
    "strength minutes are no cardio",
    [benchDay("long", "2026-12-04", 60, { durationSec: 3 * 3600 })],
    { balance: 0 },
  ],
  [
    "activity minutes are cardio",
    [
      doc("run", {
        kind: "workout",
        day: "2026-12-04",
        sport: "running",
        name: "Run",
        startedAt: 1,
        durationSec: 150 * 60,
      }),
    ],
    { balance: 25 },
  ],
])("trainingScore: %s", (_, docs, expected) => {
  expect(trainingScore(docs, "2026-12-07", "en")).toMatchObject(expected);
});

test("trainingScore is undefined without a real session", () => {
  expect(
    trainingScore([benchDay("e", "2026-12-05", 0, { entries: [] })], "2026-12-07", "en"),
  ).toBeUndefined();
});

test.each<[string, Partial<Workout>, boolean]>([
  ["no duration, no distance", {}, false],
  ["duration only", { durationSec: 1800 }, true],
  ["distance only", { metrics: { distanceM: 5000 } }, true],
])("workoutScore on an activity with %s", (_, extra, scored) => {
  const run = doc("run", {
    kind: "workout",
    day: "2026-12-04",
    sport: "running",
    name: "Run",
    startedAt: 1,
    ...extra,
  });
  expect(workoutScore([run], "run") !== undefined).toBe(scored);
});

test.each<[string, Workout["metrics"], number[]]>([
  ["no heart rate", { distanceM: 5000 }, [0, 0, 0, 0, 0]],
  ["average only, whole duration", { avgHr: 150 }, [0, 0, 30, 0, 0]],
  [
    "splits win over the average",
    {
      avgHr: 150,
      splits: [
        { durationSec: 600, avgHr: 110 },
        { durationSec: 600, avgHr: 185 },
        { durationSec: 600, avgHr: 90 },
        { durationSec: 600 },
      ],
    },
    [10, 0, 0, 0, 10],
  ],
])("zoneMinutes with %s", (_, metrics, minutes) => {
  const run: Workout = {
    kind: "workout",
    day: "2026-12-04",
    sport: "running",
    name: "Run",
    startedAt: 1,
    durationSec: 1800,
    ...(metrics ? { metrics } : {}),
  };
  expect(zoneMinutes(run, 200).map((z) => z.min)).toEqual(minutes);
});
