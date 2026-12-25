import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { exerciseById } from "./exercises.ts";
import { createStore, type Doc } from "./store.ts";
import { imperial, metric, type Units } from "./units.ts";
import {
  activatePlan,
  activityWorkout,
  type ActivityInput,
  activePlanOf,
  addDraftExercise,
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  derivedPace,
  draftFromWorkout,
  e1rm,
  estimateTemplateMinutes,
  exerciseChart,
  exerciseHistory,
  exercisePRs,
  finishDraft,
  formatDistance,
  formatElevation,
  formatDuration,
  formatTimerClock,
  isActivityWorkout,
  isWorkSet,
  isWorkoutDraft,
  loggedActivitySports,
  nextScheduledWorkout,
  removeDraftExercise,
  removeDraftSet,
  repeatWorkout,
  restRemainingSec,
  sportMeta,
  sportWeeklySeries,
  startDraft,
  startDraftFromTemplate,
  suggestProgression,
  templatesOf,
  toggleDraftSetDone,
  trainedExercises,
  trainedExerciseIds,
  updateDraftEntry,
  updateDraftSet,
  weeklyMuscleSets,
  weeklySportBreakdown,
  weeklyVolumeSeries,
  weeklyWorkoutSummary,
  workoutPRs,
  workoutsOf,
  workoutStats,
  withCheck,
  type Workout,
} from "./workouts.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

const t0 = new Date("2026-12-07T09:00:00").getTime();
const bench = exerciseById([], "ex_bankdruecken", "en")!;

const liveDraft = () => {
  let draft = startDraft("Upper A", t0, "strength", 90);
  draft = addDraftExercise(draft, bench, [], "u1");
  draft = updateDraftSet(draft, "u1", 0, { weightKg: 40, reps: 10, warmup: true });
  draft = toggleDraftSetDone(draft, "u1", 0, t0 + 60_000);
  draft = updateDraftSet(draft, "u1", 1, { weightKg: 80, reps: 8, rpe: 8.5 });
  return toggleDraftSetDone(draft, "u1", 1, t0 + 180_000);
};

test("startDraft and addDraftExercise build a draft with default sets", () => {
  const draft = startDraft("Upper A", t0, "strength", 90);
  expect(isWorkoutDraft(draft)).toBe(true);
  expect(finishDraft(draft, t0 + 60_000, "en")).toBeUndefined();
  const withBench = addDraftExercise(draft, bench, [], "u1");
  expect(withBench.entries).toHaveLength(1);
  expect(withBench.entries[0]?.sets).toHaveLength(3);
});

test("toggleDraftSetDone starts the rest timer only after a work set", () => {
  let draft = startDraft("Upper A", t0, "strength", 90);
  draft = addDraftExercise(draft, bench, [], "u1");
  draft = updateDraftSet(draft, "u1", 0, { weightKg: 40, reps: 10, warmup: true });
  draft = toggleDraftSetDone(draft, "u1", 0, t0 + 60_000);
  expect(draft.rest).toBeUndefined();
  expect(liveDraft().rest).toEqual({ startedAt: t0 + 180_000, durationSec: 90 });
});

test("restRemainingSec, adjustRestTimer and clearRestTimer", () => {
  let draft = liveDraft();
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(60);
  draft = adjustRestTimer(draft, 30, t0 + 210_000);
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(90);
  draft = clearRestTimer(draft);
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(0);
});

test("addDraftSet, removeDraftSet and removeDraftExercise", () => {
  let draft = addDraftSet(liveDraft(), "u1");
  expect(draft.entries[0]?.sets).toHaveLength(4);
  draft = removeDraftSet(draft, "u1", 3);
  expect(draft.entries[0]?.sets).toHaveLength(3);
  draft = addDraftExercise(draft, bench, [], "u2");
  draft = removeDraftExercise(draft, "u2");
  expect(draft.entries).toHaveLength(1);
});

test("finishDraft cleans notes, mirrors unilateral reps and marks filled sets done", () => {
  let draft = addDraftExercise(liveDraft(), exerciseById([], "ex_bulgarian", "en")!, [], "u2");
  expect(draft.entries[1]?.uni).toBe(true);
  draft = updateDraftEntry(draft, "u2", { note: "Slow eccentric " });
  expect(draft.entries[1]?.note).toBe("Slow eccentric ");
  draft = updateDraftSet(draft, "u2", 0, { weightKg: 20, reps: 10 });
  draft = toggleDraftSetDone(draft, "u2", 0, t0 + 300_000);

  const saved = finishDraft(draft, t0 + 2_700_000, "en")!;
  expect(saved).toMatchObject({ kind: "workout", sport: "strength", day: "2026-12-07" });
  expect(saved.durationSec).toBe(2700);
  expect(saved.entries).toHaveLength(2);
  expect(saved.entries?.[1]?.sets[0]?.repsR).toBe(10);
  expect(saved.entries?.[1]?.note).toBe("Slow eccentric");
  // 80*8 + 20*(10+10) = 1040, warmup excluded
  expect(workoutStats(saved)).toMatchObject({ sets: 3, workingSets: 2, volumeKg: 1040 });

  let quick = addDraftExercise(startDraft("Quick", t0), bench, [], "q1");
  quick = updateDraftSet(quick, "q1", 0, { weightKg: 60, reps: 10 });
  const quickSaved = finishDraft(quick, t0 + 600_000, "en")!;
  expect(workoutStats(quickSaved)).toMatchObject({ sets: 1, workingSets: 1, volumeKg: 600 });
});

test("withCheck sets, toggles off and drops an empty check", () => {
  const workout: Workout = {
    kind: "workout",
    day: "2026-12-07",
    sport: "running",
    name: "Run",
    startedAt: 1,
  };
  const rated = withCheck(workout, "effort", 7);
  expect(rated.check).toEqual({ effort: 7 });
  expect(withCheck(rated, "joints", "knee").check).toEqual({ effort: 7, joints: "knee" });
  expect(withCheck(rated, "effort", 7)).toEqual(workout);
});

test("addDraftExercise prefills sets from the most recent logged workout", () => {
  const docs = [
    doc("old", {
      kind: "workout",
      day: "2026-12-01",
      sport: "strength",
      name: "Push",
      startedAt: 1000,
      endedAt: 4000,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg: 70, reps: 8, done: true }],
        },
      ],
    }),
    doc("new", {
      kind: "workout",
      day: "2026-12-05",
      sport: "strength",
      name: "Push",
      startedAt: 2000,
      endedAt: 5000,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [
            { weightKg: 82.5, reps: 6, done: true },
            { weightKg: 82.5, reps: 6, done: true },
          ],
        },
      ],
    }),
  ];

  const draft = addDraftExercise(startDraft("Push", 3000), bench, docs, "u1");
  expect(draft.entries[0]?.sets).toEqual([
    { weightKg: 82.5, reps: 6, done: false },
    { weightKg: 82.5, reps: 6, done: false },
  ]);
});

const historyDocs = [
  doc("w1", {
    kind: "workout",
    day: "2026-11-28",
    sport: "strength",
    name: "Old",
    startedAt: 100,
    durationSec: 1800,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [{ weightKg: 80, reps: 5, done: true }],
      },
    ],
  }),
  doc("w2", {
    kind: "workout",
    day: "2026-12-05",
    sport: "strength",
    name: "Push",
    startedAt: 200,
    durationSec: 3600,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [{ weightKg: 80, reps: 8, done: true }],
      },
    ],
  }),
  doc("w3", {
    kind: "workout",
    day: "2026-12-07",
    sport: "running",
    name: "Easy 5k",
    startedAt: 300,
    durationSec: 1500,
    metrics: { distanceM: 5000, avgHr: 148, kcal: 380 },
    source: { app: "health_connect", externalId: "hc-1" },
  }),
];

test("workoutsOf sorts newest first", () => {
  expect(workoutsOf(historyDocs).map((d) => d.id)).toEqual(["w3", "w2", "w1"]);
});

test("weeklyWorkoutSummary sums the last 7 days", () => {
  const week = weeklyWorkoutSummary(historyDocs, "2026-12-07");
  expect(week.sessions).toBe(2);
  expect(week.workingSets).toBe(1);
  expect(week.volumeKg).toBe(640);
  expect(week.durationMin).toBe(85);
});

test("formatTimerClock and formatDuration", () => {
  expect(formatTimerClock(95)).toBe("01:35");
  expect(formatTimerClock(3665)).toBe("1:01:05");
  expect(formatDuration(2700)).toBe("45 min");
  expect(formatDuration(4500)).toBe("1 h 15 min");
});

const tpl = doc("tpl1", {
  kind: "workoutTemplate",
  name: "Push A",
  exercises: [{ exerciseId: "ex_bankdruecken", sets: 3, reps: "8-10", restSec: 120 }],
});

// All 3 working sets hit top of range (10) -> suggest +2.5 kg at bottom of range (8)
const hitTopDocs = [
  tpl,
  doc("w2", {
    kind: "workout",
    day: "2026-12-06",
    sport: "strength",
    name: "Push A",
    startedAt: 2000,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [
          { weightKg: 80, reps: 10, done: true },
          { weightKg: 80, reps: 10, done: true },
          { weightKg: 80, reps: 10, done: true },
        ],
      },
    ],
  }),
];

test("suggestProgression adds a rep below the range and weight at its top", () => {
  // Below top of range -> suggest adding 1 rep
  const belowDocs = [
    tpl,
    doc("w1", {
      kind: "workout",
      day: "2026-12-05",
      sport: "strength",
      name: "Push A",
      startedAt: 1000,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [
            { weightKg: 80, reps: 9, done: true },
            { weightKg: 80, reps: 8, done: true },
            { weightKg: 80, reps: 8, done: true },
          ],
        },
      ],
    }),
  ];
  expect(suggestProgression(belowDocs, bench, "8-10", 3)).toEqual({
    type: "reps",
    weightKg: 80,
    reps: 9,
  });

  expect(suggestProgression(hitTopDocs, bench, "8-10", 3)).toEqual({
    type: "up",
    weightKg: 82.5,
    reps: 8,
  });
});

test("startDraftFromTemplate applies suggestions, plan and rest per exercise", () => {
  const draft = startDraftFromTemplate(
    templatesOf(hitTopDocs)[0]!,
    hitTopDocs,
    "en",
    5000,
    "plan1",
  );
  expect(draft.templateId).toBe("tpl1");
  expect(draft.planId).toBe("plan1");
  expect(draft.entries[0]?.sets[0]).toMatchObject({ weightKg: 82.5, reps: 8, done: false });
  expect(draft.entries[0]?.targetRestSec).toBe(120);

  const afterCheck = toggleDraftSetDone(draft, draft.entries[0]!.uid, 0, 6000);
  expect(afterCheck.rest).toEqual({ startedAt: 6000, durationSec: 120 });
  expect(estimateTemplateMinutes(templatesOf(hitTopDocs)[0]!.data)).toBe(13);
});

test("activatePlan and nextScheduledWorkout across days", async () => {
  const store = createStore<Data>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  await store.put(
    {
      kind: "workoutTemplate",
      name: "Push",
      exercises: [{ exerciseId: "ex_bankdruecken", sets: 3 }],
    },
    "tpl_push",
  );
  await store.put(
    { kind: "workoutTemplate", name: "Pull", exercises: [{ exerciseId: "ex_klimmzug", sets: 3 }] },
    "tpl_pull",
  );
  // Mon=Push, Wed=Pull (2026-12-07 is Monday)
  await store.put(
    {
      kind: "workoutPlan",
      name: "PPL",
      schedule: ["tpl_push", null, "tpl_pull", null, null, null, null],
      active: true,
    },
    "plan_1",
  );
  await store.put(
    {
      kind: "workoutPlan",
      name: "Upper/Lower",
      schedule: [null, "tpl_pull", null, null, null, null, null],
    },
    "plan_2",
  );

  expect(activePlanOf(store.docs())?.id).toBe("plan_1");
  const nextMon = nextScheduledWorkout(store.docs(), "2026-12-07");
  expect(nextMon?.template.id).toBe("tpl_push");
  expect(nextMon?.inDays).toBe(0);

  // Once Push is logged today (Monday), next up skips to Wednesday's Pull
  await store.put({
    kind: "workout",
    day: "2026-12-07",
    sport: "strength",
    name: "Push",
    templateId: "tpl_push",
    startedAt: 1000,
    durationSec: 2400,
  });
  const afterDone = nextScheduledWorkout(store.docs(), "2026-12-07");
  expect(afterDone?.template.id).toBe("tpl_pull");
  expect(afterDone?.inDays).toBe(2);

  // Activating plan_2 clears active on plan_1
  await activatePlan(store, store.docs(), "plan_2");
  expect(activePlanOf(store.docs())?.id).toBe("plan_2");
  expect(nextScheduledWorkout(store.docs(), "2026-12-07")?.inDays).toBe(1);

  // Switching the active plan off leaves no active plan
  await store.put({ kind: "workoutPlan", name: "Upper/Lower", schedule: [] }, "plan_2");
  expect(activePlanOf(store.docs())).toBeUndefined();
  expect(nextScheduledWorkout(store.docs(), "2026-12-07")).toBeUndefined();
});

test("e1rm", () => {
  expect(e1rm(100, 1)).toBe(100);
  expect(e1rm(80, 10)).toBe(106.7);
  expect(e1rm(0, 10)).toBe(0);
});

test("isWorkSet needs a done, non-warmup set with work", () => {
  expect(isWorkSet({ weightKg: 80, reps: 8, done: true })).toBe(true);
  expect(isWorkSet({ durationSec: 60, done: true })).toBe(true);
  expect(isWorkSet({ weightKg: 80, reps: 8, warmup: true, done: true })).toBe(false);
  expect(isWorkSet({ weightKg: 120, reps: 0, done: true })).toBe(false);
  expect(isWorkSet({ weightKg: 80, reps: 8, done: false })).toBe(false);
});

const t1 = new Date("2026-11-30T10:00:00").getTime();
const t2 = new Date("2026-12-04T10:00:00").getTime();
const t3 = new Date("2026-12-07T10:00:00").getTime();

const pushDocs: Doc<Data>[] = [
  doc("w1", {
    kind: "workout",
    day: "2026-11-30",
    sport: "strength",
    name: "Push 1",
    startedAt: t1,
    durationSec: 2700,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [
          { weightKg: 100, reps: 5, warmup: true, done: true },
          { weightKg: 120, reps: 0, done: true },
          { weightKg: 80, reps: 8, done: true },
          { weightKg: 80, reps: 8, done: true },
        ],
      },
    ],
  }),
  doc("w2", {
    kind: "workout",
    day: "2026-12-04",
    sport: "strength",
    name: "Push 2",
    startedAt: t2,
    durationSec: 3000,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [
          { weightKg: 85, reps: 8, done: true },
          { weightKg: 85, reps: 8, done: true },
        ],
      },
    ],
  }),
  doc("w3", {
    kind: "workout",
    day: "2026-12-07",
    sport: "strength",
    name: "Push 3",
    startedAt: t3,
    durationSec: 2400,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [
          { weightKg: 85, reps: 10, done: true },
          { weightKg: 85, reps: 10, done: true },
        ],
      },
    ],
  }),
];

test("workoutPRs and exercisePRs ignore warmups and sets without reps", () => {
  // First workout establishes baseline (no false PRs)
  expect(workoutPRs(pushDocs, "w1")).toEqual([]);
  // Warmup set (100 kg) and the set without reps (120 kg) must be ignored in all-time PRs
  const prs = exercisePRs(pushDocs, "ex_bankdruecken");
  expect(prs.bestWeightKg).toMatchObject({ value: 85, reps: 10, workoutId: "w3" });
  expect(prs.bestE1rmKg).toMatchObject({ value: 113.3, weightKg: 85, reps: 10, workoutId: "w3" });
  expect(prs.bestVolumeKg).toMatchObject({ value: 1700, workoutId: "w3" });

  // w2 beat weight (85 > 80), e1rm, and volume; w3 beat e1rm, reps (10 > 8), and volume
  expect(workoutPRs(pushDocs, "w2").map((p) => p.kind)).toEqual(["e1rm", "weight", "volume"]);
  expect(workoutPRs(pushDocs, "w3").map((p) => p.kind)).toEqual(["e1rm", "reps", "volume"]);
});

test("exercisePRs combines repeated entries of the same exercise within one workout", () => {
  const repeatedDocs = [
    ...pushDocs,
    doc("w4", {
      kind: "workout",
      day: "2026-12-08",
      sport: "strength",
      name: "Push Split",
      startedAt: t3 + 86_400_000,
      durationSec: 2400,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg: 80, reps: 10, done: true }],
        },
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg: 80, reps: 12, done: true }],
        },
      ],
    }),
  ];
  // 80*10 + 80*12 = 1760 kg combined beats w3's 1700 kg
  expect(exercisePRs(repeatedDocs, "ex_bankdruecken").bestVolumeKg).toMatchObject({
    value: 1760,
    workoutId: "w4",
  });
  expect(workoutPRs(repeatedDocs, "w4").map((p) => p.kind)).toEqual(["reps", "volume"]);
});

test("workoutPRs at the same timestamp do not count against each other", () => {
  // Same-timestamp workouts do not count against each other; history agrees
  const sameTimeDocs = [
    ...pushDocs,
    doc("w3_tie", {
      kind: "workout",
      day: "2026-12-07",
      sport: "strength",
      name: "Push 3b",
      startedAt: t3,
      durationSec: 1800,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg: 85, reps: 9, done: true }],
        },
      ],
    }),
  ];
  expect(workoutPRs(sameTimeDocs, "w3").map((p) => p.kind)).toEqual(["e1rm", "reps", "volume"]);
  expect(workoutPRs(sameTimeDocs, "w3_tie").map((p) => p.kind)).toEqual(["e1rm", "reps"]);
  for (const session of exerciseHistory(sameTimeDocs, "ex_bankdruecken")) {
    expect(session.prs).toEqual(workoutPRs(sameTimeDocs, session.workoutId).map((p) => p.kind));
  }
});

test("exerciseHistory and exerciseChart", () => {
  const hist = exerciseHistory(pushDocs, "ex_bankdruecken");
  expect(hist.map((s) => s.workoutId)).toEqual(["w1", "w2", "w3"]);
  expect(hist[0]?.prs).toEqual([]);
  expect(hist[1]?.prs).toContain("weight");
  expect(hist[2]?.prs).toContain("reps");

  const chartMetric = exerciseChart(hist, "e1rm", metric);
  expect(chartMetric?.points).toHaveLength(3);
  expect(chartMetric?.points[2]?.isPr).toBe(true);
  const chartImp = exerciseChart(hist, "weight", imperial);
  expect(chartImp?.points[1]?.value).toBeGreaterThan(180);
});

test("trainedExercises and trainedExerciseIds", () => {
  const trained = trainedExercises(pushDocs, "en");
  expect(trained).toHaveLength(1);
  expect(trained[0]).toMatchObject({
    exerciseId: "ex_bankdruecken",
    sessions: 3,
    bestWeightKg: 85,
  });
  expect([...trainedExerciseIds(pushDocs)]).toEqual(["ex_bankdruecken"]);
});

test("weeklyVolumeSeries buckets by monday", () => {
  // 2026-12-07 is Monday: w1 (Nov 30) & w2 (Dec 4) are in previous week; w3 (Dec 7) is current week
  const weekly = weeklyVolumeSeries(pushDocs, "2026-12-07", 4);
  expect(weekly).toHaveLength(4);
  expect(weekly[2]).toMatchObject({
    weekStart: "2026-11-30",
    sessions: 2,
    sets: 4,
    volumeKg: 2640,
  });
  expect(weekly[3]).toMatchObject({
    weekStart: "2026-12-07",
    sessions: 1,
    sets: 2,
    volumeKg: 1700,
  });
});

test("weeklyMuscleSets counts work sets per muscle", () => {
  // Last 7 days from 2026-12-07 includes w2 (Dec 4) + w3 (Dec 7) = 4 working sets on chest/triceps/shoulders
  const muscles = weeklyMuscleSets(pushDocs, "2026-12-07", "en", 7);
  expect(muscles.find((m) => m.muscle === "chest")?.sets).toBe(4);
  expect(muscles.find((m) => m.muscle === "triceps")?.sets).toBe(4);
  expect(muscles.find((m) => m.muscle === "chest")?.exercises).toEqual([
    { exerciseId: "ex_bankdruecken", name: bench.name, sets: 4 },
  ]);
});

test("draftFromWorkout keeps timing and repeatWorkout starts fresh", () => {
  const startedAt = new Date("2026-12-01T08:00:00").getTime();
  const endedAt = startedAt + 42 * 60_000;
  const saved = doc("w_orig", {
    kind: "workout",
    day: "2026-12-01",
    sport: "strength",
    name: "Upper A",
    startedAt,
    endedAt,
    durationSec: 2520,
    notes: "Felt strong",
    templateId: "t1",
    planId: "p1",
    check: { effort: 7, joints: "none" },
    metrics: { kcal: 300, avgHr: 120 },
    source: { app: "trainio", externalId: "x1" },
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [
          { weightKg: 80, reps: 8, done: true },
          { weightKg: 80, reps: 8, done: true },
        ],
      },
    ],
  });

  const workoutDoc = workoutsOf([saved])[0]!;
  let editDraft = draftFromWorkout(workoutDoc);
  expect(editDraft.editingId).toBe("w_orig");
  // Editing a set must not start a live rest countdown
  editDraft = toggleDraftSetDone(editDraft, editDraft.entries[0]!.uid, 0, startedAt + 86_400_000);
  editDraft = toggleDraftSetDone(editDraft, editDraft.entries[0]!.uid, 0, startedAt + 86_400_000);
  expect(editDraft.rest).toBeUndefined();
  editDraft = updateDraftSet(editDraft, editDraft.entries[0]!.uid, 1, { weightKg: 82.5, reps: 9 });

  // Saving days later preserves original day, startedAt, endedAt and durationSec
  const updated = finishDraft(editDraft, startedAt + 7 * 86_400_000, "en")!;
  expect(updated.day).toBe("2026-12-01");
  expect(updated.startedAt).toBe(startedAt);
  expect(updated.endedAt).toBe(endedAt);
  expect(updated.durationSec).toBe(2520);
  expect(updated).toMatchObject({
    templateId: "t1",
    planId: "p1",
    check: { effort: 7, joints: "none" },
    metrics: { kcal: 300, avgHr: 120 },
    source: { app: "trainio", externalId: "x1" },
  });
  expect(updated.entries?.[0]?.sets[1]).toMatchObject({ weightKg: 82.5, reps: 9, done: true });

  // Repeat starts a fresh live draft with latest sets unchecked
  const now = startedAt + 5 * 86_400_000;
  const repeated = repeatWorkout(workoutDoc, [saved], "en", now);
  expect(repeated.editingId).toBeUndefined();
  expect(repeated.startedAt).toBe(now);
  expect(repeated.name).toBe("Upper A");
  expect(repeated.entries[0]?.sets).toHaveLength(2);
  expect(repeated.entries[0]?.sets[0]).toMatchObject({ weightKg: 80, reps: 8, done: false });
});

test("sportMeta", () => {
  expect(sportMeta("running")).toMatchObject({ group: "endurance", paceMode: "pace_km" });
  expect(sportMeta("cycling")).toMatchObject({ paceMode: "speed", power: true });
  expect(sportMeta("swimming")).toMatchObject({ swimming: true, paceMode: "pace_100m" });
  expect(sportMeta("yoga").paceMode).toBe("none");
});

test("formatDistance and formatElevation in the user's units", () => {
  expect(formatDistance(5250, metric, "en", "running")).toBe("5.25 km");
  expect(formatDistance(1500, metric, "en", "swimming")).toBe("1,500 m");
  expect(formatDistance(5000, imperial, "en", "running")).toBe("3.11 mi");
  expect(formatElevation(305, metric, "en")).toBe("305 m");
  expect(formatElevation(305, imperial, "en")).toBe("1,001 ft");
});

test.each<[Parameters<typeof derivedPace>, ReturnType<typeof derivedPace>]>([
  [["running", 1500, 5000, metric], { label: "05:00 /km", paceSecPerKm: 300 }],
  [["running", 1500, 5000, imperial], { label: "08:03 /mi", paceSecPerKm: 300 }],
  [["cycling", 3600, 28500, metric], { label: "28.5 km/h", speedKmh: 28.5 }],
  [["cycling", 3600, 28500, imperial], { label: "17.7 mph", speedKmh: 28.5 }],
  [["swimming", 1800, 1500, metric], { label: "02:00 /100m" }],
  [["rowing", 1200, 5000, metric], { label: "02:00 /500m" }],
  [["yoga", 3600, 0, metric], undefined],
])("derivedPace %j", (args, expected) => {
  expect(derivedPace(...args)).toEqual(expected);
});

const sportDocs: Doc<Data>[] = [
  doc("run1", {
    kind: "workout",
    day: "2026-12-02",
    sport: "running",
    name: "Morning 5k",
    startedAt: new Date("2026-12-02T07:00:00").getTime(),
    durationSec: 1500,
    metrics: { distanceM: 5000, elevationGainM: 45, avgHr: 152, kcal: 360 },
  }),
  doc("run2", {
    kind: "workout",
    day: "2026-12-07",
    sport: "running",
    name: "Tempo 10k",
    startedAt: new Date("2026-12-07T07:00:00").getTime(),
    durationSec: 2700,
    metrics: { distanceM: 10000, avgHr: 165, kcal: 700 },
  }),
  doc("bike1", {
    kind: "workout",
    day: "2026-12-06",
    sport: "cycling",
    name: "Sunday Ride",
    startedAt: new Date("2026-12-06T09:00:00").getTime(),
    durationSec: 3600,
    metrics: { distanceM: 28000, elevationGainM: 320, avgPowerW: 195, kcal: 680 },
  }),
];

test("isActivityWorkout and loggedActivitySports", () => {
  expect(isActivityWorkout(workoutsOf(sportDocs)[0]!.data)).toBe(true);
  expect(loggedActivitySports(sportDocs)).toEqual(["running", "cycling"]);
});

test("weeklyWorkoutSummary sums distance and kcal of activities", () => {
  expect(weeklyWorkoutSummary(sportDocs, "2026-12-07")).toMatchObject({
    sessions: 3,
    distanceM: 43000,
    kcal: 1740,
  });
});

test("weeklySportBreakdown and sportWeeklySeries", () => {
  const bySport = weeklySportBreakdown(sportDocs, "2026-12-07", 7);
  expect(bySport[0]).toMatchObject({ sport: "running", sessions: 2, distanceM: 15000 });
  expect(bySport[1]).toMatchObject({ sport: "cycling", sessions: 1, distanceM: 28000 });

  const runWeeks = sportWeeklySeries(sportDocs, "running", "2026-12-07", 4);
  expect(runWeeks[2]).toMatchObject({ weekStart: "2026-11-30", sessions: 1, distanceM: 5000 });
  expect(runWeeks[3]).toMatchObject({ weekStart: "2026-12-07", sessions: 1, distanceM: 10000 });
});

const blankActivity: ActivityInput = {
  sport: "running",
  name: "",
  defaultName: "Run",
  day: "2026-12-07",
  durationMin: "",
  distance: "",
  elevation: "",
  avgHr: "",
  maxHr: "",
  kcal: "",
  cadence: "",
  powerW: "",
  laps: "",
  poolLengthM: "25",
  notes: "",
};

test.each<[string, Partial<ActivityInput>, Units, Partial<Workout> | undefined]>([
  ["nothing to save", {}, metric, undefined],
  [
    "km and minutes",
    { durationMin: "30", distance: "5,2", avgHr: "150.4", notes: " easy " },
    metric,
    {
      name: "Run",
      durationSec: 1800,
      notes: "easy",
      metrics: { distanceM: 5200, avgHr: 150 },
    },
  ],
  ["miles", { distance: "1" }, imperial, { metrics: { distanceM: 1609 } }],
  [
    "feet",
    { distance: "1", elevation: "1000" },
    imperial,
    { metrics: { distanceM: 1609, elevationGainM: 305 } },
  ],
  [
    "swim laps",
    { sport: "swimming", laps: "40", poolLengthM: "25", cadence: "80" },
    metric,
    { metrics: { distanceM: 1000, laps: 40, poolLengthM: 25 } },
  ],
  ["swim meters", { sport: "swimming", distance: "750" }, metric, { metrics: { distanceM: 750 } }],
  [
    "bad day falls back to today",
    { day: "07.12.", durationMin: "10" },
    metric,
    { day: "2026-12-09" },
  ],
])("activityWorkout: %s", (_, input, units, expected) => {
  const now = new Date("2026-12-09T10:00:00").getTime();
  const out = activityWorkout(undefined, { ...blankActivity, ...input }, "2026-12-09", now, units);
  if (!expected) expect(out).toBeUndefined();
  else expect(out).toMatchObject(expected);
});

test("activityWorkout keeps the fields the form does not show", () => {
  const existing: Workout = {
    kind: "workout",
    day: "2026-12-01",
    sport: "running",
    name: "Long run",
    startedAt: 1,
    endedAt: 2,
    durationSec: 3600,
    templateId: "t1",
    planId: "p1",
    check: { effort: 6 },
    source: { app: "strava", externalId: "s1" },
    metrics: { distanceM: 12000, elevationGainM: 80, splits: [{ durationSec: 300 }] },
  };
  const out = activityWorkout(
    existing,
    { ...blankActivity, name: "Long run", day: "2026-12-01", durationMin: "61", distance: "12" },
    "2026-12-09",
    99,
    metric,
  );
  expect(out).toEqual({
    ...existing,
    endedAt: 1 + 3_660_000,
    durationSec: 3660,
    metrics: { distanceM: 12000, splits: [{ durationSec: 300 }] },
  });
});

test("bodyweight exercises include user bodyweight plus added weight in volume", () => {
  const pullupWorkout: Workout = {
    kind: "workout",
    day: "2026-12-09",
    sport: "strength",
    name: "Pull",
    startedAt: 1000,
    endedAt: 4000,
    entries: [
      {
        exerciseId: "ex_klimmzug",
        exerciseName: "Pull-Up",
        sets: [
          { reps: 10, done: true },
          { reps: 5, weightKg: 10, done: true },
        ],
      },
      {
        exerciseId: "barbell-bench-press",
        exerciseName: "Barbell Bench Press",
        sets: [{ reps: 5, weightKg: 60, done: true }],
      },
    ],
  };
  const docs: Doc<Data>[] = [
    { id: "weight:2026-12-08", updatedAt: 1, data: { kind: "weight", day: "2026-12-08", kg: 80 } },
    { id: "w1", updatedAt: 2, data: pullupWorkout },
  ];
  // Pull-ups: 10 * 80 + 5 * (80 + 10) = 800 + 450 = 1250; Bench: 5 * 60 = 300; Total = 1550
  expect(workoutStats(pullupWorkout, docs).volumeKg).toBe(1550);
  expect(weeklyWorkoutSummary(docs, "2026-12-09").volumeKg).toBe(1550);
  expect(exerciseHistory(docs, "ex_klimmzug")[0]?.volumeKg).toBe(1250);
  // Without weigh-ins, falls back to added weight only
  expect(
    workoutStats(pullupWorkout, [{ id: "w1", updatedAt: 2, data: pullupWorkout }]).volumeKg,
  ).toBe(350);
});
