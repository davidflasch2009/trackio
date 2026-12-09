import { dayOf, type Data } from "./diary.ts";
import {
  equipmentTypes,
  exerciseById,
  exerciseCategories,
  exerciseUnits,
  muscleGroups,
  type Equipment,
  type Exercise,
  type ExerciseCategory,
  type ExerciseUnit,
  type MuscleGroup,
} from "./exercises.ts";
import { translator, type Language } from "./i18n.ts";
import type { Store, Stored } from "./store.ts";
import { weightId } from "./weight.ts";
import {
  activePlanOf,
  hasSetData,
  type TemplateExercise,
  type Workout,
  type WorkoutEntry,
  type WorkoutPlan,
  type WorkoutSet,
  type WorkoutTemplate,
} from "./workouts.ts";

export type TrainioImportCounts = {
  total: number;
  exercises: number;
  templates: number;
  plans: number;
  workouts: number;
  weights: number;
};

type RawRecord = Record<string, unknown>;

const isRecord = (v: unknown): v is RawRecord => typeof v === "object" && v !== null;

const asArray = (v: unknown): RawRecord[] => {
  if (Array.isArray(v)) return v.filter(isRecord);
  if (isRecord(v)) {
    const out: RawRecord[] = [];
    for (const [id, item] of Object.entries(v)) {
      if (isRecord(item)) out.push(Object.assign({ id }, item));
    }
    return out;
  }
  return [];
};

const asString = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const asNumber = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(",", "."));
    if (Number.isFinite(n)) return n;
  }
  return undefined;
};

const toMillis = (v: unknown, fallback: number): number => {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return Math.round(v);
  if (typeof v === "string") {
    const parsed = Date.parse(v);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (isRecord(v)) {
    const sec = asNumber(v.seconds ?? v["_seconds"]);
    if (sec !== undefined && sec > 0) return Math.round(sec * 1000);
  }
  return fallback;
};

const toDay = (v: unknown, startedAt: number) => {
  const s = asString(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return dayOf(new Date(startedAt));
};

const mapCategory = (v: unknown): ExerciseCategory => {
  const s = asString(v).toLowerCase();
  return exerciseCategories.find((c) => c === s) ?? "full_body";
};

const mapEquipment = (v: unknown): Equipment => {
  const s = asString(v).toLowerCase();
  return equipmentTypes.find((e) => e === s) ?? "barbell";
};

const mapUnit = (v: unknown): ExerciseUnit => {
  const s = asString(v).toLowerCase();
  const exact = exerciseUnits.find((u) => u === s);
  if (exact) return exact;
  if (s === "weight" || s === "weight_reps") return "kg";
  if (s === "time" || s === "seconds") return "sec";
  return "kg";
};

const mapMuscles = (v: unknown): MuscleGroup[] => {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  const valid: MuscleGroup[] = [];
  for (const item of raw) {
    const s = asString(item).toLowerCase();
    const match = muscleGroups.find((m) => m === s);
    if (match && !valid.includes(match)) valid.push(match);
  }
  return valid.length > 0 ? valid : ["chest"];
};

const cleanImportedSet = (raw: RawRecord): WorkoutSet | undefined => {
  const weightKg = asNumber(raw.weightKg ?? raw.weight);
  const reps = asNumber(raw.reps);
  const repsR = asNumber(raw.repsR);
  const durationSec = asNumber(raw.durationSec ?? raw.sec);
  const durationSecR = asNumber(raw.durationSecR ?? raw.secR);
  const distKm = asNumber(raw.distKm ?? raw.dist);
  const rpe = asNumber(raw.rpe);
  const rir = asNumber(raw.rir);
  const doneAt = asNumber(raw.doneAt);

  const set: WorkoutSet = {
    ...(weightKg !== undefined && weightKg >= 0
      ? { weightKg: Math.round(weightKg * 1000) / 1000 }
      : {}),
    ...(reps !== undefined && reps >= 0 ? { reps: Math.round(reps) } : {}),
    ...(repsR !== undefined && repsR >= 0 ? { repsR: Math.round(repsR) } : {}),
    ...(durationSec !== undefined && durationSec >= 0
      ? { durationSec: Math.round(durationSec) }
      : {}),
    ...(durationSecR !== undefined && durationSecR >= 0
      ? { durationSecR: Math.round(durationSecR) }
      : {}),
    ...(distKm !== undefined && distKm >= 0 ? { distKm: Math.round(distKm * 1000) / 1000 } : {}),
    ...(rpe !== undefined && rpe >= 1 && rpe <= 10 ? { rpe: Math.round(rpe * 2) / 2 } : {}),
    ...(rir !== undefined && rir >= 0 && rir <= 10 ? { rir: Math.round(rir * 2) / 2 } : {}),
    ...(raw.warmup ? { warmup: true as const } : {}),
    done: raw.done === undefined ? true : Boolean(raw.done),
    ...(doneAt !== undefined && doneAt > 0 ? { doneAt: Math.round(doneAt) } : {}),
  };
  return hasSetData(set) ? set : undefined;
};

export const isTrainioBackup = (
  value: unknown,
): value is { app: "Trainio" | "GymLog"; data: RawRecord; exportedAt?: unknown } => {
  if (!isRecord(value)) return false;
  const app = value.app;
  return (app === "Trainio" || app === "GymLog") && isRecord(value.data);
};

export const isTrainioBackupText = (text: string): boolean => {
  try {
    return isTrainioBackup(JSON.parse(text));
  } catch {
    return false;
  }
};

export function parseTrainioBackup(
  text: string,
  language: Language,
  options: { includeWeight?: boolean; now?: number } = {},
): { docs: Stored<Data>[]; counts: TrainioImportCounts } {
  const parsed: unknown = JSON.parse(text);
  if (!isTrainioBackup(parsed)) throw new Error("not a trainio backup");

  const { data } = parsed;
  const t = translator(language);
  const fallbackTs = toMillis(parsed.exportedAt, options.now ?? Date.now());
  const docs: Stored<Data>[] = [];
  const counts: TrainioImportCounts = {
    total: 0,
    exercises: 0,
    templates: 0,
    plans: 0,
    workouts: 0,
    weights: 0,
  };

  // 1. Exercises (custom exercises + note overrides on seed exercises)
  const exUnits = new Map<string, ExerciseUnit>();
  for (const raw of asArray(data.exercises)) {
    const id = asString(raw.id);
    if (!id) continue;
    const note = asString(raw.note ?? raw.defaultNote);
    const seed = exerciseById([], id, "en");
    if (seed && !note) continue;
    const unit = seed?.unit ?? mapUnit(raw.unit ?? raw.type);
    exUnits.set(id, unit);
    const name = asString(raw.name);
    if (!seed && !name) continue;

    const exData: Exercise = seed
      ? {
          kind: "exercise",
          name: "",
          category: seed.category,
          muscles: [],
          equipment: seed.equipment,
          unit,
          note,
        }
      : {
          kind: "exercise",
          name,
          category: mapCategory(raw.category ?? raw.cat),
          muscles: mapMuscles(raw.muscles),
          equipment: mapEquipment(raw.equipment ?? raw.eq),
          unit,
          ...(raw.uni || raw.unilateral ? { unilateral: true as const } : {}),
          ...(note ? { note } : {}),
        };
    const updatedAt = toMillis(raw.updatedAt ?? raw.createdAt, fallbackTs);
    docs.push({ id, updatedAt, data: exData });
    counts.exercises++;
  }

  // 2. Templates
  const tplIdMap = new Map<string, string>();
  for (const raw of asArray(data.templates)) {
    const rawId = asString(raw.id);
    const name = asString(raw.name);
    const rawExs = asArray(raw.exercises);
    if (!rawId || (!name && rawExs.length === 0)) continue;

    const exercises: TemplateExercise[] = [];
    for (const item of rawExs) {
      const exerciseId = asString(item.exerciseId);
      if (!exerciseId) continue;
      const sets = Math.max(1, Math.round(asNumber(item.sets) ?? 3));
      const reps = asString(item.reps);
      const restSec = asNumber(item.restSec);
      const note = asString(item.notes ?? item.note);
      const out: TemplateExercise = { exerciseId, sets };
      if (reps) out.reps = reps;
      if (restSec !== undefined && restSec >= 0) out.restSec = Math.round(restSec);
      if (item.uni) out.uni = true;
      if (note) out.note = note;
      exercises.push(out);
    }

    const docId = `trainio:tpl:${rawId}`;
    tplIdMap.set(rawId, docId);
    const tplData: WorkoutTemplate = {
      kind: "workoutTemplate",
      name: name || t("tab.workout"),
      exercises,
    };
    docs.push({
      id: docId,
      updatedAt: toMillis(raw.updatedAt ?? raw.createdAt, fallbackTs),
      data: tplData,
    });
    counts.templates++;
  }

  // 3. Weekly plans
  const metaList = asArray(data.meta);
  const settingsMeta = metaList.find((m) => m.id === "settings");
  const activePlanRawId = asString(settingsMeta?.activePlanId);
  const planIdMap = new Map<string, string>();

  for (const raw of asArray(data.plans)) {
    const rawId = asString(raw.id);
    const name = asString(raw.name);
    if (!rawId || !Array.isArray(raw.schedule) || raw.schedule.length !== 7) continue;

    const schedule = raw.schedule.map((slot) => {
      const slotId = asString(slot);
      return slotId ? (tplIdMap.get(slotId) ?? null) : null;
    });
    const docId = `trainio:plan:${rawId}`;
    planIdMap.set(rawId, docId);
    const planData: WorkoutPlan = {
      kind: "workoutPlan",
      name: name || t("workout.plan"),
      schedule,
      ...(activePlanRawId && activePlanRawId === rawId ? { active: true as const } : {}),
    };
    docs.push({
      id: docId,
      updatedAt: toMillis(raw.updatedAt ?? raw.createdAt, fallbackTs),
      data: planData,
    });
    counts.plans++;
  }

  // 4. Workouts
  for (const raw of asArray(data.workouts)) {
    const rawId = asString(raw.id);
    if (!rawId) continue;

    const entries: WorkoutEntry[] = [];
    for (const item of asArray(raw.entries)) {
      const exerciseId = asString(item.exerciseId);
      if (!exerciseId) continue;
      const sets = asArray(item.sets)
        .map(cleanImportedSet)
        .filter((s): s is WorkoutSet => Boolean(s));
      if (sets.length === 0) continue;
      const note = asString(item.note ?? item.notes);
      const entry: WorkoutEntry = {
        exerciseId,
        exerciseName: asString(item.exerciseName) || exerciseId,
        sets,
      };
      if (item.uni) entry.uni = true;
      if (note) entry.note = note;
      entries.push(entry);
    }

    if (entries.length === 0) continue;

    const startedAt = toMillis(raw.startedAt ?? raw.createdAt, fallbackTs);
    const endedAt = raw.endedAt !== undefined ? toMillis(raw.endedAt, startedAt) : undefined;
    const rawDuration = asNumber(raw.durationSec);
    const durationSec =
      rawDuration !== undefined && rawDuration >= 0
        ? Math.round(rawDuration)
        : endedAt !== undefined
          ? Math.max(0, Math.round((endedAt - startedAt) / 1000))
          : 0;

    const allCardio = entries.every((e) => {
      const unit = exUnits.get(e.exerciseId) ?? exerciseById([], e.exerciseId, "en")?.unit;
      return unit === "cardio";
    });
    const rawTplId = asString(raw.templateId);
    const rawPlanId = asString(raw.planId);
    const notes = asString(raw.notes);

    const workoutData: Workout = {
      kind: "workout",
      day: toDay(raw.date, startedAt),
      sport: allCardio ? "cardio" : "strength",
      name: asString(raw.name) || asString(raw.planDayName) || t("tab.workout"),
      startedAt,
      ...(endedAt !== undefined ? { endedAt } : {}),
      ...(durationSec > 0 ? { durationSec } : {}),
      ...(rawTplId && tplIdMap.has(rawTplId) ? { templateId: tplIdMap.get(rawTplId)! } : {}),
      ...(rawPlanId && planIdMap.has(rawPlanId) ? { planId: planIdMap.get(rawPlanId)! } : {}),
      ...(notes ? { notes } : {}),
      entries,
      source: { app: "trainio", externalId: rawId },
    };

    docs.push({
      id: `trainio:workout:${rawId}`,
      updatedAt: toMillis(raw.updatedAt ?? raw.endedAt ?? raw.startedAt, fallbackTs),
      data: workoutData,
    });
    counts.workouts++;
  }

  // 5. Bodyweight entries from progress (optional, default on)
  if (options.includeWeight !== false) {
    const byDay = new Map<string, { kg: number; updatedAt: number }>();
    for (const raw of asArray(data.progress)) {
      const day = asString(raw.date);
      const kg = asNumber(raw.bodyWeightKg);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || kg === undefined || kg <= 0) continue;
      const updatedAt = toMillis(raw.updatedAt ?? raw.createdAt, fallbackTs);
      const prev = byDay.get(day);
      if (!prev || updatedAt >= prev.updatedAt) {
        byDay.set(day, { kg: Math.round(kg * 100) / 100, updatedAt });
      }
    }
    for (const [day, item] of byDay) {
      docs.push({
        id: weightId(day),
        updatedAt: item.updatedAt,
        data: { kind: "weight", day, kg: item.kg },
      });
      counts.weights++;
    }
  }

  counts.total = docs.length;
  return { docs, counts };
}

export async function importTrainioBackup(
  store: Store<Data>,
  text: string,
  language: Language,
  options: { includeWeight?: boolean } = {},
): Promise<TrainioImportCounts> {
  const { docs } = parseTrainioBackup(text, language, options);
  const existingAll = store.all();
  const knownUpdatedAt = new Map(existingAll.map((doc) => [doc.id, doc.updatedAt]));
  const knownExternalWorkouts = new Set<string>();
  const existingWeightDays = new Set<string>();

  for (const doc of existingAll) {
    if (doc.deleted) continue;
    if (
      doc.data.kind === "workout" &&
      doc.data.source?.app === "trainio" &&
      doc.data.source.externalId
    ) {
      knownExternalWorkouts.add(doc.data.source.externalId);
    }
    if (doc.data.kind === "weight") {
      existingWeightDays.add(doc.data.day);
    }
  }

  const hasActivePlan = Boolean(activePlanOf(store.docs()));
  const toMerge: Stored<Data>[] = [];
  const counts: TrainioImportCounts = {
    total: 0,
    exercises: 0,
    templates: 0,
    plans: 0,
    workouts: 0,
    weights: 0,
  };

  for (const doc of docs) {
    if (doc.deleted) continue;
    const prevUpdatedAt = knownUpdatedAt.get(doc.id);
    if (prevUpdatedAt !== undefined && prevUpdatedAt >= doc.updatedAt) continue;

    if (
      doc.data.kind === "workout" &&
      doc.data.source?.externalId &&
      knownExternalWorkouts.has(doc.data.source.externalId) &&
      prevUpdatedAt === undefined
    ) {
      continue;
    }

    if (doc.data.kind === "weight" && existingWeightDays.has(doc.data.day)) {
      continue;
    }

    let nextDoc = doc;
    if (doc.data.kind === "workoutPlan" && doc.data.active && hasActivePlan) {
      const stripped: WorkoutPlan = {
        kind: "workoutPlan",
        name: doc.data.name,
        schedule: doc.data.schedule,
      };
      nextDoc = { id: doc.id, updatedAt: doc.updatedAt, data: stripped };
    }

    toMerge.push(nextDoc);
    if (doc.data.kind === "exercise") counts.exercises++;
    else if (doc.data.kind === "workoutTemplate") counts.templates++;
    else if (doc.data.kind === "workoutPlan") counts.plans++;
    else if (doc.data.kind === "workout") counts.workouts++;
    else if (doc.data.kind === "weight") counts.weights++;
  }

  if (toMerge.length > 0) await store.merge(toMerge);
  counts.total = toMerge.length;
  return counts;
}
