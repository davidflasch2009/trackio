import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { exerciseById } from "./exercises.ts";
import { createStore, type Doc } from "./store.ts";
import {
  activatePlan,
  activePlanOf,
  addDraftExercise,
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  estimateTemplateMinutes,
  finishDraft,
  formatDuration,
  formatTimerClock,
  isWorkoutDraft,
  lastExerciseSets,
  nextScheduledWorkout,
  parseRepRange,
  removeDraftExercise,
  removeDraftSet,
  restRemainingSec,
  startDraft,
  startDraftFromTemplate,
  suggestProgression,
  templatesOf,
  toggleDraftSetDone,
  updateDraftEntry,
  updateDraftSet,
  weeklyWorkoutSummary,
  workoutsOf,
  workoutsOn,
  workoutStats,
} from "./workouts.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("live draft tracks exercises, sets, unilateral values, rest timer and finishes cleanly", () => {
  const t0 = new Date("2026-12-07T09:00:00").getTime();
  const bench = exerciseById([], "ex_bankdruecken", "en")!;
  const splitSquat = exerciseById([], "ex_bulgarian", "en")!;

  let draft = startDraft("Upper A", t0, "strength", 90);
  expect(isWorkoutDraft(draft)).toBe(true);
  expect(finishDraft(draft, t0 + 60_000)).toBeUndefined();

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
  draft = updateDraftEntry(draft, "u2", { note: "Slow eccentric" });
  draft = updateDraftSet(draft, "u2", 0, { weightKg: 20, reps: 10 });
  draft = toggleDraftSetDone(draft, "u2", 0, t0 + 300_000);

  const saved = finishDraft(draft, t0 + 2_700_000)!;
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
  const quickSaved = finishDraft(quick, t0 + 600_000)!;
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

  expect(lastExerciseSets(docs, "ex_bankdruecken")).toHaveLength(2);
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
  expect(workoutsOn(docs, "2026-12-07").map((d) => d.id)).toEqual(["w3"]);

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
  expect(parseRepRange("8-12")).toEqual([8, 12]);
  expect(parseRepRange("5")).toEqual([5, 5]);
  expect(parseRepRange("")).toBeUndefined();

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
});
