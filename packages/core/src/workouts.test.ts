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
  updateDraftEntry,
  updateDraftSet,
  weeklyMuscleSets,
  weeklySportBreakdown,
  weeklyVolumeSeries,
  weeklyWorkoutSummary,
  workoutPRs,
  workoutsOf,
  workoutStats,
  type Workout,
} from "./workouts.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("live draft tracks exercises, sets, unilateral values, rest timer and finishes cleanly", () => {
  const t0 = new Date("2026-12-07T09:00:00").getTime();
  const bench = exerciseById([], "ex_bankdruecken", "en")!;
  const splitSquat = exerciseById([], "ex_bulgarian", "en")!;

  let draft = startDraft("Upper A", t0, "strength", 90);
  expect(isWorkoutDraft(draft)).toBe(true);
  expect(finishDraft(draft, t0 + 60_000, "en")).toBeUndefined();

  draft = addDraftExercise(draft, bench, [], "u1");
  expect(draft.entries).toHaveLength(1);
  expect(draft.entries[0]?.sets).toHaveLength(3);

  draft = updateDraftSet(draft, "u1", 0, { weightKg: 40, reps: 10, warmup: true });
  draft = toggleDraftSetDone(draft, "u1", 0, t0 + 60_000);
  // Warmup sets do not auto-start rest timer
  expect(draft.rest).toBeUndefined();

  draft = updateDraftSet(draft, "u1", 1, { weightKg: 80, reps: 8, rpe: 8.5 });
  draft = toggleDraftSetDone(draft, "u1", 1, t0 + 180_000);
  expect(draft.rest).toEqual({ startedAt: t0 + 180_000, durationSec: 90 });
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(60);

  draft = adjustRestTimer(draft, 30, t0 + 210_000);
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(90);
  draft = clearRestTimer(draft);
  expect(restRemainingSec(draft.rest, t0 + 210_000)).toBe(0);

  draft = addDraftSet(draft, "u1");
  expect(draft.entries[0]?.sets).toHaveLength(4);
  draft = removeDraftSet(draft, "u1", 3);
  expect(draft.entries[0]?.sets).toHaveLength(3);

  draft = addDraftExercise(draft, splitSquat, [], "u2");
  expect(draft.entries[1]?.uni).toBe(true);
  draft = updateDraftEntry(draft, "u2", { note: "Slow eccentric " });
  expect(draft.entries[1]?.note).toBe("Slow eccentric ");
  draft = updateDraftSet(draft, "u2", 0, { weightKg: 20, reps: 10 });
  draft = toggleDraftSetDone(draft, "u2", 0, t0 + 300_000);

  const saved = finishDraft(draft, t0 + 2_700_000, "en")!;
  expect(saved.kind).toBe("workout");
  expect(saved.sport).toBe("strength");
  expect(saved.day).toBe("2026-12-07");
  expect(saved.durationSec).toBe(2700);
  expect(saved.entries).toHaveLength(2);
  // Unilateral entry copies left reps to right when right is blank
  expect(saved.entries?.[1]?.sets[0]?.repsR).toBe(10);
  expect(saved.entries?.[1]?.note).toBe("Slow eccentric");

  // Unchecked sets with entered values are also marked done on finish
  let quick = addDraftExercise(startDraft("Quick", t0), bench, [], "q1");
  quick = updateDraftSet(quick, "q1", 0, { weightKg: 60, reps: 10 });
  const quickSaved = finishDraft(quick, t0 + 600_000, "en")!;
  expect(workoutStats(quickSaved)).toMatchObject({ sets: 1, workingSets: 1, volumeKg: 600 });

  const stats = workoutStats(saved);
  expect(stats.sets).toBe(3);
  expect(stats.workingSets).toBe(2);
  // 80*8 + 20*(10+10) = 640 + 400 = 1040 (warmup excluded)
  expect(stats.volumeKg).toBe(1040);

  draft = removeDraftExercise(draft, "u2");
  expect(draft.entries).toHaveLength(1);
});

test("adding an exercise prefills sets from the most recent logged workout", () => {
  const bench = exerciseById([], "ex_bankdruecken", "en")!;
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

test("history queries, weekly summary and multi-sport docs work together", () => {
  const docs = [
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

  expect(workoutsOf(docs).map((d) => d.id)).toEqual(["w3", "w2", "w1"]);

  const week = weeklyWorkoutSummary(docs, "2026-12-07");
  expect(week.sessions).toBe(2);
  expect(week.workingSets).toBe(1);
  expect(week.volumeKg).toBe(640);
  expect(week.durationMin).toBe(85);
  expect(formatTimerClock(95)).toBe("01:35");
  expect(formatTimerClock(3665)).toBe("1:01:05");
  expect(formatDuration(2700)).toBe("45 min");
  expect(formatDuration(4500)).toBe("1 h 15 min");
});

test("templates, double progression suggestions and per-exercise rest timer work together", () => {
  const bench = exerciseById([], "ex_bankdruecken", "en")!;
  const tpl = doc("tpl1", {
    kind: "workoutTemplate",
    name: "Push A",
    exercises: [{ exerciseId: "ex_bankdruecken", sets: 3, reps: "8-10", restSec: 120 }],
  });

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
  expect(suggestProgression(hitTopDocs, bench, "8-10", 3)).toEqual({
    type: "up",
    weightKg: 82.5,
    reps: 8,
  });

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

test("weekly plans activate cleanly and compute next scheduled workout across days", async () => {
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

test("derived PRs, exercise charts, weekly volume and muscle sets", () => {
  expect(e1rm(100, 1)).toBe(100);
  expect(e1rm(80, 10)).toBe(106.7);
  expect(e1rm(0, 10)).toBe(0);
  expect(isWorkSet({ weightKg: 80, reps: 8, done: true })).toBe(true);
  expect(isWorkSet({ durationSec: 60, done: true })).toBe(true);
  expect(isWorkSet({ weightKg: 80, reps: 8, warmup: true, done: true })).toBe(false);
  expect(isWorkSet({ weightKg: 120, reps: 0, done: true })).toBe(false);
  expect(isWorkSet({ weightKg: 80, reps: 8, done: false })).toBe(false);

  const t1 = new Date("2026-11-30T10:00:00").getTime();
  const t2 = new Date("2026-12-04T10:00:00").getTime();
  const t3 = new Date("2026-12-07T10:00:00").getTime();

  const docs: Doc<Data>[] = [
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

  // First workout establishes baseline (no false PRs)
  expect(workoutPRs(docs, "w1")).toEqual([]);
  // Warmup set (100 kg) and the set without reps (120 kg) must be ignored in all-time PRs
  const prs = exercisePRs(docs, "ex_bankdruecken");
  expect(prs.bestWeightKg).toMatchObject({ value: 85, reps: 10, workoutId: "w3" });
  expect(prs.bestE1rmKg).toMatchObject({ value: 113.3, weightKg: 85, reps: 10, workoutId: "w3" });
  expect(prs.bestVolumeKg).toMatchObject({ value: 1700, workoutId: "w3" });

  // w2 beat weight (85 > 80), e1rm, and volume; w3 beat e1rm, reps (10 > 8), and volume
  expect(workoutPRs(docs, "w2").map((p) => p.kind)).toEqual(["e1rm", "weight", "volume"]);
  expect(workoutPRs(docs, "w3").map((p) => p.kind)).toEqual(["e1rm", "reps", "volume"]);

  // Same-timestamp workouts do not count against each other; history agrees
  const sameTimeDocs = [
    ...docs,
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

  const hist = exerciseHistory(docs, "ex_bankdruecken");
  expect(hist.map((s) => s.workoutId)).toEqual(["w1", "w2", "w3"]);
  expect(hist[0]?.prs).toEqual([]);
  expect(hist[1]?.prs).toContain("weight");
  expect(hist[2]?.prs).toContain("reps");

  const chartMetric = exerciseChart(hist, "e1rm", metric);
  expect(chartMetric?.points).toHaveLength(3);
  expect(chartMetric?.points[2]?.isPr).toBe(true);
  const chartImp = exerciseChart(hist, "weight", imperial);
  expect(chartImp?.points[1]?.value).toBeGreaterThan(180);

  const trained = trainedExercises(docs, "en");
  expect(trained).toHaveLength(1);
  expect(trained[0]).toMatchObject({
    exerciseId: "ex_bankdruecken",
    sessions: 3,
    bestWeightKg: 85,
  });

  // 2026-12-07 is Monday: w1 (Nov 30) & w2 (Dec 4) are in previous week; w3 (Dec 7) is current week
  const weekly = weeklyVolumeSeries(docs, "2026-12-07", 4);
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

  // Last 7 days from 2026-12-07 includes w2 (Dec 4) + w3 (Dec 7) = 4 working sets on chest/triceps/shoulders
  const muscles = weeklyMuscleSets(docs, "2026-12-07", "en", 7);
  expect(muscles.find((m) => m.muscle === "chest")?.sets).toBe(4);
  expect(muscles.find((m) => m.muscle === "triceps")?.sets).toBe(4);
});

test("editing preserves original workout timing and repeating prefills a fresh live draft", () => {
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

test("multi-sport pace/speed derivation, distance formatting and weekly sport analytics", () => {
  expect(sportMeta("running")).toMatchObject({ group: "endurance", paceMode: "pace_km" });
  expect(sportMeta("cycling")).toMatchObject({ paceMode: "speed", power: true });
  expect(sportMeta("swimming")).toMatchObject({ swimming: true, paceMode: "pace_100m" });
  expect(sportMeta("yoga").paceMode).toBe("none");

  expect(formatDistance(5250, metric, "en", "running")).toBe("5.25 km");
  expect(formatDistance(1500, metric, "en", "swimming")).toBe("1,500 m");
  expect(formatDistance(5000, imperial, "en", "running")).toBe("3.11 mi");
  expect(formatElevation(305, metric, "en")).toBe("305 m");
  expect(formatElevation(305, imperial, "en")).toBe("1,001 ft");
  expect(derivedPace("running", 1500, 5000, imperial)?.label).toBe("08:03 /mi");
  expect(derivedPace("cycling", 3600, 28500, imperial)?.label).toBe("17.7 mph");

  expect(derivedPace("running", 1500, 5000, metric)).toEqual({
    label: "05:00 /km",
    paceSecPerKm: 300,
  });
  expect(derivedPace("cycling", 3600, 28500, metric)).toEqual({
    label: "28.5 km/h",
    speedKmh: 28.5,
  });
  expect(derivedPace("swimming", 1800, 1500, metric)).toEqual({ label: "02:00 /100m" });
  expect(derivedPace("rowing", 1200, 5000, metric)).toEqual({ label: "02:00 /500m" });
  expect(derivedPace("yoga", 3600, 0, metric)).toBeUndefined();

  const docs: Doc<Data>[] = [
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

  expect(isActivityWorkout(workoutsOf(docs)[0]!.data)).toBe(true);
  expect(loggedActivitySports(docs)).toEqual(["running", "cycling"]);

  const sum = weeklyWorkoutSummary(docs, "2026-12-07");
  expect(sum.sessions).toBe(3);
  expect(sum.distanceM).toBe(43000);
  expect(sum.kcal).toBe(1740);

  const bySport = weeklySportBreakdown(docs, "2026-12-07", 7);
  expect(bySport[0]).toMatchObject({ sport: "running", sessions: 2, distanceM: 15000 });
  expect(bySport[1]).toMatchObject({ sport: "cycling", sessions: 1, distanceM: 28000 });

  const runWeeks = sportWeeklySeries(docs, "running", "2026-12-07", 4);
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
