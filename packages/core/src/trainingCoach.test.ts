import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { profileId } from "./goals.ts";
import { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { trainingAnalysis, trainingNudges, trainingNudgeText } from "./trainingCoach.ts";

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({ id, updatedAt, data });

test("trainingNudges proposes a minimum session on high check-in stress or poor sleep", () => {
  const docs: Doc<Data>[] = [
    doc("checkin:2026-12-06", {
      kind: "checkin",
      day: "2026-12-06",
      status: "done",
      scales: { stress: 8, sleep: 3 },
      plan: {},
    }),
    doc("tpl:push", {
      kind: "workoutTemplate",
      name: "Push",
      exercises: [
        { exerciseId: "ex_bankdruecken", sets: 3, reps: "6-8" },
        { exerciseId: "ex_schulterpresse_m", sets: 3, reps: "8-10" },
        { exerciseId: "ex_seitheben", sets: 3, reps: "12-15" },
      ],
    }),
    doc("plan:1", {
      kind: "workoutPlan",
      name: "PPL",
      active: true,
      schedule: ["tpl:push", null, null, null, null, null, null],
    }),
  ];
  const nudges = trainingNudges(docs, "2026-12-07", "en");
  expect(nudges).toHaveLength(1);
  expect(nudges[0]).toMatchObject({ kind: "minimumSession", reason: "both" });
  expect(nudges[0]?.kind === "minimumSession" && nudges[0].lifts).toHaveLength(2);
  expect(trainingNudgeText(translator("en"), nudges[0]!)).toContain("then go home");
});

test("trainingNudges explains a strength stall during a calorie deficit", () => {
  const workout = (id: string, day: string, weightKg: number): Doc<Data> =>
    doc(id, {
      kind: "workout",
      day,
      sport: "strength",
      name: "Push",
      startedAt: Date.parse(`${day}T10:00Z`),
      durationSec: 2700,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg, reps: 8, done: true }],
        },
      ],
    });
  const docs: Doc<Data>[] = [
    doc(profileId, { kind: "profile", activity: "medium", aim: "lose", targets: {} }),
    workout("w1", "2026-11-20", 80),
    workout("w2", "2026-11-27", 80),
    workout("w3", "2026-12-04", 77.5),
  ];
  const info = trainingAnalysis(docs, "2026-12-07");
  expect(info.inDeficit).toBe(true);
  expect(info.stalledExercises).toEqual(["Bench Press"]);
  const nudges = trainingNudges(docs, "2026-12-07", "en");
  expect(nudges).toEqual([{ kind: "deficitStall", exercise: "Bench Press", count: 1 }]);
  expect(trainingNudgeText(translator("en"), nudges[0]!)).toContain("Bench Press");
});

test("trainingNudges suggests a recovery meal after a workout logged today", () => {
  const docs: Doc<Data>[] = [
    doc("wo:today", {
      kind: "workout",
      day: "2026-12-07",
      sport: "strength",
      name: "Upper",
      startedAt: 1000,
      durationSec: 3000,
      entries: [
        {
          exerciseId: "ex_bankdruecken",
          exerciseName: "Bench Press",
          sets: [{ weightKg: 80, reps: 8, done: true }],
        },
      ],
    }),
  ];
  const nudges = trainingNudges(docs, "2026-12-07", "en");
  expect(nudges).toHaveLength(1);
  expect(nudges[0]).toMatchObject({
    kind: "recoveryMeal",
    workoutName: "Upper",
    endurance: false,
    proteinG: 45,
    meal: { id: "chicken" },
  });
  expect(trainingNudgeText(translator("en"), nudges[0]!)).toContain("Upper");
  expect(trainingNudgeText(translator("en"), nudges[0]!)).toContain("chicken with rice");
  const vegan = doc("profile", {
    kind: "profile",
    activity: "light",
    aim: "keep",
    targets: {},
    diet: "vegan",
  });
  expect(trainingNudges([...docs, vegan], "2026-12-07", "en")[0]).toMatchObject({
    meal: { id: "soyShake" },
  });
});

test("trainingNudges advises rest when sick and gradual heart-safe return after fever", () => {
  const docs: Doc<Data>[] = [
    doc("health:2026-12-07", { kind: "health", day: "2026-12-07", status: "cold" }),
  ];
  expect(trainingNudges(docs, "2026-12-07", "en")).toMatchObject([
    { kind: "illnessRest", status: "cold", phase: "sick" },
  ]);

  const recoveryDocs: Doc<Data>[] = [
    doc("health:2026-12-05", { kind: "health", day: "2026-12-05", status: "cold", feverC: 38.8 }),
  ];
  const nudges = trainingNudges(recoveryDocs, "2026-12-07", "en");
  expect(nudges).toMatchObject([
    { kind: "illnessRest", status: "recovering", phase: "recovery", hadFever: true, daysLeft: 6 },
  ]);
  expect(trainingNudgeText(translator("en"), nudges[0]!)).toContain("heart");
});
