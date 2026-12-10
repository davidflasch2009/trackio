import { dayOf, shiftDay, type Data } from "./diary.ts";
import type { MuscleGroup } from "./exercises.ts";
import { goalsOf, profileOf } from "./goals.ts";
import type { Language } from "./i18n.ts";
import type { Doc } from "./store.ts";
import type { Units } from "./units.ts";
import {
  weeklyMuscleSets,
  isWorkSet,
  workoutPRs,
  workoutsOf,
  workoutStats,
  isActivityWorkout,
  countsAsSession,
  type Workout,
  type WorkoutDraft,
  type WorkoutSet,
} from "./workouts.ts";

export const defaultBarKg = 20;

export const plateSets = {
  kg: {
    bar: 20,
    step: 2.5,
    plates: [25, 20, 15, 10, 5, 2.5, 1.25],
    presets: [60, 80, 100, 120, 140],
  },
  lb: { bar: 45, step: 5, plates: [45, 35, 25, 10, 5, 2.5], presets: [135, 185, 225, 275, 315] },
} as const;

const round2 = (n: number) => Math.round(n * 100) / 100;

export const barbellPlates = (target: number, bar: number, unit: Units["weight"]) => {
  const cleanBar = Math.max(0, Number.isFinite(bar) ? bar : plateSets[unit].bar);
  const cleanTarget = Math.max(0, Number.isFinite(target) ? target : 0);
  let remaining = Math.max(0, (cleanTarget - cleanBar) / 2);
  const perSide: { plate: number; count: number }[] = [];
  for (const plate of plateSets[unit].plates) {
    const count = Math.floor((remaining + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ plate, count });
      remaining -= count * plate;
    }
  }
  const achieved = round2(cleanBar + perSide.reduce((sum, p) => sum + p.plate * p.count, 0) * 2);
  return { achieved, diff: round2(cleanTarget - achieved), perSide };
};

const roundToStep = (weight: number, step: number) =>
  Math.max(step, Math.round(weight / step) * step);

export const warmupSets = (work: number, bar: number, step: number) => {
  if (!Number.isFinite(work) || work <= 0) return [];
  const cleanBar = Math.max(0, bar);
  if (work <= cleanBar) return [{ weight: round2(work), reps: 10 }];
  const candidates = [
    { weight: cleanBar > 0 ? cleanBar : roundToStep(work * 0.4, step), reps: 10 },
    { weight: roundToStep(work * 0.55, step), reps: 6 },
    { weight: roundToStep(work * 0.72, step), reps: 4 },
    { weight: roundToStep(work * 0.85, step), reps: 2 },
  ];
  const out: typeof candidates = [];
  for (const item of candidates) {
    if (item.weight >= work) continue;
    const prev = out.at(-1);
    if (prev && item.weight <= prev.weight) continue;
    out.push(item);
  }
  return out;
};

export const prependWarmupSets = (
  draft: WorkoutDraft,
  uid: string,
  workWeightKg: number,
  barKg = defaultBarKg,
): WorkoutDraft => {
  const generated: WorkoutSet[] = warmupSets(workWeightKg, barKg, plateSets.kg.step).map(
    ({ weight, reps }) => ({ weightKg: weight, reps, warmup: true, done: false }),
  );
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

export const muscleZoneOpacity: Record<MuscleZone, number> = {
  none: 0.75,
  low: 0.35,
  good: 0.65,
  optimal: 0.95,
  high: 0.85,
};

export const plateHeight = (plate: number, largest: number) => 0.45 + (0.55 * plate) / largest;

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

export const zoneMinutes = (workout: Workout, maxHr: number) => {
  const zones = heartZones(maxHr);
  const sec = zones.map(() => 0);
  const { splits, avgHr } = workout.metrics ?? {};
  const parts = splits?.some((split) => split.avgHr)
    ? splits
    : [{ avgHr, durationSec: workoutStats(workout).durationSec }];
  for (const { avgHr: hr, durationSec } of parts) {
    if (!hr || !durationSec) continue;
    const reached = zones.filter((z) => hr >= z.minBpm).length;
    if (reached > 0) sec[reached - 1]! += durationSec;
  }
  return zones.map((z, i) => ({ zone: z.zone, min: Math.round(sec[i]! / 60) }));
};

export type HiitConfig = {
  workSec: number;
  restSec: number;
  rounds: number;
};

export type HiitRun = { startedAt: number; pausedAt?: number };

export const hiitPresets: readonly ({ id: string } & HiitConfig)[] = [
  { id: "tabata", workSec: 20, restSec: 10, rounds: 8 },
  { id: "30_30", workSec: 30, restSec: 30, rounds: 10 },
  { id: "4x4", workSec: 240, restSec: 180, rounds: 4 },
  { id: "emom", workSec: 45, restSec: 15, rounds: 10 },
];

const cleanHiit = (config: HiitConfig): HiitConfig => ({
  workSec: Math.max(1, Math.round(config.workSec) || 1),
  restSec: Math.max(0, Math.round(config.restSec) || 0),
  rounds: Math.max(1, Math.round(config.rounds) || 1),
});

const hiitTotal = ({ workSec, restSec, rounds }: HiitConfig) =>
  rounds * workSec + (rounds - 1) * restSec;

const hiitElapsedSec = (run: HiitRun | undefined, now: number) =>
  run ? Math.max(0, Math.floor(((run.pausedAt ?? now) - run.startedAt) / 1000)) : 0;

export const hiitState = (config: HiitConfig, run: HiitRun | undefined, now: number) => {
  const { workSec, restSec, rounds } = cleanHiit(config);
  const totalSec = hiitTotal({ workSec, restSec, rounds });
  const elapsedSec = Math.min(totalSec, hiitElapsedSec(run, now));
  const base = { rounds, totalSec, elapsedSec, running: !!run && !run.pausedAt };
  if (elapsedSec >= totalSec) {
    return { ...base, phase: "done" as const, round: rounds, remainingSec: 0, running: false };
  }
  const cycle = workSec + restSec;
  const roundIdx = Math.floor(elapsedSec / cycle);
  const inCycle = elapsedSec - roundIdx * cycle;
  return inCycle < workSec
    ? { ...base, phase: "work" as const, round: roundIdx + 1, remainingSec: workSec - inCycle }
    : { ...base, phase: "rest" as const, round: roundIdx + 1, remainingSec: cycle - inCycle };
};

export const toggleHiit = (
  config: HiitConfig,
  run: HiitRun | undefined,
  now: number,
): HiitRun | undefined => {
  const state = hiitState(config, run, now);
  if (!run || state.phase === "done") return { startedAt: now };
  if (run.pausedAt === undefined) return { ...run, pausedAt: now };
  return { startedAt: run.startedAt + now - run.pausedAt };
};

export const hiitWorkout = (
  config: HiitConfig,
  run: HiitRun | undefined,
  now: number,
  name: string,
): Workout => {
  const clean = cleanHiit(config);
  const state = hiitState(clean, run, now);
  const durationSec = state.elapsedSec || state.totalSec;
  const startedAt = now - durationSec * 1000;
  return {
    kind: "workout",
    day: dayOf(new Date(startedAt)),
    sport: "hiit",
    name,
    startedAt,
    endedAt: now,
    durationSec,
    notes: `${clean.workSec}s / ${clean.restSec}s × ${clean.rounds}`,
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

  if (!countsAsSession(doc.data)) return undefined;
  const stats = workoutStats(doc.data);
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
    .filter((s) => isWorkSet(s) && s.rpe !== undefined)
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

const expectedPrSessions = { beginner: 6, intermediate: 3, returning: 4 };

export const trainingScore = (
  docs: Doc<Data>[],
  today: string,
  language: Language,
): TrainingScore | undefined => {
  const from28 = shiftDay(today, -27);
  const recent28 = workoutsOf(docs).filter(
    ({ data }) => data.day >= from28 && data.day <= today && countsAsSession(data),
  );
  if (recent28.length === 0) return undefined;
  const profile = profileOf(docs);
  const training = profile.training ?? {};

  const target = (training.days ?? 3) * 4;
  const activeWeeks = new Set(
    recent28.map(({ data }) => {
      const diff = Math.floor((Date.parse(today) - Date.parse(data.day)) / (7 * 86_400_000));
      return Math.max(0, Math.min(3, diff));
    }),
  ).size;
  const consistency = Math.min(
    40,
    Math.round((Math.min(recent28.length, target) / target) * 28 + (activeWeeks / 4) * 12),
  );

  const prs28d = recent28.filter((w) => workoutPRs(docs, w.id).length > 0).length;
  const expected = expectedPrSessions[training.experience ?? "intermediate"];
  const expectedNow = profile.aim === "lose" ? Math.ceil(expected / 2) : expected;
  const progression = Math.round(14 + 21 * Math.min(1, prs28d / expectedNow));

  const from7 = shiftDay(today, -6);
  const goodMuscles = weeklyMuscleSets(docs, today, language, 7).filter((m) => m.sets >= 6).length;
  const cardioMin = recent28
    .filter(({ data }) => data.day >= from7 && isActivityWorkout(data))
    .reduce((sum, { data }) => sum + workoutStats(data).durationSec / 60, 0);
  const balance = Math.round(
    Math.max((Math.min(goodMuscles, 5) / 5) * 25, (Math.min(150, cardioMin) / 150) * 25),
  );

  return {
    score: consistency + progression + balance,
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
