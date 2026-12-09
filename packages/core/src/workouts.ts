import { dayOf, parseAmount, shiftDay, type Data } from "./diary.ts";
import {
  exerciseById,
  exerciseName,
  type MuscleGroup,
  type ResolvedExercise,
} from "./exercises.ts";
import { translator, type Language } from "./i18n.ts";
import { newId, type Doc, type Store } from "./store.ts";
import { inUnit, type Units } from "./units.ts";

export const sports = [
  "strength",
  "calisthenics",
  "crossfit",
  "running",
  "cycling",
  "swimming",
  "walking",
  "hiking",
  "rowing",
  "elliptical",
  "stair_climber",
  "hiit",
  "cardio",
  "yoga",
  "pilates",
  "mobility",
  "football",
  "basketball",
  "volleyball",
  "tennis",
  "badminton",
  "climbing",
  "boxing",
  "martial_arts",
  "skiing",
  "snowboarding",
  "skating",
  "dancing",
  "other",
] as const;
export type Sport = (typeof sports)[number];

export const sportGroups = [
  "endurance",
  "strength",
  "mind_body",
  "team_racket",
  "outdoor_winter",
  "combat_other",
] as const;
export type SportGroup = (typeof sportGroups)[number];

export type PaceMode = "pace_km" | "speed" | "pace_100m" | "pace_500m" | "none";

export type SportMeta = {
  group: SportGroup;
  strength?: true;
  distance?: true;
  elevation?: true;
  swimming?: true;
  cadence?: true;
  power?: true;
  paceMode: PaceMode;
};

export const sportCatalog: Record<Sport, SportMeta> = {
  strength: { group: "strength", strength: true, paceMode: "none" },
  calisthenics: { group: "strength", strength: true, paceMode: "none" },
  crossfit: { group: "strength", strength: true, paceMode: "none" },
  running: {
    group: "endurance",
    distance: true,
    elevation: true,
    cadence: true,
    paceMode: "pace_km",
  },
  cycling: {
    group: "endurance",
    distance: true,
    elevation: true,
    cadence: true,
    power: true,
    paceMode: "speed",
  },
  swimming: { group: "endurance", distance: true, swimming: true, paceMode: "pace_100m" },
  walking: {
    group: "endurance",
    distance: true,
    elevation: true,
    cadence: true,
    paceMode: "pace_km",
  },
  hiking: { group: "endurance", distance: true, elevation: true, paceMode: "pace_km" },
  rowing: {
    group: "endurance",
    distance: true,
    cadence: true,
    power: true,
    paceMode: "pace_500m",
  },
  elliptical: { group: "endurance", distance: true, paceMode: "pace_km" },
  stair_climber: { group: "endurance", elevation: true, paceMode: "none" },
  hiit: { group: "endurance", paceMode: "none" },
  cardio: { group: "endurance", distance: true, paceMode: "none" },
  yoga: { group: "mind_body", paceMode: "none" },
  pilates: { group: "mind_body", paceMode: "none" },
  mobility: { group: "mind_body", paceMode: "none" },
  football: { group: "team_racket", distance: true, paceMode: "none" },
  basketball: { group: "team_racket", paceMode: "none" },
  volleyball: { group: "team_racket", paceMode: "none" },
  tennis: { group: "team_racket", paceMode: "none" },
  badminton: { group: "team_racket", paceMode: "none" },
  climbing: { group: "outdoor_winter", elevation: true, paceMode: "none" },
  skiing: { group: "outdoor_winter", distance: true, elevation: true, paceMode: "speed" },
  snowboarding: { group: "outdoor_winter", distance: true, elevation: true, paceMode: "speed" },
  skating: { group: "outdoor_winter", distance: true, paceMode: "speed" },
  boxing: { group: "combat_other", paceMode: "none" },
  martial_arts: { group: "combat_other", paceMode: "none" },
  dancing: { group: "combat_other", paceMode: "none" },
  other: { group: "combat_other", distance: true, paceMode: "none" },
};

export const popularSports: readonly Sport[] = [
  "running",
  "cycling",
  "swimming",
  "walking",
  "hiking",
  "hiit",
  "yoga",
  "rowing",
  "football",
  "climbing",
];

export const sportMeta = (sport: Sport): SportMeta => sportCatalog[sport];

export const isActivityWorkout = (workout: Pick<Workout, "sport" | "entries">) =>
  !sportMeta(workout.sport).strength && (!workout.entries || workout.entries.length === 0);

const distanceFmt: Partial<Record<Language, readonly [Intl.NumberFormat, Intl.NumberFormat]>> = {};
const distanceFormatters = (language: Language) =>
  (distanceFmt[language] ??= [
    new Intl.NumberFormat(language, { maximumFractionDigits: 0 }),
    new Intl.NumberFormat(language, { maximumFractionDigits: 2 }),
  ]);

export const distanceUnit = (units: Units) =>
  units.height === "in"
    ? ({ long: "mi", longM: 1609.344, short: "ft", shortM: 0.3048 } as const)
    : ({ long: "km", longM: 1000, short: "m", shortM: 1 } as const);

export const formatDistance = (
  distanceM: number,
  units: Units,
  language: Language,
  sport?: Sport,
) => {
  if (!Number.isFinite(distanceM) || distanceM <= 0) return "";
  const [meters, decimal] = distanceFormatters(language);
  const { long, longM } = distanceUnit(units);
  if (sport === "swimming" || (long === "km" && distanceM < 1000)) {
    return `${meters.format(Math.round(distanceM))} m`;
  }
  return `${decimal.format(distanceM / longM)} ${long}`;
};

export const formatElevation = (elevationM: number, units: Units, language: Language) => {
  const { short, shortM } = distanceUnit(units);
  return `${distanceFormatters(language)[0].format(Math.round(elevationM / shortM))} ${short}`;
};

export const derivedPace = (
  sport: Sport,
  durationSec: number,
  distanceM: number | undefined,
  units: Units,
): { label: string; paceSecPerKm?: number; speedKmh?: number } | undefined => {
  if (!distanceM || distanceM <= 0 || !durationSec || durationSec <= 0) return undefined;
  const mode = sportMeta(sport).paceMode;
  if (mode === "none") return undefined;
  const { long, longM } = distanceUnit(units);
  if (mode === "speed") {
    const kmh = distanceM / 1000 / (durationSec / 3600);
    const val = distanceM / longM / (durationSec / 3600);
    return {
      label: `${val.toFixed(1)} ${long === "mi" ? "mph" : "km/h"}`,
      speedKmh: Math.round(kmh * 10) / 10,
    };
  }
  if (mode === "pace_100m") {
    const secPer100 = Math.round(durationSec / (distanceM / 100));
    return { label: `${formatTimerClock(secPer100)} /100m` };
  }
  if (mode === "pace_500m") {
    const secPer500 = Math.round(durationSec / (distanceM / 500));
    return { label: `${formatTimerClock(secPer500)} /500m` };
  }
  const paceSecPerKm = durationSec / (distanceM / 1000);
  return {
    label: `${formatTimerClock(Math.round(durationSec / (distanceM / longM)))} /${long}`,
    paceSecPerKm: Math.round(paceSecPerKm),
  };
};

export type WorkoutSet = {
  weightKg?: number;
  reps?: number;
  repsR?: number;
  durationSec?: number;
  durationSecR?: number;
  distKm?: number;
  rpe?: number;
  rir?: number;
  warmup?: true;
  done: boolean;
  doneAt?: number;
};

export type WorkoutEntry = {
  exerciseId: string;
  exerciseName: string;
  uni?: true;
  note?: string;
  sets: WorkoutSet[];
};

export type WorkoutSplit = {
  distanceM?: number;
  durationSec: number;
  avgHr?: number;
  elevationM?: number;
};

export type WorkoutMetrics = {
  distanceM?: number;
  elevationGainM?: number;
  avgHr?: number;
  maxHr?: number;
  kcal?: number;
  avgCadence?: number;
  avgPowerW?: number;
  laps?: number;
  poolLengthM?: number;
  splits?: WorkoutSplit[];
};

export type WorkoutSource = {
  app: string;
  externalId?: string;
};

export const jointSpots = [
  "none",
  "shoulder",
  "elbow",
  "wrist",
  "back",
  "hip",
  "knee",
  "ankle",
] as const;
export type JointSpot = (typeof jointSpots)[number];

export type WorkoutCheck = {
  effort?: number;
  pump?: number;
  joints?: JointSpot;
  focus?: number;
};

export type Workout = {
  kind: "workout";
  day: string;
  sport: Sport;
  name: string;
  startedAt: number;
  endedAt?: number;
  durationSec?: number;
  templateId?: string;
  planId?: string;
  notes?: string;
  entries?: WorkoutEntry[];
  metrics?: WorkoutMetrics;
  source?: WorkoutSource;
  check?: WorkoutCheck;
};

export type TemplateExercise = {
  exerciseId: string;
  sets: number;
  reps?: string;
  restSec?: number;
  uni?: true;
  note?: string;
};

export type WorkoutTemplate = {
  kind: "workoutTemplate";
  name: string;
  exercises: TemplateExercise[];
};

export type WorkoutPlan = {
  kind: "workoutPlan";
  name: string;
  schedule: (string | null)[];
  active?: true;
};

export type ProgressionSuggestion =
  | { type: "up"; weightKg: number; reps: number }
  | { type: "reps"; weightKg: number; reps: number };

export type DraftEntry = WorkoutEntry & {
  uid: string;
  targetReps?: string;
  targetRestSec?: number;
  suggestion?: ProgressionSuggestion;
};
export type RestTimer = { startedAt: number; durationSec: number };

export type WorkoutDraft = {
  editingId?: string;
  sport: Sport;
  name: string;
  startedAt: number;
  endedAt?: number;
  durationSec?: number;
  notes?: string;
  templateId?: string;
  planId?: string;
  check?: WorkoutCheck;
  metrics?: WorkoutMetrics;
  source?: WorkoutSource;
  entries: DraftEntry[];
  rest?: RestTimer;
  defaultRestSec: number;
};

export const defaultRestSec = 90;

export const workoutsOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Workout> => doc.data.kind === "workout")
    .sort((a, b) => b.data.startedAt - a.data.startedAt);

const workoutsOn = (docs: Doc<Data>[], day: string) =>
  workoutsOf(docs).filter(({ data }) => data.day === day);

const lastExerciseSets = (docs: Doc<Data>[], exerciseId: string): WorkoutSet[] => {
  for (const { data } of workoutsOf(docs)) {
    const entry = data.entries?.find((item) => item.exerciseId === exerciseId);
    if (entry && entry.sets.length > 0) return entry.sets;
  }
  return [];
};

const cleanSet = (set: Partial<WorkoutSet>): WorkoutSet => ({
  ...(set.weightKg !== undefined && Number.isFinite(set.weightKg) && set.weightKg >= 0
    ? { weightKg: Math.round(set.weightKg * 1000) / 1000 }
    : {}),
  ...(set.reps !== undefined && Number.isFinite(set.reps) && set.reps >= 0
    ? { reps: Math.round(set.reps) }
    : {}),
  ...(set.repsR !== undefined && Number.isFinite(set.repsR) && set.repsR >= 0
    ? { repsR: Math.round(set.repsR) }
    : {}),
  ...(set.durationSec !== undefined && Number.isFinite(set.durationSec) && set.durationSec >= 0
    ? { durationSec: Math.round(set.durationSec) }
    : {}),
  ...(set.durationSecR !== undefined && Number.isFinite(set.durationSecR) && set.durationSecR >= 0
    ? { durationSecR: Math.round(set.durationSecR) }
    : {}),
  ...(set.distKm !== undefined && Number.isFinite(set.distKm) && set.distKm >= 0
    ? { distKm: Math.round(set.distKm * 1000) / 1000 }
    : {}),
  ...(set.rpe !== undefined && Number.isFinite(set.rpe) && set.rpe >= 1 && set.rpe <= 10
    ? { rpe: Math.round(set.rpe * 2) / 2 }
    : {}),
  ...(set.rir !== undefined && Number.isFinite(set.rir) && set.rir >= 0 && set.rir <= 10
    ? { rir: Math.round(set.rir * 2) / 2 }
    : {}),
  ...(set.warmup ? { warmup: true as const } : {}),
  done: Boolean(set.done),
  ...(set.doneAt !== undefined && Number.isFinite(set.doneAt) ? { doneAt: set.doneAt } : {}),
});

const clonePrefill = (source: WorkoutSet, keepWarmup = true): WorkoutSet =>
  cleanSet({
    ...(source.weightKg !== undefined ? { weightKg: source.weightKg } : {}),
    ...(source.reps !== undefined ? { reps: source.reps } : {}),
    ...(source.repsR !== undefined ? { repsR: source.repsR } : {}),
    ...(source.durationSec !== undefined ? { durationSec: source.durationSec } : {}),
    ...(source.durationSecR !== undefined ? { durationSecR: source.durationSecR } : {}),
    ...(source.distKm !== undefined ? { distKm: source.distKm } : {}),
    ...(keepWarmup && source.warmup ? { warmup: true as const } : {}),
    done: false,
  });

export const hasSetData = (set: WorkoutSet) =>
  set.done ||
  (set.weightKg !== undefined && set.weightKg > 0) ||
  (set.reps !== undefined && set.reps > 0) ||
  (set.repsR !== undefined && set.repsR > 0) ||
  (set.durationSec !== undefined && set.durationSec > 0) ||
  (set.durationSecR !== undefined && set.durationSecR > 0) ||
  (set.distKm !== undefined && set.distKm > 0);

export const startDraft = (
  name: string,
  now: number,
  sport: Sport = "strength",
  restSec = defaultRestSec,
): WorkoutDraft => ({
  sport,
  name,
  startedAt: now,
  entries: [],
  defaultRestSec: restSec,
});

export const addDraftExercise = (
  draft: WorkoutDraft,
  exercise: ResolvedExercise,
  docs: Doc<Data>[],
  uid = newId(),
): WorkoutDraft => {
  const previous = lastExerciseSets(docs, exercise.id);
  const count = previous.length > 0 ? previous.length : exercise.unit === "cardio" ? 1 : 3;
  const sets = Array.from({ length: count }, (_, i) => {
    const prev = previous[i] ?? previous.at(-1);
    return prev ? clonePrefill(prev) : { done: false };
  });
  const entry: DraftEntry = {
    uid,
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    ...(exercise.unilateral ? { uni: true as const } : {}),
    sets,
  };
  return { ...draft, entries: [...draft.entries, entry] };
};

export const removeDraftExercise = (draft: WorkoutDraft, uid: string): WorkoutDraft => ({
  ...draft,
  entries: draft.entries.filter((entry) => entry.uid !== uid),
});

export const updateDraftEntry = (
  draft: WorkoutDraft,
  uid: string,
  patch: { note?: string | undefined; uni?: boolean | undefined },
): WorkoutDraft => ({
  ...draft,
  entries: draft.entries.map((entry) => {
    if (entry.uid !== uid) return entry;
    const next: DraftEntry = { ...entry };
    if ("note" in patch) {
      if (patch.note) next.note = patch.note;
      else delete next.note;
    }
    if ("uni" in patch) {
      if (patch.uni) next.uni = true;
      else delete next.uni;
    }
    return next;
  }),
});

export const addDraftSet = (draft: WorkoutDraft, uid: string): WorkoutDraft => ({
  ...draft,
  entries: draft.entries.map((entry) => {
    if (entry.uid !== uid) return entry;
    const prev = entry.sets.at(-1);
    const nextSet = prev ? clonePrefill(prev, false) : { done: false };
    return { ...entry, sets: [...entry.sets, nextSet] };
  }),
});

export const removeDraftSet = (
  draft: WorkoutDraft,
  uid: string,
  setIndex: number,
): WorkoutDraft => ({
  ...draft,
  entries: draft.entries.map((entry) =>
    entry.uid === uid ? { ...entry, sets: entry.sets.filter((_, i) => i !== setIndex) } : entry,
  ),
});

export type SetPatch = {
  weightKg?: number | undefined;
  reps?: number | undefined;
  repsR?: number | undefined;
  durationSec?: number | undefined;
  durationSecR?: number | undefined;
  distKm?: number | undefined;
  rpe?: number | undefined;
  rir?: number | undefined;
  warmup?: boolean | undefined;
  done?: boolean | undefined;
};

export const updateDraftSet = (
  draft: WorkoutDraft,
  uid: string,
  setIndex: number,
  patch: SetPatch,
): WorkoutDraft => ({
  ...draft,
  entries: draft.entries.map((entry) => {
    if (entry.uid !== uid) return entry;
    return {
      ...entry,
      sets: entry.sets.map((set, i) => {
        if (i !== setIndex) return set;
        const merged: Partial<WorkoutSet> = { ...set };
        if ("weightKg" in patch) {
          if (patch.weightKg === undefined) delete merged.weightKg;
          else merged.weightKg = patch.weightKg;
        }
        if ("reps" in patch) {
          if (patch.reps === undefined) delete merged.reps;
          else merged.reps = patch.reps;
        }
        if ("repsR" in patch) {
          if (patch.repsR === undefined) delete merged.repsR;
          else merged.repsR = patch.repsR;
        }
        if ("durationSec" in patch) {
          if (patch.durationSec === undefined) delete merged.durationSec;
          else merged.durationSec = patch.durationSec;
        }
        if ("durationSecR" in patch) {
          if (patch.durationSecR === undefined) delete merged.durationSecR;
          else merged.durationSecR = patch.durationSecR;
        }
        if ("distKm" in patch) {
          if (patch.distKm === undefined) delete merged.distKm;
          else merged.distKm = patch.distKm;
        }
        if ("rpe" in patch) {
          if (patch.rpe === undefined) delete merged.rpe;
          else merged.rpe = patch.rpe;
        }
        if ("rir" in patch) {
          if (patch.rir === undefined) delete merged.rir;
          else merged.rir = patch.rir;
        }
        if ("warmup" in patch) {
          if (patch.warmup) merged.warmup = true;
          else delete merged.warmup;
        }
        if ("done" in patch && patch.done !== undefined) merged.done = patch.done;
        return cleanSet(merged);
      }),
    };
  }),
});

export const toggleDraftSetDone = (
  draft: WorkoutDraft,
  uid: string,
  setIndex: number,
  now: number,
): WorkoutDraft => {
  let restSec = 0;
  const entries = draft.entries.map((entry) => {
    if (entry.uid !== uid) return entry;
    return {
      ...entry,
      sets: entry.sets.map((set, i) => {
        if (i !== setIndex) return set;
        const nextDone = !set.done;
        const duration = entry.targetRestSec ?? draft.defaultRestSec;
        if (nextDone && !set.warmup && !draft.editingId && duration > 0) restSec = duration;
        const next: WorkoutSet = { ...set, done: nextDone };
        if (nextDone) next.doneAt = now;
        else delete next.doneAt;
        return next;
      }),
    };
  });
  return restSec > 0
    ? { ...draft, entries, rest: { startedAt: now, durationSec: restSec } }
    : { ...draft, entries };
};

export const restRemainingSec = (rest: RestTimer | undefined, now: number) =>
  rest ? Math.max(0, Math.ceil((rest.startedAt + rest.durationSec * 1000 - now) / 1000)) : 0;

export const adjustRestTimer = (
  draft: WorkoutDraft,
  deltaSec: number,
  now: number,
): WorkoutDraft => {
  const remaining = restRemainingSec(draft.rest, now);
  const next = Math.max(0, remaining + deltaSec);
  if (next === 0) {
    const out: WorkoutDraft = { ...draft };
    delete out.rest;
    return out;
  }
  return { ...draft, rest: { startedAt: now, durationSec: next } };
};

export const clearRestTimer = (draft: WorkoutDraft): WorkoutDraft => {
  const out: WorkoutDraft = { ...draft };
  delete out.rest;
  return out;
};

export const finishDraft = (
  draft: WorkoutDraft,
  now: number,
  language: Language,
): Workout | undefined => {
  const entries: WorkoutEntry[] = draft.entries
    .map((entry) => {
      const sets = entry.sets.filter(hasSetData).map((set) => {
        const cleaned = cleanSet({ ...set, done: true });
        if (entry.uni && cleaned.reps !== undefined && cleaned.repsR === undefined) {
          cleaned.repsR = cleaned.reps;
        }
        if (entry.uni && cleaned.durationSec !== undefined && cleaned.durationSecR === undefined) {
          cleaned.durationSecR = cleaned.durationSec;
        }
        return cleaned;
      });
      return {
        exerciseId: entry.exerciseId,
        exerciseName: entry.exerciseName,
        ...(entry.uni ? { uni: true as const } : {}),
        ...(entry.note?.trim() ? { note: entry.note.trim() } : {}),
        sets,
      };
    })
    .filter((entry) => entry.sets.length > 0);

  if (entries.length === 0) return undefined;

  const endedAt = draft.editingId
    ? (draft.endedAt ?? Math.max(now, draft.startedAt))
    : Math.max(now, draft.startedAt);
  const durationSec = draft.editingId
    ? (draft.durationSec ?? Math.max(0, Math.round((endedAt - draft.startedAt) / 1000)))
    : Math.max(0, Math.round((endedAt - draft.startedAt) / 1000));
  return {
    kind: "workout",
    day: dayOf(new Date(draft.startedAt)),
    sport: draft.sport,
    name: draft.name.trim() || translator(language)("tab.workout"),
    startedAt: draft.startedAt,
    endedAt,
    durationSec,
    ...(draft.templateId ? { templateId: draft.templateId } : {}),
    ...(draft.planId ? { planId: draft.planId } : {}),
    ...(draft.notes?.trim() ? { notes: draft.notes.trim() } : {}),
    ...(draft.check ? { check: draft.check } : {}),
    ...(draft.metrics ? { metrics: draft.metrics } : {}),
    ...(draft.source ? { source: draft.source } : {}),
    entries,
  };
};

export type ActivityInput = {
  sport: Sport;
  name: string;
  defaultName: string;
  day: string;
  durationMin: string;
  distance: string;
  elevation: string;
  avgHr: string;
  maxHr: string;
  kcal: string;
  cadence: string;
  powerW: string;
  laps: string;
  poolLengthM: string;
  notes: string;
};

const positive = (text: string) => {
  const n = parseAmount(text);
  return n && n > 0 ? n : undefined;
};

export const activityWorkout = (
  existing: Workout | undefined,
  input: ActivityInput,
  today: string,
  now: number,
  units: Units,
): Workout | undefined => {
  const meta = sportMeta(input.sport);
  const { longM, shortM } = distanceUnit(units);
  const durationSec = Math.round((positive(input.durationMin) ?? 0) * 60);
  const distance = positive(input.distance);
  const laps = meta.swimming ? positive(input.laps) : undefined;
  const pool = laps ? positive(input.poolLengthM) : undefined;
  const distanceM = distance
    ? distance * (meta.swimming ? 1 : longM)
    : laps && pool
      ? laps * pool
      : undefined;
  if (!durationSec && !distanceM) return undefined;

  const metrics: WorkoutMetrics = { ...existing?.metrics };
  const set = (key: Exclude<keyof WorkoutMetrics, "splits">, value: number | undefined) => {
    if (value) metrics[key] = Math.round(value);
    else delete metrics[key];
  };
  set("distanceM", distanceM);
  set("elevationGainM", meta.elevation ? (positive(input.elevation) ?? 0) * shortM : undefined);
  set("avgHr", positive(input.avgHr));
  set("maxHr", positive(input.maxHr));
  set("kcal", positive(input.kcal));
  set("avgCadence", meta.cadence ? positive(input.cadence) : undefined);
  set("avgPowerW", meta.power ? positive(input.powerW) : undefined);
  set("laps", laps);
  set("poolLengthM", pool);

  const day = /^\d{4}-\d{2}-\d{2}$/.test(input.day.trim()) ? input.day.trim() : today;
  const startedAt =
    existing && existing.day === day
      ? existing.startedAt
      : day === today
        ? now
        : new Date(`${day}T12:00:00`).getTime();
  const out: Workout = {
    ...existing,
    kind: "workout",
    day,
    sport: input.sport,
    name: input.name.trim() || input.defaultName,
    startedAt,
    endedAt: startedAt + durationSec * 1000,
    durationSec,
    notes: input.notes.trim(),
    metrics,
  };
  if (!durationSec) delete out.durationSec;
  if (!out.notes) delete out.notes;
  if (Object.keys(metrics).length === 0) delete out.metrics;
  return out;
};

export const draftFromWorkout = (doc: Doc<Workout>, restSec = defaultRestSec): WorkoutDraft => ({
  editingId: doc.id,
  sport: doc.data.sport,
  name: doc.data.name,
  startedAt: doc.data.startedAt,
  ...(doc.data.endedAt !== undefined ? { endedAt: doc.data.endedAt } : {}),
  ...(doc.data.durationSec !== undefined ? { durationSec: doc.data.durationSec } : {}),
  ...(doc.data.templateId ? { templateId: doc.data.templateId } : {}),
  ...(doc.data.planId ? { planId: doc.data.planId } : {}),
  ...(doc.data.notes ? { notes: doc.data.notes } : {}),
  ...(doc.data.check ? { check: doc.data.check } : {}),
  ...(doc.data.metrics ? { metrics: doc.data.metrics } : {}),
  ...(doc.data.source ? { source: doc.data.source } : {}),
  entries: (doc.data.entries ?? []).map((entry): DraftEntry => {
    const out: DraftEntry = {
      uid: newId(),
      exerciseId: entry.exerciseId,
      exerciseName: entry.exerciseName,
      sets: entry.sets.map((s) => cleanSet(s)),
    };
    if (entry.uni) out.uni = true;
    if (entry.note) out.note = entry.note;
    return out;
  }),
  defaultRestSec: restSec,
});

export const repeatWorkout = (
  doc: Doc<Workout>,
  docs: Doc<Data>[],
  language: Language,
  now: number,
  restSec = defaultRestSec,
): WorkoutDraft => ({
  sport: doc.data.sport,
  name: doc.data.name,
  startedAt: now,
  ...(doc.data.templateId ? { templateId: doc.data.templateId } : {}),
  ...(doc.data.planId ? { planId: doc.data.planId } : {}),
  entries: (doc.data.entries ?? []).map((entry): DraftEntry => {
    const previous = lastExerciseSets(docs, entry.exerciseId);
    const source = previous.length > 0 ? previous : entry.sets;
    const count = Math.max(1, entry.sets.length);
    const out: DraftEntry = {
      uid: newId(),
      exerciseId: entry.exerciseId,
      exerciseName: exerciseName(docs, entry.exerciseId, language, entry.exerciseName),
      sets: Array.from({ length: count }, (_, i) => {
        const src = source[i] ?? source.at(-1);
        return src ? clonePrefill(src) : { done: false };
      }),
    };
    if (entry.uni) out.uni = true;
    if (entry.note) out.note = entry.note;
    return out;
  }),
  defaultRestSec: restSec,
});

export const isWorkoutDraft = (value: unknown): value is WorkoutDraft => {
  if (typeof value !== "object" || value === null) return false;
  const d = value as Partial<WorkoutDraft>;
  return (
    typeof d.name === "string" &&
    typeof d.sport === "string" &&
    sports.includes(d.sport) &&
    typeof d.startedAt === "number" &&
    Number.isFinite(d.startedAt) &&
    typeof d.defaultRestSec === "number" &&
    Array.isArray(d.entries)
  );
};

const setVolumeKg = (set: WorkoutSet) => ((set.reps ?? 0) + (set.repsR ?? 0)) * (set.weightKg ?? 0);

export const workoutStats = (
  workout: Pick<Workout, "entries" | "startedAt" | "endedAt" | "durationSec">,
) => {
  const entries = workout.entries ?? [];
  let sets = 0;
  let workingSets = 0;
  let volumeKg = 0;
  for (const entry of entries) {
    for (const set of entry.sets) {
      if (
        !set.done ||
        !(set.reps || set.repsR || set.durationSec || set.durationSecR || set.distKm)
      )
        continue;
      sets++;
      if (!set.warmup) {
        workingSets++;
        volumeKg += setVolumeKg(set);
      }
    }
  }
  const durationSec =
    workout.durationSec ??
    (workout.endedAt !== undefined
      ? Math.max(0, Math.round((workout.endedAt - workout.startedAt) / 1000))
      : 0);
  return {
    exercises: entries.length,
    sets,
    workingSets,
    volumeKg: Math.round(volumeKg),
    durationSec,
  };
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export const formatTimerClock = (totalSec: number) => {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
};

export const formatDuration = (totalSec: number) => {
  const mins = Math.max(0, Math.round(totalSec / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
};

export const weeklyWorkoutSummary = (docs: Doc<Data>[], day: string) => {
  const from = shiftDay(day, -6);
  const recent = workoutsOf(docs).filter(({ data }) => data.day >= from && data.day <= day);
  let workingSets = 0;
  let volumeKg = 0;
  let durationSec = 0;
  let distanceM = 0;
  let kcal = 0;
  for (const { data } of recent) {
    const stats = workoutStats(data);
    workingSets += stats.workingSets;
    volumeKg += stats.volumeKg;
    durationSec += stats.durationSec;
    distanceM += data.metrics?.distanceM ?? 0;
    kcal += data.metrics?.kcal ?? 0;
  }
  return {
    sessions: recent.length,
    workingSets,
    volumeKg: Math.round(volumeKg),
    durationMin: Math.round(durationSec / 60),
    distanceM: Math.round(distanceM),
    kcal: Math.round(kcal),
    recent,
  };
};

export type SportSummary = {
  sport: Sport;
  sessions: number;
  durationMin: number;
  distanceM: number;
  kcal: number;
};

export const weeklySportBreakdown = (
  docs: Doc<Data>[],
  today: string,
  days = 7,
): SportSummary[] => {
  const from = shiftDay(today, -(days - 1));
  const map = new Map<Sport, SportSummary>();
  for (const { data } of workoutsOf(docs)) {
    if (data.day < from || data.day > today) continue;
    const stats = workoutStats(data);
    const cur = map.get(data.sport) ?? {
      sport: data.sport,
      sessions: 0,
      durationMin: 0,
      distanceM: 0,
      kcal: 0,
    };
    cur.sessions++;
    cur.durationMin += Math.round(stats.durationSec / 60);
    cur.distanceM += Math.round(data.metrics?.distanceM ?? 0);
    cur.kcal += Math.round(data.metrics?.kcal ?? 0);
    map.set(data.sport, cur);
  }
  return [...map.values()].sort((a, b) => b.durationMin - a.durationMin || b.sessions - a.sessions);
};

export type SportWeeklyPoint = {
  weekStart: string;
  sessions: number;
  durationMin: number;
  distanceM: number;
};

export const sportWeeklySeries = (
  docs: Doc<Data>[],
  sport: Sport,
  today: string,
  weeks = 8,
): SportWeeklyPoint[] => {
  const thisMonday = shiftDay(today, -weekdayMon(today));
  const buckets: SportWeeklyPoint[] = Array.from({ length: weeks }, (_, i) => ({
    weekStart: shiftDay(thisMonday, (i - (weeks - 1)) * 7),
    sessions: 0,
    durationMin: 0,
    distanceM: 0,
  }));
  const firstDay = buckets[0]?.weekStart;
  if (!firstDay) return [];
  const lastDay = shiftDay(thisMonday, 6);

  for (const { data } of workoutsOf(docs)) {
    if (data.sport !== sport || data.day < firstDay || data.day > lastDay) continue;
    const monday = shiftDay(data.day, -weekdayMon(data.day));
    const bucket = buckets.find((b) => b.weekStart === monday);
    if (!bucket) continue;
    bucket.sessions++;
    bucket.durationMin += Math.round(workoutStats(data).durationSec / 60);
    bucket.distanceM += Math.round(data.metrics?.distanceM ?? 0);
  }
  return buckets;
};

export const loggedActivitySports = (docs: Doc<Data>[]): Sport[] => {
  const seen = new Set<Sport>();
  for (const { data } of workoutsOf(docs)) {
    if (!sportMeta(data.sport).strength) seen.add(data.sport);
  }
  return [...seen];
};

export const templatesOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<WorkoutTemplate> => doc.data.kind === "workoutTemplate")
    .sort((a, b) => a.data.name.localeCompare(b.data.name));

export const plansOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<WorkoutPlan> => doc.data.kind === "workoutPlan")
    .sort((a, b) => b.updatedAt - a.updatedAt);

export const activePlanOf = (docs: Doc<Data>[]) =>
  plansOf(docs).find(({ data }) => data.active) ?? plansOf(docs)[0];

export const activatePlan = async (store: Store<Data>, docs: Doc<Data>[], planId: string) => {
  const plans = plansOf(docs);
  await Promise.all(
    plans.flatMap((doc) => {
      if (doc.id === planId && !doc.data.active) {
        return [store.put({ ...doc.data, active: true }, doc.id)];
      }
      if (doc.id !== planId && doc.data.active) {
        const next: WorkoutPlan = {
          kind: "workoutPlan",
          name: doc.data.name,
          schedule: doc.data.schedule,
        };
        return [store.put(next, doc.id)];
      }
      return [];
    }),
  );
};

const parseRepRange = (reps?: string): [number, number] | undefined => {
  if (!reps) return undefined;
  const nums = reps
    .match(/\d+/g)
    ?.map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  if (!nums || nums.length === 0) return undefined;
  const first = nums[0]!;
  const second = nums[1] ?? first;
  return [Math.min(first, second), Math.max(first, second)];
};

const effectiveReps = (set: WorkoutSet) =>
  set.repsR !== undefined ? Math.min(set.reps ?? 0, set.repsR) : (set.reps ?? 0);

export const suggestProgression = (
  docs: Doc<Data>[],
  exercise: ResolvedExercise,
  targetReps?: string,
  targetSets = 1,
): ProgressionSuggestion | undefined => {
  if (exercise.unit !== "kg") return undefined;
  const range = parseRepRange(targetReps);
  if (!range) return undefined;
  const [lo, hi] = range;
  const working = lastExerciseSets(docs, exercise.id).filter(
    (s) => s.done && !s.warmup && (s.weightKg ?? 0) > 0 && effectiveReps(s) > 0,
  );
  if (working.length === 0) return undefined;

  const topWeight = Math.max(...working.map((s) => s.weightKg ?? 0));
  const atTop = working.filter((s) => (s.weightKg ?? 0) === topWeight);
  const minReps = Math.min(...atTop.map(effectiveReps));
  const enoughSets = atTop.length >= Math.min(Math.max(1, targetSets), working.length);

  if (enoughSets && minReps >= hi) {
    const step = topWeight >= 20 ? 2.5 : 1.25;
    return {
      type: "up",
      weightKg: Math.round((topWeight + step) * 100) / 100,
      reps: lo,
    };
  }
  if (minReps < hi) {
    return { type: "reps", weightKg: topWeight, reps: minReps + 1 };
  }
  return undefined;
};

export const startDraftFromTemplate = (
  templateDoc: Doc<WorkoutTemplate>,
  docs: Doc<Data>[],
  language: Language,
  now: number,
  planId?: string,
  restSec = defaultRestSec,
): WorkoutDraft => {
  const entries: DraftEntry[] = templateDoc.data.exercises.map((item) => {
    const exercise = exerciseById(docs, item.exerciseId, language);
    const nSets = Math.max(1, Math.round(item.sets || 3));
    const previous = lastExerciseSets(docs, item.exerciseId);
    const suggestion = exercise ? suggestProgression(docs, exercise, item.reps, nSets) : undefined;
    const range = parseRepRange(item.reps);
    const uni = item.uni ?? (exercise?.unilateral ? true : undefined);

    const sets: WorkoutSet[] = Array.from({ length: nSets }, (_, i) => {
      const prev = previous[i] ?? previous.at(-1);
      if (suggestion?.type === "up") {
        return cleanSet({
          weightKg: suggestion.weightKg,
          reps: suggestion.reps,
          ...(uni ? { repsR: suggestion.reps } : {}),
          done: false,
        });
      }
      if (prev) return clonePrefill(prev, false);
      return cleanSet({
        ...(range ? { reps: range[0] } : {}),
        ...(uni && range ? { repsR: range[0] } : {}),
        done: false,
      });
    });

    return {
      uid: newId(),
      exerciseId: item.exerciseId,
      exerciseName: exercise?.name ?? item.exerciseId,
      ...(uni ? { uni: true as const } : {}),
      ...(item.note?.trim() ? { note: item.note.trim() } : {}),
      ...(item.reps?.trim() ? { targetReps: item.reps.trim() } : {}),
      ...(item.restSec !== undefined && item.restSec >= 0 ? { targetRestSec: item.restSec } : {}),
      ...(suggestion ? { suggestion } : {}),
      sets,
    };
  });

  return {
    sport: "strength",
    name: templateDoc.data.name,
    startedAt: now,
    templateId: templateDoc.id,
    ...(planId ? { planId } : {}),
    entries,
    defaultRestSec: restSec,
  };
};

export const estimateTemplateMinutes = (template: WorkoutTemplate, restSec = defaultRestSec) => {
  if (template.exercises.length === 0) return 0;
  const totalSec = template.exercises.reduce(
    (acc, ex) => acc + Math.max(1, ex.sets) * (45 + (ex.restSec ?? restSec)),
    0,
  );
  return Math.round(totalSec / 60) + 5;
};

export const weekdayMon = (day: string) => {
  const d = new Date(`${day}T12:00`);
  return (d.getDay() + 6) % 7;
};

export const nextScheduledWorkout = (docs: Doc<Data>[], today: string) => {
  const plan = activePlanOf(docs);
  if (!plan) return undefined;
  const todayDow = weekdayMon(today);
  const doneToday = new Set(
    workoutsOn(docs, today)
      .map(({ data }) => data.templateId)
      .filter((id): id is string => Boolean(id)),
  );
  for (let offset = 0; offset < 7; offset++) {
    const dow = (todayDow + offset) % 7;
    const tplId = plan.data.schedule[dow];
    if (!tplId) continue;
    if (offset === 0 && doneToday.has(tplId)) continue;
    const template = templatesOf(docs).find((doc) => doc.id === tplId);
    if (template) return { plan, template, dow, inDays: offset };
  }
  return undefined;
};

export type PRKind = "e1rm" | "weight" | "reps" | "volume";

export type ExercisePRs = {
  bestE1rmKg?: { value: number; weightKg: number; reps: number; day: string; workoutId: string };
  bestWeightKg?: { value: number; reps: number; day: string; workoutId: string };
  bestReps?: { value: number; weightKg: number; day: string; workoutId: string };
  bestVolumeKg?: { value: number; day: string; workoutId: string };
};

export type WorkoutPR = {
  exerciseId: string;
  exerciseName: string;
  kind: PRKind;
  value: number;
  previous: number;
};

export type ProgressMetric = "e1rm" | "weight" | "volume" | "reps";

export type ExerciseSession = {
  workoutId: string;
  workoutName: string;
  day: string;
  startedAt: number;
  bestE1rmKg: number;
  bestWeightKg: number;
  bestReps: number;
  volumeKg: number;
  workingSets: number;
  sets: WorkoutSet[];
  prs: PRKind[];
};

export type WeeklyVolumePoint = {
  weekStart: string;
  sessions: number;
  sets: number;
  volumeKg: number;
};

export type MuscleVolume = {
  muscle: MuscleGroup;
  sets: number;
};

export const e1rm = (weightKg: number, reps: number) => {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
};

const entryPerformance = (entry: WorkoutEntry) => {
  let bestE1rmKg = 0;
  let bestE1rmWeight = 0;
  let bestE1rmReps = 0;
  let bestWeightKg = 0;
  let bestWeightReps = 0;
  let bestReps = 0;
  let bestRepsWeight = 0;
  let volumeKg = 0;
  let workingSets = 0;

  for (const set of entry.sets) {
    if (!set.done || set.warmup) continue;
    workingSets++;
    const w = set.weightKg ?? 0;
    const r = effectiveReps(set);
    volumeKg += setVolumeKg(set);

    const est = e1rm(w, r);
    if (est > bestE1rmKg) {
      bestE1rmKg = est;
      bestE1rmWeight = w;
      bestE1rmReps = r;
    }
    if (w > bestWeightKg || (w === bestWeightKg && w > 0 && r > bestWeightReps)) {
      bestWeightKg = w;
      bestWeightReps = r;
    }
    if (r > bestReps || (r === bestReps && r > 0 && w > bestRepsWeight)) {
      bestReps = r;
      bestRepsWeight = w;
    }
  }

  return {
    bestE1rmKg,
    bestE1rmWeight,
    bestE1rmReps,
    bestWeightKg,
    bestWeightReps,
    bestReps,
    bestRepsWeight,
    volumeKg: Math.round(volumeKg),
    workingSets,
  };
};

export const exercisePRs = (
  docs: Doc<Data>[],
  exerciseId: string,
  beforeStartedAt?: number,
  excludeWorkoutId?: string,
): ExercisePRs => {
  const out: ExercisePRs = {};
  const ordered = workoutsOf(docs).reverse();
  for (const doc of ordered) {
    if (excludeWorkoutId && doc.id === excludeWorkoutId) continue;
    if (beforeStartedAt !== undefined && doc.data.startedAt >= beforeStartedAt) continue;
    for (const entry of doc.data.entries ?? []) {
      if (entry.exerciseId !== exerciseId) continue;
      const p = entryPerformance(entry);
      if (p.bestE1rmKg > (out.bestE1rmKg?.value ?? 0)) {
        out.bestE1rmKg = {
          value: p.bestE1rmKg,
          weightKg: p.bestE1rmWeight,
          reps: p.bestE1rmReps,
          day: doc.data.day,
          workoutId: doc.id,
        };
      }
      if (
        p.bestWeightKg > (out.bestWeightKg?.value ?? 0) ||
        (p.bestWeightKg > 0 &&
          p.bestWeightKg === out.bestWeightKg?.value &&
          p.bestWeightReps > out.bestWeightKg.reps)
      ) {
        out.bestWeightKg = {
          value: p.bestWeightKg,
          reps: p.bestWeightReps,
          day: doc.data.day,
          workoutId: doc.id,
        };
      }
      if (
        p.bestReps > (out.bestReps?.value ?? 0) ||
        (p.bestReps > 0 &&
          p.bestReps === out.bestReps?.value &&
          p.bestRepsWeight > out.bestReps.weightKg)
      ) {
        out.bestReps = {
          value: p.bestReps,
          weightKg: p.bestRepsWeight,
          day: doc.data.day,
          workoutId: doc.id,
        };
      }
      if (p.volumeKg > (out.bestVolumeKg?.value ?? 0)) {
        out.bestVolumeKg = {
          value: p.volumeKg,
          day: doc.data.day,
          workoutId: doc.id,
        };
      }
    }
  }
  return out;
};

export const detectWorkoutPRs = (
  docs: Doc<Data>[],
  workout: Workout,
  excludeWorkoutId?: string,
): WorkoutPR[] => {
  const prs: WorkoutPR[] = [];
  const seen = new Set<string>();
  for (const entry of workout.entries ?? []) {
    if (seen.has(entry.exerciseId)) continue;
    seen.add(entry.exerciseId);
    const sameEntries = (workout.entries ?? []).filter((e) => e.exerciseId === entry.exerciseId);
    const combined: WorkoutEntry =
      sameEntries.length === 1 ? entry : { ...entry, sets: sameEntries.flatMap((e) => e.sets) };
    const p = entryPerformance(combined);
    const prev = exercisePRs(docs, entry.exerciseId, workout.startedAt, excludeWorkoutId);

    if (prev.bestE1rmKg && p.bestE1rmKg > prev.bestE1rmKg.value) {
      prs.push({
        exerciseId: entry.exerciseId,
        exerciseName: entry.exerciseName,
        kind: "e1rm",
        value: p.bestE1rmKg,
        previous: prev.bestE1rmKg.value,
      });
    }
    if (prev.bestWeightKg && p.bestWeightKg > prev.bestWeightKg.value) {
      prs.push({
        exerciseId: entry.exerciseId,
        exerciseName: entry.exerciseName,
        kind: "weight",
        value: p.bestWeightKg,
        previous: prev.bestWeightKg.value,
      });
    }
    if (prev.bestReps && p.bestReps > prev.bestReps.value) {
      prs.push({
        exerciseId: entry.exerciseId,
        exerciseName: entry.exerciseName,
        kind: "reps",
        value: p.bestReps,
        previous: prev.bestReps.value,
      });
    }
    if (prev.bestVolumeKg && p.volumeKg > prev.bestVolumeKg.value) {
      prs.push({
        exerciseId: entry.exerciseId,
        exerciseName: entry.exerciseName,
        kind: "volume",
        value: p.volumeKg,
        previous: prev.bestVolumeKg.value,
      });
    }
  }
  return prs;
};

type RunningBest = { e1rm: number; weight: number; reps: number; volume: number };

const prCache = new WeakMap<Doc<Data>[], { length: number; byId: Map<string, WorkoutPR[]> }>();

const workoutPRMap = (docs: Doc<Data>[]): Map<string, WorkoutPR[]> => {
  const hit = prCache.get(docs);
  if (hit && hit.length === docs.length) return hit.byId;
  const byId = new Map<string, WorkoutPR[]>();
  const bests = new Map<string, RunningBest>();
  const ordered = workoutsOf(docs).reverse();

  for (let i = 0; i < ordered.length;) {
    const startedAt = ordered[i]!.data.startedAt;
    let j = i + 1;
    while (j < ordered.length && ordered[j]!.data.startedAt === startedAt) j++;

    for (let k = i; k < j; k++) {
      const doc = ordered[k]!;
      const prs: WorkoutPR[] = [];
      const seen = new Set<string>();
      const entries = doc.data.entries ?? [];
      for (const entry of entries) {
        if (seen.has(entry.exerciseId)) continue;
        seen.add(entry.exerciseId);
        const prev = bests.get(entry.exerciseId);
        if (!prev) continue;
        const same = entries.filter((e) => e.exerciseId === entry.exerciseId);
        const combined: WorkoutEntry =
          same.length === 1 ? entry : { ...entry, sets: same.flatMap((e) => e.sets) };
        const p = entryPerformance(combined);
        if (prev.e1rm > 0 && p.bestE1rmKg > prev.e1rm) {
          prs.push({
            exerciseId: entry.exerciseId,
            exerciseName: entry.exerciseName,
            kind: "e1rm",
            value: p.bestE1rmKg,
            previous: prev.e1rm,
          });
        }
        if (prev.weight > 0 && p.bestWeightKg > prev.weight) {
          prs.push({
            exerciseId: entry.exerciseId,
            exerciseName: entry.exerciseName,
            kind: "weight",
            value: p.bestWeightKg,
            previous: prev.weight,
          });
        }
        if (prev.reps > 0 && p.bestReps > prev.reps) {
          prs.push({
            exerciseId: entry.exerciseId,
            exerciseName: entry.exerciseName,
            kind: "reps",
            value: p.bestReps,
            previous: prev.reps,
          });
        }
        if (prev.volume > 0 && p.volumeKg > prev.volume) {
          prs.push({
            exerciseId: entry.exerciseId,
            exerciseName: entry.exerciseName,
            kind: "volume",
            value: p.volumeKg,
            previous: prev.volume,
          });
        }
      }
      byId.set(doc.id, prs);
    }

    for (let k = i; k < j; k++) {
      for (const entry of ordered[k]!.data.entries ?? []) {
        const p = entryPerformance(entry);
        const cur = bests.get(entry.exerciseId) ?? { e1rm: 0, weight: 0, reps: 0, volume: 0 };
        if (p.bestE1rmKg > cur.e1rm) cur.e1rm = p.bestE1rmKg;
        if (p.bestWeightKg > cur.weight) cur.weight = p.bestWeightKg;
        if (p.bestReps > cur.reps) cur.reps = p.bestReps;
        if (p.volumeKg > cur.volume) cur.volume = p.volumeKg;
        bests.set(entry.exerciseId, cur);
      }
    }

    i = j;
  }

  prCache.set(docs, { length: docs.length, byId });
  return byId;
};

export const workoutPRs = (docs: Doc<Data>[], workoutId: string): WorkoutPR[] =>
  workoutPRMap(docs).get(workoutId) ?? [];

export const exerciseHistory = (docs: Doc<Data>[], exerciseId: string): ExerciseSession[] => {
  const ordered = workoutsOf(docs).reverse();
  const sessions: ExerciseSession[] = [];
  let maxE1rm = 0;
  let maxWeight = 0;
  let maxReps = 0;
  let maxVolume = 0;

  for (const doc of ordered) {
    const matched = (doc.data.entries ?? []).filter((e) => e.exerciseId === exerciseId);
    if (matched.length === 0) continue;
    const combined: WorkoutEntry =
      matched.length === 1 ? matched[0]! : { ...matched[0]!, sets: matched.flatMap((e) => e.sets) };
    const p = entryPerformance(combined);
    const prs: PRKind[] = [];
    if (maxE1rm > 0 && p.bestE1rmKg > maxE1rm) prs.push("e1rm");
    if (maxWeight > 0 && p.bestWeightKg > maxWeight) prs.push("weight");
    if (maxReps > 0 && p.bestReps > maxReps) prs.push("reps");
    if (maxVolume > 0 && p.volumeKg > maxVolume) prs.push("volume");

    if (p.bestE1rmKg > maxE1rm) maxE1rm = p.bestE1rmKg;
    if (p.bestWeightKg > maxWeight) maxWeight = p.bestWeightKg;
    if (p.bestReps > maxReps) maxReps = p.bestReps;
    if (p.volumeKg > maxVolume) maxVolume = p.volumeKg;

    sessions.push({
      workoutId: doc.id,
      workoutName: doc.data.name,
      day: doc.data.day,
      startedAt: doc.data.startedAt,
      bestE1rmKg: p.bestE1rmKg,
      bestWeightKg: p.bestWeightKg,
      bestReps: p.bestReps,
      volumeKg: p.volumeKg,
      workingSets: p.workingSets,
      sets: combined.sets,
      prs,
    });
  }
  return sessions;
};

export const exerciseChart = (
  sessions: ExerciseSession[],
  metric: ProgressMetric,
  units: Units,
) => {
  const raw = sessions
    .map((s) => {
      const value =
        metric === "reps"
          ? s.bestReps
          : inUnit(
              units,
              "weight",
              metric === "e1rm" ? s.bestE1rmKg : metric === "weight" ? s.bestWeightKg : s.volumeKg,
            );
      return { session: s, value: Math.round(value * 10) / 10 };
    })
    .filter((item) => item.value > 0);

  if (raw.length === 0) return undefined;
  const vals = raw.map((r) => r.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const pad = maxVal === minVal ? Math.max(1, Math.round(maxVal * 0.1)) : (maxVal - minVal) * 0.12;
  const lo = Math.max(0, Math.floor(minVal - pad));
  const hi = Math.ceil(maxVal + pad);
  const span = Math.max(1, hi - lo);
  const points = raw.map((item, i) => ({
    workoutId: item.session.workoutId,
    day: item.session.day,
    value: item.value,
    isPr: item.session.prs.includes(metric),
    x: raw.length === 1 ? 0.5 : i / (raw.length - 1),
    y: (item.value - lo) / span,
  }));
  return { lo, hi, points };
};

export const trainedExercises = (docs: Doc<Data>[], language: Language) => {
  const map = new Map<
    string,
    {
      exerciseId: string;
      name: string;
      sessions: number;
      lastDay: string;
      lastStartedAt: number;
      bestE1rmKg: number;
      bestWeightKg: number;
      bestReps: number;
    }
  >();

  for (const doc of workoutsOf(docs)) {
    const seenInWorkout = new Set<string>();
    for (const entry of doc.data.entries ?? []) {
      const p = entryPerformance(entry);
      const cur = map.get(entry.exerciseId);
      if (!cur) {
        map.set(entry.exerciseId, {
          exerciseId: entry.exerciseId,
          name: exerciseName(docs, entry.exerciseId, language, entry.exerciseName),
          sessions: 1,
          lastDay: doc.data.day,
          lastStartedAt: doc.data.startedAt,
          bestE1rmKg: p.bestE1rmKg,
          bestWeightKg: p.bestWeightKg,
          bestReps: p.bestReps,
        });
        seenInWorkout.add(entry.exerciseId);
      } else {
        if (!seenInWorkout.has(entry.exerciseId)) {
          cur.sessions++;
          seenInWorkout.add(entry.exerciseId);
        }
        if (p.bestE1rmKg > cur.bestE1rmKg) cur.bestE1rmKg = p.bestE1rmKg;
        if (p.bestWeightKg > cur.bestWeightKg) cur.bestWeightKg = p.bestWeightKg;
        if (p.bestReps > cur.bestReps) cur.bestReps = p.bestReps;
      }
    }
  }
  return [...map.values()].sort((a, b) => b.lastStartedAt - a.lastStartedAt);
};

export const weeklyVolumeSeries = (
  docs: Doc<Data>[],
  today: string,
  weeks = 8,
): WeeklyVolumePoint[] => {
  const thisMonday = shiftDay(today, -weekdayMon(today));
  const buckets: WeeklyVolumePoint[] = Array.from({ length: weeks }, (_, i) => ({
    weekStart: shiftDay(thisMonday, (i - (weeks - 1)) * 7),
    sessions: 0,
    sets: 0,
    volumeKg: 0,
  }));
  const firstDay = buckets[0]?.weekStart;
  if (!firstDay) return [];
  const lastDay = shiftDay(thisMonday, 6);

  for (const { data } of workoutsOf(docs)) {
    if (data.day < firstDay || data.day > lastDay) continue;
    const monday = shiftDay(data.day, -weekdayMon(data.day));
    const bucket = buckets.find((b) => b.weekStart === monday);
    if (!bucket) continue;
    const stats = workoutStats(data);
    bucket.sessions++;
    bucket.sets += stats.workingSets;
    bucket.volumeKg += stats.volumeKg;
  }
  return buckets;
};

export const weeklyMuscleSets = (
  docs: Doc<Data>[],
  today: string,
  language: Language,
  days = 7,
): MuscleVolume[] => {
  const from = shiftDay(today, -(days - 1));
  const counts = new Map<MuscleGroup, number>();
  for (const { data } of workoutsOf(docs)) {
    if (data.day < from || data.day > today) continue;
    for (const entry of data.entries ?? []) {
      const working = entry.sets.filter((s) => s.done && !s.warmup).length;
      if (working === 0) continue;
      const ex = exerciseById(docs, entry.exerciseId, language);
      for (const muscle of ex?.muscles ?? []) {
        counts.set(muscle, (counts.get(muscle) ?? 0) + working);
      }
    }
  }
  return [...counts.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets);
};
