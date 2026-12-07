import { dayOf, shiftDay, type Data } from "./diary.ts";
import type { ResolvedExercise } from "./exercises.ts";
import { newId, type Doc } from "./store.ts";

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
};

export type DraftEntry = WorkoutEntry & { uid: string };
export type RestTimer = { startedAt: number; durationSec: number };

export type WorkoutDraft = {
  sport: Sport;
  name: string;
  startedAt: number;
  notes?: string;
  templateId?: string;
  planId?: string;
  entries: DraftEntry[];
  rest?: RestTimer;
  defaultRestSec: number;
};

export const defaultRestSec = 90;

export const workoutsOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Workout> => doc.data.kind === "workout")
    .sort((a, b) => b.data.startedAt - a.data.startedAt);

export const workoutsOn = (docs: Doc<Data>[], day: string) =>
  workoutsOf(docs).filter(({ data }) => data.day === day);

export const lastExerciseSets = (docs: Doc<Data>[], exerciseId: string): WorkoutSet[] => {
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
      const trimmed = patch.note?.trim();
      if (trimmed) next.note = trimmed;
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
  let startRest = false;
  const entries = draft.entries.map((entry) => {
    if (entry.uid !== uid) return entry;
    return {
      ...entry,
      sets: entry.sets.map((set, i) => {
        if (i !== setIndex) return set;
        const nextDone = !set.done;
        if (nextDone && !set.warmup && draft.defaultRestSec > 0) startRest = true;
        const next: WorkoutSet = { ...set, done: nextDone };
        if (nextDone) next.doneAt = now;
        else delete next.doneAt;
        return next;
      }),
    };
  });
  return startRest
    ? { ...draft, entries, rest: { startedAt: now, durationSec: draft.defaultRestSec } }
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

export const finishDraft = (draft: WorkoutDraft, now: number): Workout | undefined => {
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

  const endedAt = Math.max(now, draft.startedAt);
  const durationSec = Math.max(0, Math.round((endedAt - draft.startedAt) / 1000));
  return {
    kind: "workout",
    day: dayOf(new Date(draft.startedAt)),
    sport: draft.sport,
    name: draft.name.trim() || "Workout",
    startedAt: draft.startedAt,
    endedAt,
    durationSec,
    ...(draft.templateId ? { templateId: draft.templateId } : {}),
    ...(draft.planId ? { planId: draft.planId } : {}),
    ...(draft.notes?.trim() ? { notes: draft.notes.trim() } : {}),
    entries,
  };
};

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

export const setVolumeKg = (set: WorkoutSet) =>
  ((set.reps ?? 0) + (set.repsR ?? 0)) * (set.weightKg ?? 0);

export const workoutStats = (
  workout: Pick<Workout, "entries" | "startedAt" | "endedAt" | "durationSec">,
) => {
  const entries = workout.entries ?? [];
  let sets = 0;
  let workingSets = 0;
  let volumeKg = 0;
  for (const entry of entries) {
    for (const set of entry.sets) {
      if (!set.done) continue;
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
  for (const { data } of recent) {
    const stats = workoutStats(data);
    workingSets += stats.workingSets;
    volumeKg += stats.volumeKg;
    durationSec += stats.durationSec;
  }
  return {
    sessions: recent.length,
    workingSets,
    volumeKg: Math.round(volumeKg),
    durationMin: Math.round(durationSec / 60),
    recent,
  };
};
