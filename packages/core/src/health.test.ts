import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  burnedKcal,
  dayHealth,
  energyRing,
  formatSleepHours,
  healthId,
  healthOn,
  illnessAdviceText,
  illnessState,
  sickDayGoals,
  sleepSummary,
  sleepTip,
  sleepTipText,
  sleptHours,
} from "./health.ts";
import { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";

test("healthOn finds the day's entry or an empty one", () => {
  const docs: Doc<Data>[] = [
    {
      id: healthId("2026-12-01"),
      updatedAt: 1,
      data: { kind: "health", day: "2026-12-01", steps: 8450 },
    },
  ];
  expect(healthOn(docs, "2026-12-01").steps).toBe(8450);
  expect(healthOn(docs, "2026-12-02")).toEqual({ kind: "health", day: "2026-12-02" });
});

test("sleptHours counts from bed to wake across midnight", () => {
  const day = "2026-12-01";
  expect(sleptHours({ kind: "health", day, bed: "23:30", wake: "07:00" })).toBe(7.5);
  expect(sleptHours({ kind: "health", day, bed: "01:15", wake: "09:00" })).toBe(7.75);
  expect(sleptHours({ kind: "health", day, bed: "23:30" })).toBeUndefined();
});

const steps = (day: string, count: number): Doc<Data> => ({
  id: healthId(day),
  updatedAt: 1,
  data: { kind: "health", day, steps: count },
});

const healthDoc = (day: string, patch: Partial<Extract<Data, { kind: "health" }>>): Doc<Data> => ({
  id: healthId(day),
  updatedAt: 1,
  data: { kind: "health", day, ...patch },
});

test("burnedKcal estimates the day's steps from the latest weight, 70 kg without one", () => {
  const docs: Doc<Data>[] = [
    steps("2026-12-01", 8000),
    steps("2026-12-03", 10_000),
    { id: "w", updatedAt: 1, data: { kind: "weight", day: "2026-12-02", kg: 90 } },
  ];
  expect(burnedKcal(docs, "2026-12-01")).toBe(280);
  expect(burnedKcal(docs, "2026-12-03")).toBe(450);
  expect(burnedKcal(docs, "2026-12-04")).toBe(0);
});

test("formatSleepHours formats durations cleanly as hours and minutes", () => {
  expect(formatSleepHours(5 + 40 / 60)).toBe("5 h 40");
  expect(formatSleepHours(7)).toBe("7 h");
  expect(formatSleepHours(7.08)).toBe("7 h 05");
});

test("sleepSummary and sleepTip spot late caffeine, heavy dinner, hard training and weekend shifts", () => {
  expect(sleepTip([], "2026-12-07")).toBeUndefined();

  // Late caffeine yesterday + short 5h40 night -> concrete caffeine cutoff tip
  const caffeineDocs: Doc<Data>[] = [
    healthDoc("2026-12-06", { caffeine: ["08:30", "16:15"] }),
    healthDoc("2026-12-07", { sleepHours: 5 + 40 / 60, rested: 4 }),
  ];
  const s1 = sleepSummary(caffeineDocs, "2026-12-07", 7);
  expect(s1.poorLastNight).toBe(true);
  expect(s1.patterns).toContain("lateCaffeine");
  const tip1 = sleepTip(caffeineDocs, "2026-12-07");
  expect(tip1).toMatchObject({ kind: "caffeineCutoff", cutoff: "14:00" });
  expect(tip1 && sleepTipText(translator("en"), tip1)).toBe(
    "Last coffee before 14:00 today, you slept 5 h 40 last night.",
  );

  // Heavy workout yesterday + short night (no caffeine logged) -> lighter training tip
  const trainingDocs: Doc<Data>[] = [
    {
      id: "wo:1",
      updatedAt: 1,
      data: {
        kind: "workout",
        day: "2026-12-06",
        sport: "strength",
        name: "Legs",
        startedAt: 1000,
        durationSec: 5400,
        check: { effort: 9 },
      },
    },
    healthDoc("2026-12-07", { sleepHours: 5.5 }),
  ];
  expect(sleepSummary(trainingDocs, "2026-12-07", 7).patterns).toContain("highTrainingLoad");
  expect(sleepTip(trainingDocs, "2026-12-07")).toEqual({ kind: "lighterTraining", slept: 5.5 });

  // Heavy dinner yesterday + short night -> lighter dinner tip
  const dinnerDocs: Doc<Data>[] = [
    {
      id: "food:1",
      updatedAt: 1,
      data: {
        kind: "food",
        day: "2026-12-06",
        meal: "dinner",
        grams: 500,
        food: { name: "Pizza", per100g: { kcal: 240, protein: 10, carbs: 30, fat: 9 } },
      },
    },
    healthDoc("2026-12-07", { sleepHours: 5.8 }),
  ];
  expect(sleepSummary(dinnerDocs, "2026-12-07", 7).patterns).toContain("lateHeavyMeal");
  expect(sleepTip(dinnerDocs, "2026-12-07")).toEqual({ kind: "lighterDinner", slept: 5.8 });

  // Weekday vs weekend sleep shift with decent last night -> weekendShift tip
  const shiftDocs: Doc<Data>[] = [
    healthDoc("2026-12-03", { sleepHours: 6.5, bed: "23:30", wake: "06:00" }),
    healthDoc("2026-12-04", { sleepHours: 6.5, bed: "23:30", wake: "06:00" }),
    healthDoc("2026-12-05", { sleepHours: 9.0, bed: "00:30", wake: "09:30" }),
    healthDoc("2026-12-06", { sleepHours: 8.5, bed: "00:30", wake: "09:00" }),
    healthDoc("2026-12-07", { sleepHours: 7.5, bed: "23:00", wake: "06:30" }),
  ];
  const sShift = sleepSummary(shiftDocs, "2026-12-07", 7);
  expect(sShift.nights).toBe(5);
  expect(sShift.patterns).toContain("weekendShift");
  expect(sleepTip(shiftDocs, "2026-12-07")).toEqual({ kind: "weekendShift", diffHours: 2 });
});

test("illnessState detects sick days with fluid loss or fever and sets post-infection recovery windows", () => {
  const t = translator("en");
  const sickDocs = [
    healthDoc("2026-12-07", {
      status: "unwell",
      feverC: 38.7,
      vomiting: ["07:30", "10:15"],
      diarrhea: 2,
      doctorVisit: true,
    }),
  ];
  const sick = illnessState(sickDocs, "2026-12-07");
  expect(sick).toMatchObject({
    phase: "sick",
    hadFever: true,
    fluidLoss: true,
    vomitingCount: 2,
    diarrheaCount: 2,
    doctorVisit: true,
    recoveryDaysTotal: 7,
  });
  expect(illnessAdviceText(t, sick)).toContain("electrolytes");

  const recoveryFever = illnessState(
    [healthDoc("2026-12-05", { feverC: 38.6, status: "cold" })],
    "2026-12-07",
  );
  expect(recoveryFever).toMatchObject({
    phase: "recovery",
    hadFever: true,
    lastSickDay: "2026-12-05",
    recoveryDaysTotal: 7,
    recoveryDaysLeft: 6,
  });
  expect(illnessAdviceText(t, recoveryFever)).toContain("heart");
  expect(illnessAdviceText(t, recoveryFever)).toContain("6 of 7");

  const recoveryMild = illnessState([healthDoc("2026-12-05", { status: "cold" })], "2026-12-07");
  expect(recoveryMild).toMatchObject({
    phase: "recovery",
    hadFever: false,
    recoveryDaysTotal: 3,
    recoveryDaysLeft: 2,
  });

  expect(illnessState([healthDoc("2026-11-25", { status: "cold" })], "2026-12-07").phase).toBe(
    "none",
  );

  const pastFever = healthDoc("2026-11-25", { status: "cold", feverC: 39 });
  const longAgo = [pastFever, healthDoc("2026-11-26", { status: "cold" })];
  expect(
    illnessState([...longAgo, healthDoc("2026-12-07", { status: "cold" })], "2026-12-07"),
  ).toMatchObject({ phase: "sick", episodeDays: 1, hadFever: false, recoveryDaysTotal: 3 });
  const episode = [
    healthDoc("2026-12-03", { status: "cold" }),
    healthDoc("2026-12-04", { status: "cold" }),
    healthDoc("2026-12-05", { status: "cold" }),
  ];
  expect(illnessState(episode, "2026-12-05")).toMatchObject({
    episodeDays: 3,
    recoveryDaysTotal: 7,
  });
  expect(illnessState(episode, "2026-12-12")).toMatchObject({
    phase: "recovery",
    recoveryDaysLeft: 1,
  });
  expect(illnessState(episode, "2026-12-13").phase).toBe("none");
  expect(illnessState(episode.slice(1), "2026-12-08").phase).toBe("recovery");
  expect(illnessState(episode.slice(1), "2026-12-09").phase).toBe("none");
});

test("sick days raise the water goal and show eaten energy instead of the deficit", () => {
  const goals = { kcal: 2000, waterMl: 2500 };
  const sick = illnessState([healthDoc("2026-12-07", { status: "cold" })], "2026-12-07");
  const fluidLoss = illnessState([healthDoc("2026-12-07", { diarrhea: 2 })], "2026-12-07");
  const well = illnessState([], "2026-12-07");
  expect(sickDayGoals(goals, sick)).toEqual({ kcal: 2000, waterMl: 3000 });
  expect(sickDayGoals(goals, fluidLoss).waterMl).toBe(3500);
  expect(sickDayGoals(goals, well)).toBe(goals);
  expect(energyRing(2000, 2500, sick)).toEqual({ value: 1, kcal: 2500, label: "sick.ringLabel" });
  expect(energyRing(2000, 2500, well)).toEqual({ value: 1.25, kcal: 500, label: "home.over" });
  const docs = [healthDoc("2026-12-07", { status: "cold" })];
  expect(dayHealth(docs, "2026-12-07")).toBe(dayHealth(docs, "2026-12-07"));
  expect(dayHealth([...docs], "2026-12-07")).not.toBe(dayHealth(docs, "2026-12-07"));
  expect(dayHealth(docs, "2026-12-07").illness.phase).toBe("sick");
  expect(energyRing(2000, 500, well)).toEqual({ value: 0.25, kcal: 1500, label: "home.left" });
});
