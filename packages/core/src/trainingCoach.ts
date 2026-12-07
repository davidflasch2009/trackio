import { doneCheckins } from "./checkin.ts";
import { onDay, shiftDay, total, type Data } from "./diary.ts";
import { exerciseName } from "./exercises.ts";
import { goalsOf, profileOf } from "./goals.ts";
import { healthOn, illnessState, sleepSummary, type IllnessPhase } from "./health.ts";
import type { Language, translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { weekTrend } from "./weight.ts";
import {
  nextScheduledWorkout,
  sportCatalog,
  workoutsOf,
  workoutStats,
  type Sport,
} from "./workouts.ts";

type Translate = ReturnType<typeof translator>;

export type TrainingNudge =
  | {
      kind: "recoveryMeal";
      workoutName: string;
      sport: Sport;
      endurance: boolean;
      proteinG: number;
      openKcal: number;
    }
  | {
      kind: "illnessRest";
      status: "cold" | "unwell" | "recovering";
      phase: Exclude<IllnessPhase, "none">;
      hadFever?: boolean | undefined;
      daysLeft?: number | undefined;
      totalDays?: number | undefined;
    }
  | {
      kind: "minimumSession";
      reason: "stress" | "sleep" | "both";
      lifts: string[];
    }
  | { kind: "deficitStall"; exercise: string; count: number };

export type TrainingAnalysis = {
  inDeficit: boolean;
  highStress: boolean;
  poorSleep: boolean;
  illness?: "cold" | "unwell" | "recovering" | undefined;
  illnessPhase?: Exclude<IllnessPhase, "none"> | undefined;
  hadFever?: boolean | undefined;
  recoveryDaysLeft?: number | undefined;
  recoveryDaysTotal?: number | undefined;
  stalledExercises: string[];
  todayWorkout?:
    | { name: string; sport: Sport; durationMin: number; workingSets: number }
    | undefined;
};

const e1rmOf = (weightKg: number, reps: number) =>
  reps <= 1 ? weightKg : weightKg * (1 + Math.min(reps, 15) / 30);

const detectStalledExercises = (docs: Doc<Data>[], day: string): string[] => {
  const from = shiftDay(day, -27);
  const recent = workoutsOf(docs)
    .filter(({ data }) => data.day >= from && data.day <= day && data.entries?.length)
    .sort((a, b) => a.data.day.localeCompare(b.data.day) || a.data.startedAt - b.data.startedAt);

  const byExercise = new Map<string, { name: string; scores: number[] }>();
  for (const { data } of recent) {
    for (const entry of data.entries ?? []) {
      let best = 0;
      for (const s of entry.sets) {
        if (!s.done || s.warmup) continue;
        const score =
          s.weightKg && s.weightKg > 0 && s.reps && s.reps > 0
            ? e1rmOf(s.weightKg, s.reps)
            : (s.reps ?? 0);
        if (score > best) best = score;
      }
      if (best <= 0) continue;
      const item = byExercise.get(entry.exerciseId) ?? { name: entry.exerciseName, scores: [] };
      item.name = entry.exerciseName;
      item.scores.push(best);
      byExercise.set(entry.exerciseId, item);
    }
  }

  const stalled: string[] = [];
  for (const { name, scores } of byExercise.values()) {
    if (scores.length < 3) continue;
    const latest = scores.at(-1)!;
    const prev = scores.at(-2)!;
    const earlierBest = Math.max(...scores.slice(0, -2));
    if (earlierBest > 0 && latest <= earlierBest && prev <= earlierBest) {
      stalled.push(name);
    }
  }
  return stalled;
};

export const trainingAnalysis = (docs: Doc<Data>[], day: string): TrainingAnalysis => {
  const profile = profileOf(docs);
  const trend = weekTrend(docs, day);
  const inDeficit = profile.aim === "lose" || (trend.delta !== undefined && trend.delta <= -0.25);

  const recentCheckin = doneCheckins(docs)
    .reverse()
    .find((c) => c.day <= day && c.day >= shiftDay(day, -10));
  const highStress = recentCheckin?.scales.stress !== undefined && recentCheckin.scales.stress >= 7;
  const poorCheckinSleep =
    recentCheckin?.scales.sleep !== undefined && recentCheckin.scales.sleep <= 4;

  const sleep = sleepSummary(docs, day, 7);
  const poorSleep = sleep.poorLastNight || poorCheckinSleep;

  const health = healthOn(docs, day);
  const sick = illnessState(docs, day);
  const illness =
    sick.phase === "sick"
      ? health.status === "cold" || health.status === "unwell"
        ? health.status
        : "unwell"
      : sick.phase === "recovery"
        ? "recovering"
        : undefined;

  const todayDoc = workoutsOf(docs).find(({ data }) => data.day === day);
  const todayStats = todayDoc ? workoutStats(todayDoc.data) : undefined;
  const todayWorkout =
    todayDoc && todayStats
      ? {
          name: todayDoc.data.name,
          sport: todayDoc.data.sport,
          durationMin: Math.round(todayStats.durationSec / 60),
          workingSets: todayStats.workingSets,
        }
      : undefined;

  const stalledExercises = detectStalledExercises(docs, day);

  return {
    inDeficit,
    highStress,
    poorSleep,
    ...(illness && { illness }),
    ...(sick.phase !== "none" && {
      illnessPhase: sick.phase,
      hadFever: sick.hadFever,
      recoveryDaysLeft: sick.recoveryDaysLeft,
      recoveryDaysTotal: sick.recoveryDaysTotal,
    }),
    stalledExercises,
    ...(todayWorkout && { todayWorkout }),
  };
};

export const trainingNudges = (
  docs: Doc<Data>[],
  day: string,
  language: Language,
): TrainingNudge[] => {
  const info = trainingAnalysis(docs, day);
  const nudges: TrainingNudge[] = [];

  if (info.todayWorkout) {
    const { goals } = goalsOf(docs, day);
    const eaten = total(onDay(docs, day, "food"));
    const openProtein = Math.round(goals.protein - eaten.protein);
    const openKcal = Math.max(0, Math.round(goals.kcal - eaten.kcal));
    const proteinG = Math.min(45, Math.max(25, openProtein > 0 ? openProtein : 35));
    const endurance =
      sportCatalog[info.todayWorkout.sport].group === "endurance" ||
      info.todayWorkout.durationMin >= 60;
    nudges.push({
      kind: "recoveryMeal",
      workoutName: info.todayWorkout.name,
      sport: info.todayWorkout.sport,
      endurance,
      proteinG,
      openKcal,
    });
  } else if (info.illness && info.illnessPhase) {
    nudges.push({
      kind: "illnessRest",
      status: info.illness,
      phase: info.illnessPhase,
      hadFever: info.hadFever,
      daysLeft: info.recoveryDaysLeft,
      totalDays: info.recoveryDaysTotal,
    });
  } else if (info.highStress || info.poorSleep) {
    const nextUp = nextScheduledWorkout(docs, day);
    const lifts = (nextUp?.template.data.exercises ?? [])
      .slice(0, 2)
      .map((ex) => exerciseName(docs, ex.exerciseId, language, ""))
      .filter(Boolean);
    nudges.push({
      kind: "minimumSession",
      reason: info.highStress && info.poorSleep ? "both" : info.highStress ? "stress" : "sleep",
      lifts,
    });
  }

  if (info.inDeficit && info.stalledExercises.length > 0) {
    nudges.push({
      kind: "deficitStall",
      exercise: info.stalledExercises[0]!,
      count: info.stalledExercises.length,
    });
  }

  return nudges;
};

export const trainingNudgeText = (t: Translate, nudge: TrainingNudge): string => {
  switch (nudge.kind) {
    case "recoveryMeal":
      return nudge.endurance
        ? t("training.nudge.recoveryEndurance", {
            name: nudge.workoutName,
            protein: nudge.proteinG,
            kcal: nudge.openKcal,
          })
        : t("training.nudge.recoveryStrength", {
            name: nudge.workoutName,
            protein: nudge.proteinG,
            kcal: nudge.openKcal,
          });
    case "illnessRest":
      if (nudge.phase === "recovery" && nudge.daysLeft && nudge.totalDays) {
        return t(nudge.hadFever ? "sick.advice.recoveryFever" : "sick.advice.recoveryMild", {
          left: nudge.daysLeft,
          total: nudge.totalDays,
        });
      }
      return t("training.nudge.illnessRest", { status: t(`health.${nudge.status}`) });
    case "minimumSession": {
      const reason = t(`training.reason.${nudge.reason}`);
      return nudge.lifts.length > 0
        ? t("training.nudge.minimumLifts", { reason, lifts: nudge.lifts.join(" & ") })
        : t("training.nudge.minimumGeneric", { reason });
    }
    default:
      return t("training.nudge.deficitStall", { exercise: nudge.exercise });
  }
};
