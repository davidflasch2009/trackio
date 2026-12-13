import { clockOf, dayOf, shiftDay, type Data } from "./diary.ts";
import type { Health } from "./health.ts";
import type { Doc } from "./store.ts";
import { workoutsOf, type Sport, type Workout } from "./workouts.ts";

export const healthSources = [
  "apple_health",
  "health_connect",
  "garmin",
  "fitbit",
  "oura",
  "whoop",
  "polar",
  "withings",
] as const;
export type HealthSource = (typeof healthSources)[number];

export type SleepStages = {
  deepMin?: number | undefined;
  remMin?: number | undefined;
  lightMin?: number | undefined;
  awakeMin?: number | undefined;
};

export type TrackerMetrics = {
  source: HealthSource;
  restingHr?: number | undefined;
  avgHr?: number | undefined;
  hrvMs?: number | undefined;
  activeKcal?: number | undefined;
  vo2Max?: number | undefined;
  spo2Pct?: number | undefined;
  stress?: number | undefined;
  bodyTempC?: number | undefined;
  sleepStages?: SleepStages | undefined;
};

export type TrackerConnection = {
  source: HealthSource;
  connectedAt: number;
  lastSyncAt?: number | undefined;
  metrics: string[];
};

export const trackerMetricKeys = [
  "steps",
  "sleep",
  "sleepStages",
  "workouts",
  "heartRate",
  "restingHr",
  "hrv",
  "activeKcal",
  "vo2Max",
  "spo2",
  "bodyTemp",
] as const;

export type ImportedSleep = {
  bed?: string | undefined;
  wake?: string | undefined;
  hours: number;
  stages?: SleepStages | undefined;
};

export type ImportedWorkout = {
  externalId: string;
  sport: string;
  name?: string | undefined;
  startedAt: number;
  endedAt: number;
  distanceM?: number | undefined;
  kcal?: number | undefined;
};

export type ImportedDayHealth = {
  source: HealthSource;
  day: string;
  steps?: number | undefined;
  sleep?: ImportedSleep | undefined;
  tracker?: TrackerMetrics | undefined;
  workouts?: ImportedWorkout[] | undefined;
};

const sportAliases: Record<string, Sport> = {
  running: "running",
  run: "running",
  running_treadmill: "running",
  cycling: "cycling",
  biking: "cycling",
  biking_stationary: "cycling",
  swimming: "swimming",
  swimming_pool: "swimming",
  swimming_open_water: "swimming",
  walking: "walking",
  hiking: "hiking",
  rowing: "rowing",
  rowing_machine: "rowing",
  elliptical: "elliptical",
  stairclimbing: "stair_climber",
  stair_climbing: "stair_climber",
  stair_climbing_machine: "stair_climber",
  highintensityintervaltraining: "hiit",
  high_intensity_interval_training: "hiit",
  hiit: "hiit",
  traditionalstrengthtraining: "strength",
  functionalstrengthtraining: "strength",
  weightlifting: "strength",
  strength_training: "strength",
  calisthenics: "calisthenics",
  crossfit: "crossfit",
  yoga: "yoga",
  pilates: "pilates",
  flexibility: "mobility",
  stretching: "mobility",
  soccer: "football",
  football: "football",
  football_american: "football",
  basketball: "basketball",
  volleyball: "volleyball",
  tennis: "tennis",
  badminton: "badminton",
  padel: "padel",
  climbing: "climbing",
  rock_climbing: "climbing",
  boxing: "boxing",
  martialarts: "martial_arts",
  martial_arts: "martial_arts",
  downhillskiing: "skiing",
  crosscountryskiing: "skiing",
  skiing: "skiing",
  snowboarding: "snowboarding",
  skating: "skating",
  dance: "dancing",
  dancing: "dancing",
  cardio: "cardio",
};

export const mapExternalSport = (raw: string): Sport => {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/^hkworkoutactivitytype/, "")
    .replace(/^exercise_type_/, "")
    .replace(/[\s-]+/g, "_");
  return sportAliases[key] ?? sportAliases[key.replaceAll("_", "")] ?? "other";
};

export const sleepWindowMs = (day: string, nowMs: number) => {
  const start = new Date(`${shiftDay(day, -1)}T18:00:00`).getTime();
  const end = Math.min(new Date(`${day}T18:00:00`).getTime(), nowMs);
  return Number.isFinite(start) && end > start ? { startMs: start, endMs: end } : null;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

const cleanStages = (stages?: SleepStages): SleepStages | undefined => {
  if (!stages) return undefined;
  const out: SleepStages = {};
  if (stages.deepMin && stages.deepMin > 0) out.deepMin = Math.round(stages.deepMin);
  if (stages.remMin && stages.remMin > 0) out.remMin = Math.round(stages.remMin);
  if (stages.lightMin && stages.lightMin > 0) out.lightMin = Math.round(stages.lightMin);
  if (stages.awakeMin && stages.awakeMin > 0) out.awakeMin = Math.round(stages.awakeMin);
  return Object.keys(out).length > 0 ? out : undefined;
};

const cleanTracker = (
  incoming?: TrackerMetrics,
  stages?: SleepStages,
): TrackerMetrics | undefined => {
  if (!incoming) return undefined;
  const mergedStages = cleanStages(incoming.sleepStages ?? stages);
  const out: TrackerMetrics = { source: incoming.source };
  if (incoming.restingHr && incoming.restingHr > 0) out.restingHr = Math.round(incoming.restingHr);
  if (incoming.avgHr && incoming.avgHr > 0) out.avgHr = Math.round(incoming.avgHr);
  if (incoming.hrvMs && incoming.hrvMs > 0) out.hrvMs = Math.round(incoming.hrvMs);
  if (incoming.activeKcal && incoming.activeKcal > 0)
    out.activeKcal = Math.round(incoming.activeKcal);
  if (incoming.vo2Max && incoming.vo2Max > 0) out.vo2Max = round1(incoming.vo2Max);
  if (incoming.spo2Pct && incoming.spo2Pct > 0) out.spo2Pct = round1(incoming.spo2Pct);
  if (incoming.stress !== undefined && incoming.stress >= 0)
    out.stress = Math.round(incoming.stress);
  if (incoming.bodyTempC && incoming.bodyTempC > 0) out.bodyTempC = round1(incoming.bodyTempC);
  if (mergedStages) out.sleepStages = mergedStages;
  return Object.keys(out).length > 1 ? out : undefined;
};

export const mergeImportedHealth = (
  current: Health,
  incoming: Pick<ImportedDayHealth, "steps" | "sleep" | "tracker">,
): Health | null => {
  let changed = false;
  const next: Health = { ...current };

  if (incoming.steps !== undefined && Number.isFinite(incoming.steps)) {
    const steps = Math.max(current.steps ?? 0, Math.round(incoming.steps));
    if (steps > 0 && steps !== current.steps) {
      next.steps = steps;
      changed = true;
    }
  }

  if (incoming.sleep && Number.isFinite(incoming.sleep.hours) && incoming.sleep.hours > 0) {
    const hours = Math.round(incoming.sleep.hours * 10) / 10;
    const hasManualClock = Boolean(current.bed && current.wake);
    if (
      !hasManualClock &&
      (current.sleepHours === undefined || Math.abs(current.sleepHours - hours) >= 0.1)
    ) {
      next.sleepHours = hours;
      changed = true;
    }
    if (!current.bed && incoming.sleep.bed) {
      next.bed = incoming.sleep.bed;
      changed = true;
    }
    if (!current.wake && incoming.sleep.wake) {
      next.wake = incoming.sleep.wake;
      changed = true;
    }
  }

  const tracker = cleanTracker(incoming.tracker, incoming.sleep?.stages);
  if (tracker && JSON.stringify(tracker) !== JSON.stringify(current.tracker)) {
    next.tracker = tracker;
    changed = true;
  }

  return changed ? next : null;
};

export const removeImportedHealthData = (docs: Doc<Data>[], source: HealthSource) => {
  const healthUpdates: { id: string; data: Health }[] = [];
  const workoutRemovals: string[] = [];
  for (const doc of docs) {
    if (doc.data.kind === "health" && doc.data.tracker?.source === source) {
      const { tracker: _drop, ...rest } = doc.data;
      healthUpdates.push({ id: doc.id, data: rest });
    } else if (doc.data.kind === "workout" && doc.data.source?.app === source) {
      workoutRemovals.push(doc.id);
    }
  }
  return { healthUpdates, workoutRemovals };
};

const avgOf = (values: number[], digits = 0) =>
  values.length > 0
    ? Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(digits))
    : undefined;

export const trackerSummary7d = (docs: Doc<Data>[], day: string) => {
  const from = shiftDay(day, -6);
  const items = docs
    .map((doc) => doc.data)
    .filter(
      (data): data is Health & { tracker: TrackerMetrics } =>
        data.kind === "health" && !!data.tracker && data.day >= from && data.day <= day,
    )
    .map((h) => h.tracker);

  if (items.length === 0) return undefined;
  const pick = (fn: (t: TrackerMetrics) => number | undefined) =>
    items.map(fn).filter((v): v is number => v !== undefined);

  return {
    days: items.length,
    avgRestingHr: avgOf(pick((t) => t.restingHr)),
    avgHrvMs: avgOf(pick((t) => t.hrvMs)),
    avgActiveKcal: avgOf(pick((t) => t.activeKcal)),
    avgVo2Max: avgOf(
      pick((t) => t.vo2Max),
      1,
    ),
    avgSpo2Pct: avgOf(
      pick((t) => t.spo2Pct),
      1,
    ),
    avgStress: avgOf(pick((t) => t.stress)),
  };
};

const safeIdPart = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);

export const importedWorkoutId = (source: HealthSource, externalId: string) =>
  `workout:${source}:${safeIdPart(externalId)}`;

const overlapMarginMs = 5 * 60_000;

export const importedWorkoutsToPut = (
  docs: Doc<Data>[],
  source: HealthSource,
  incoming: ImportedWorkout[],
  sportLabel: (sport: Sport) => string,
): { id: string; data: Workout }[] => {
  const existing = workoutsOf(docs);
  const out: { id: string; data: Workout }[] = [];

  for (const item of incoming) {
    if (!item.externalId || !Number.isFinite(item.startedAt) || !Number.isFinite(item.endedAt)) {
      continue;
    }
    if (item.endedAt <= item.startedAt) continue;
    const id = importedWorkoutId(source, item.externalId);
    const sport = mapExternalSport(item.sport);
    const day = dayOf(new Date(item.startedAt));

    const alreadyExists = existing.some(
      (doc) =>
        doc.id === id ||
        (doc.data.source?.app === source && doc.data.source.externalId === item.externalId) ||
        (doc.data.day === day &&
          doc.data.sport === sport &&
          Math.abs(doc.data.startedAt - item.startedAt) <= overlapMarginMs),
    );
    if (alreadyExists) continue;

    const durationSec = Math.max(60, Math.round((item.endedAt - item.startedAt) / 1000));
    const metrics = {
      ...(item.distanceM && item.distanceM > 0 ? { distanceM: Math.round(item.distanceM) } : {}),
      ...(item.kcal && item.kcal > 0 ? { kcal: Math.round(item.kcal) } : {}),
    };

    out.push({
      id,
      data: {
        kind: "workout",
        day,
        sport,
        name: item.name?.trim() || sportLabel(sport),
        startedAt: Math.round(item.startedAt),
        endedAt: Math.round(item.endedAt),
        durationSec,
        ...(Object.keys(metrics).length > 0 ? { metrics } : {}),
        source: { app: source, externalId: item.externalId },
      },
    });
  }

  return out;
};

export const sleepClockRange = (intervals: { startMs: number; endMs: number }[]) => {
  const valid = intervals
    .filter((i) => Number.isFinite(i.startMs) && Number.isFinite(i.endMs) && i.endMs > i.startMs)
    .sort((a, b) => a.startMs - b.startMs);
  if (valid.length === 0) return null;

  const merged: { startMs: number; endMs: number }[] = [];
  for (const seg of valid) {
    const prev = merged.at(-1);
    if (prev && seg.startMs <= prev.endMs) prev.endMs = Math.max(prev.endMs, seg.endMs);
    else merged.push({ ...seg });
  }
  const totalMs = merged.reduce((sum, seg) => sum + (seg.endMs - seg.startMs), 0);
  const first = merged[0]!;
  const last = merged.at(-1)!;
  return {
    hours: Math.round((totalMs / 3_600_000) * 10) / 10,
    bed: clockOf(new Date(first.startMs)),
    wake: clockOf(new Date(last.endMs)),
  };
};
