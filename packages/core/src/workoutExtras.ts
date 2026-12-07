import { shiftDay, type Data } from "./diary.ts";
import type { MuscleGroup } from "./exercises.ts";
import { goalsOf } from "./goals.ts";
import type { Language } from "./i18n.ts";
import type { Doc } from "./store.ts";
import {
  weeklyMuscleSets,
  weeklyWorkoutSummary,
  workoutPRs,
  workoutsOf,
  workoutStats,
  isActivityWorkout,
  type WorkoutDraft,
  type WorkoutSet,
} from "./workouts.ts";

export const defaultBarKg = 20;
export const standardPlatesKg = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

export type PlateBreakdown = {
  barKg: number;
  targetKg: number;
  achievedKg: number;
  diffKg: number;
  perSide: { plateKg: number; count: number }[];
};

export const barbellPlates = (
  targetKg: number,
  barKg = defaultBarKg,
  available: readonly number[] = standardPlatesKg,
): PlateBreakdown => {
  const cleanBar = Math.max(0, Number.isFinite(barKg) ? barKg : defaultBarKg);
  const cleanTarget = Math.max(0, Number.isFinite(targetKg) ? targetKg : 0);
  if (cleanTarget <= cleanBar) {
    return {
      barKg: cleanBar,
      targetKg: cleanTarget,
      achievedKg: cleanBar,
      diffKg: Math.round((cleanTarget - cleanBar) * 100) / 100,
      perSide: [],
    };
  }
  const sorted = [...available].filter((p) => p > 0).sort((a, b) => b - a);
  let remaining = (cleanTarget - cleanBar) / 2;
  const perSide: { plateKg: number; count: number }[] = [];
  for (const plate of sorted) {
    const count = Math.floor((remaining + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ plateKg: plate, count });
      remaining -= count * plate;
    }
  }
  const loadedPerSide = perSide.reduce((sum, p) => sum + p.plateKg * p.count, 0);
  const achievedKg = Math.round((cleanBar + loadedPerSide * 2) * 100) / 100;
  return {
    barKg: cleanBar,
    targetKg: cleanTarget,
    achievedKg,
    diffKg: Math.round((cleanTarget - achievedKg) * 100) / 100,
    perSide,
  };
};

const roundToStep = (kg: number, step = 2.5) => Math.max(step, Math.round(kg / step) * step);

export const warmupSets = (workWeightKg: number, barKg = defaultBarKg): WorkoutSet[] => {
  if (!Number.isFinite(workWeightKg) || workWeightKg <= 0) return [];
  const bar = Math.max(0, barKg);
  if (workWeightKg <= bar) {
    return [
      { weightKg: Math.round(workWeightKg * 100) / 100, reps: 10, warmup: true, done: false },
    ];
  }
  const candidates: { weightKg: number; reps: number }[] = [
    { weightKg: bar > 0 ? bar : roundToStep(workWeightKg * 0.4), reps: 10 },
    { weightKg: roundToStep(workWeightKg * 0.55), reps: 6 },
    { weightKg: roundToStep(workWeightKg * 0.72), reps: 4 },
    { weightKg: roundToStep(workWeightKg * 0.85), reps: 2 },
  ];
  const out: WorkoutSet[] = [];
  for (const item of candidates) {
    if (item.weightKg >= workWeightKg) continue;
    const prev = out.at(-1);
    if (prev && prev.weightKg !== undefined && item.weightKg <= prev.weightKg) continue;
    out.push({ weightKg: item.weightKg, reps: item.reps, warmup: true, done: false });
  }
  return out;
};

export const prependWarmupSets = (
  draft: WorkoutDraft,
  uid: string,
  workWeightKg: number,
  barKg = defaultBarKg,
): WorkoutDraft => {
  const generated = warmupSets(workWeightKg, barKg);
  if (generated.length === 0) return draft;
  return {
    ...draft,
    entries: draft.entries.map((entry) => {
      if (entry.uid !== uid) return entry;
      const working = entry.sets.filter((s) => !s.warmup);
      return { ...entry, sets: [...generated, ...working] };
    }),
  };
};

export type MuscleZone = "none" | "low" | "good" | "optimal" | "high";

export const muscleZone = (sets: number): MuscleZone => {
  if (sets <= 0) return "none";
  if (sets < 6) return "low";
  if (sets < 10) return "good";
  if (sets <= 20) return "optimal";
  return "high";
};

export type HeartZone = {
  zone: 1 | 2 | 3 | 4 | 5;
  minPct: number;
  maxPct: number;
  minBpm: number;
  maxBpm: number;
};

export const estimatedMaxHr = (docs: Doc<Data>[], today: string) => {
  const { profile } = goalsOf(docs, today);
  if (!profile.born) return 190;
  const age = Math.max(12, Math.min(95, Number(today.slice(0, 4)) - profile.born));
  return Math.round(208 - 0.7 * age);
};

export const heartZones = (maxHr: number): HeartZone[] => {
  const hr = Math.max(100, Math.min(230, Math.round(maxHr)));
  const bands: readonly [1 | 2 | 3 | 4 | 5, number, number][] = [
    [1, 50, 60],
    [2, 60, 70],
    [3, 70, 80],
    [4, 80, 90],
    [5, 90, 100],
  ];
  return bands.map(([zone, minPct, maxPct]) => ({
    zone,
    minPct,
    maxPct,
    minBpm: Math.round((hr * minPct) / 100),
    maxBpm: Math.round((hr * maxPct) / 100),
  }));
};

export type HiitConfig = {
  workSec: number;
  restSec: number;
  rounds: number;
};

export const hiitPresets: readonly {
  id: string;
  workSec: number;
  restSec: number;
  rounds: number;
}[] = [
  { id: "tabata", workSec: 20, restSec: 10, rounds: 8 },
  { id: "30_30", workSec: 30, restSec: 30, rounds: 10 },
  { id: "4x4", workSec: 240, restSec: 180, rounds: 4 },
  { id: "emom", workSec: 45, restSec: 15, rounds: 10 },
];

export const hiitTotalSec = ({ workSec, restSec, rounds }: HiitConfig) => {
  const r = Math.max(1, Math.round(rounds));
  const w = Math.max(1, Math.round(workSec));
  const rest = Math.max(0, Math.round(restSec));
  return r * w + Math.max(0, r - 1) * rest;
};

export type HiitPhase = {
  phase: "work" | "rest" | "done";
  round: number;
  rounds: number;
  remainingSec: number;
  totalSec: number;
  elapsedSec: number;
};

export const hiitStateAt = (config: HiitConfig, elapsedSec: number): HiitPhase => {
  const rounds = Math.max(1, Math.round(config.rounds));
  const workSec = Math.max(1, Math.round(config.workSec));
  const restSec = Math.max(0, Math.round(config.restSec));
  const totalSec = hiitTotalSec({ workSec, restSec, rounds });
  const elapsed = Math.max(0, Math.floor(elapsedSec));
  if (elapsed >= totalSec) {
    return {
      phase: "done",
      round: rounds,
      rounds,
      remainingSec: 0,
      totalSec,
      elapsedSec: totalSec,
    };
  }
  const cycle = workSec + restSec;
  const roundIdx = Math.min(rounds - 1, Math.floor(elapsed / cycle));
  const inCycle = elapsed - roundIdx * cycle;
  if (inCycle < workSec) {
    return {
      phase: "work",
      round: roundIdx + 1,
      rounds,
      remainingSec: workSec - inCycle,
      totalSec,
      elapsedSec: elapsed,
    };
  }
  return {
    phase: "rest",
    round: roundIdx + 1,
    rounds,
    remainingSec: cycle - inCycle,
    totalSec,
    elapsedSec: elapsed,
  };
};

export type SessionScore = {
  score: number;
  grade: "S" | "A" | "B" | "C";
  volume: number;
  progression: number;
  effort: number;
};

export const workoutScore = (docs: Doc<Data>[], workoutId: string): SessionScore | undefined => {
  const all = workoutsOf(docs);
  const doc = all.find((w) => w.id === workoutId);
  if (!doc) return undefined;

  const stats = workoutStats(doc.data);
  if (stats.workingSets === 0 && !isActivityWorkout(doc.data)) return undefined;
  const prs = workoutPRs(docs, doc.id);

  // Volume / work score (0..40)
  let volume = 0;
  if (stats.workingSets > 0) {
    const prior = all
      .filter((w) => w.id !== doc.id && w.data.startedAt < doc.data.startedAt)
      .slice(0, 8)
      .map((w) => workoutStats(w.data).workingSets)
      .filter((s) => s > 0);
    const avgSets = prior.length > 0 ? prior.reduce((a, b) => a + b, 0) / prior.length : 12;
    volume = Math.min(40, Math.round((stats.workingSets / Math.max(6, avgSets)) * 34));
  } else {
    const mins = stats.durationSec / 60;
    volume = Math.min(40, Math.round((mins / 45) * 36));
  }

  // Progression score (0..30)
  const progression =
    prs.length > 0
      ? Math.min(30, 18 + prs.length * 4)
      : stats.workingSets > 0 || (doc.data.metrics?.distanceM ?? 0) > 0
        ? 18
        : 15;

  // Effort / completion quality (0..30)
  const rpes = (doc.data.entries ?? [])
    .flatMap((e) => e.sets)
    .filter((s) => s.done && !s.warmup && s.rpe !== undefined)
    .map((s) => s.rpe!);
  let effort = 22;
  if (rpes.length > 0) {
    const avgRpe = rpes.reduce((a, b) => a + b, 0) / rpes.length;
    effort = avgRpe >= 7 && avgRpe <= 9.5 ? 28 : avgRpe >= 6 ? 24 : 20;
  } else if (doc.data.metrics?.avgHr) {
    effort = doc.data.metrics.avgHr >= 130 ? 27 : 23;
  } else if (stats.durationSec >= 1200) {
    effort = 25;
  }

  const score = Math.max(0, Math.min(100, volume + progression + effort));
  const grade = score >= 90 ? "S" : score >= 78 ? "A" : score >= 62 ? "B" : "C";
  return { score, grade, volume, progression, effort };
};

export type TrainingScore = {
  score: number;
  consistency: number;
  progression: number;
  balance: number;
  sessions28d: number;
  prs28d: number;
};

export const trainingScore = (
  docs: Doc<Data>[],
  today: string,
  language: Language,
): TrainingScore | undefined => {
  const from28 = shiftDay(today, -27);
  const recent28 = workoutsOf(docs).filter(({ data }) => data.day >= from28 && data.day <= today);
  if (recent28.length === 0) return undefined;

  // Consistency (0..40): target ~3 sessions/week (12 in 28d) + active weeks
  const activeWeeks = new Set(
    recent28.map(({ data }) => {
      const diff = Math.floor((Date.parse(today) - Date.parse(data.day)) / (7 * 86_400_000));
      return Math.max(0, Math.min(3, diff));
    }),
  ).size;
  const consistency = Math.min(
    40,
    Math.round((Math.min(recent28.length, 12) / 12) * 28 + (activeWeeks / 4) * 12),
  );

  // Progression (0..35): PRs earned in the last 28 days
  let prs28d = 0;
  for (const w of recent28) {
    if (workoutPRs(docs, w.id).length > 0) prs28d++;
  }
  const progression = Math.min(35, Math.round(14 + Math.min(prs28d, 5) * 4.2));

  // Balance / Load (0..25): muscle groups trained in last 7 days + weekly active minutes
  const muscles7 = weeklyMuscleSets(docs, today, language, 7);
  const goodMuscles = muscles7.filter((m) => m.sets >= 6).length;
  const week7 = weeklyWorkoutSummary(docs, today);
  const cardioMin = Math.min(150, week7.durationMin);
  const balance = Math.min(
    25,
    Math.round(Math.max((Math.min(goodMuscles, 5) / 5) * 25, (cardioMin / 150) * 25)),
  );

  return {
    score: Math.max(0, Math.min(100, consistency + progression + balance)),
    consistency,
    progression,
    balance,
    sessions28d: recent28.length,
    prs28d,
  };
};

export const muscleSetMap = (
  docs: Doc<Data>[],
  today: string,
  language: Language,
  days = 7,
): Partial<Record<MuscleGroup, number>> => {
  const out: Partial<Record<MuscleGroup, number>> = {};
  for (const item of weeklyMuscleSets(docs, today, language, days)) {
    out[item.muscle] = item.sets;
  }
  return out;
};
