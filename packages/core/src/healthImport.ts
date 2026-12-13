import { clockOf, dayOf, shiftDay, type Data } from "./diary.ts";
import type { Health } from "./health.ts";
import type { Doc } from "./store.ts";
import { workoutsOf, type Sport, type Workout } from "./workouts.ts";

export type HealthSource = "apple_health" | "health_connect";

export type ImportedSleep = {
  bed?: string | undefined;
  wake?: string | undefined;
  hours: number;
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

export const mergeImportedHealth = (
  current: Health,
  incoming: Pick<ImportedDayHealth, "steps" | "sleep">,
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

  return changed ? next : null;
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
