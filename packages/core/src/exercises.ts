import type { Data } from "./diary.ts";
import {
  equipmentTypes,
  exerciseCategories,
  exerciseUnits,
  muscleGroups,
  seedExerciseRows,
  type Equipment,
  type ExerciseCategory,
  type ExerciseUnit,
  type MuscleGroup,
  type SeedExerciseRow,
} from "./exerciseSeeds.ts";
import type { Language } from "./i18n.ts";
import type { Doc } from "./store.ts";

export {
  equipmentTypes,
  exerciseCategories,
  exerciseUnits,
  muscleGroups,
  seedExerciseRows,
  type Equipment,
  type ExerciseCategory,
  type ExerciseUnit,
  type MuscleGroup,
  type SeedExerciseRow,
};

export type Exercise = {
  kind: "exercise";
  name: string;
  category: ExerciseCategory;
  muscles: MuscleGroup[];
  equipment: Equipment;
  unit: ExerciseUnit;
  unilateral?: boolean;
  note?: string;
  aliases?: string[];
};

export type ResolvedExercise = {
  id: string;
  name: string;
  de: string;
  en: string;
  category: ExerciseCategory;
  muscles: readonly MuscleGroup[];
  equipment: Equipment;
  unit: ExerciseUnit;
  unilateral: boolean;
  custom: boolean;
  note?: string;
  aliases: readonly string[];
};

const seedMap = new Map<string, SeedExerciseRow>(seedExerciseRows.map((row) => [row[0], row]));

export const isSeedExercise = (id: string) => seedMap.has(id);

const umlauts: Record<string, string> = { ä: "a", ö: "o", ü: "u", ß: "ss" };
const fold = (text: string) => text.toLowerCase().replace(/[äöüß]/g, (c) => umlauts[c] ?? c);

const fromSeed = (row: SeedExerciseRow, language: Language): ResolvedExercise => ({
  id: row[0],
  name: language === "de" ? row[1] : row[2],
  de: row[1],
  en: row[2],
  category: row[3],
  muscles: row[4],
  equipment: row[5],
  unit: row[6],
  unilateral: row[7] === 1,
  custom: false,
  aliases: row[8],
});

const mergeSeed = (
  row: SeedExerciseRow,
  override: Exercise,
  language: Language,
): ResolvedExercise => {
  const base = fromSeed(row, language);
  const name = override.name.trim() || base.name;
  return {
    ...base,
    name,
    category: override.category,
    muscles: override.muscles.length ? override.muscles : base.muscles,
    equipment: override.equipment,
    unit: override.unit,
    unilateral: override.unilateral ?? base.unilateral,
    ...(override.note?.trim() ? { note: override.note.trim() } : {}),
    aliases: override.aliases?.length ? [...base.aliases, ...override.aliases] : base.aliases,
  };
};

const fromCustom = (id: string, doc: Exercise): ResolvedExercise => ({
  id,
  name: doc.name,
  de: doc.name,
  en: doc.name,
  category: doc.category,
  muscles: doc.muscles,
  equipment: doc.equipment,
  unit: doc.unit,
  unilateral: doc.unilateral ?? false,
  custom: true,
  ...(doc.note?.trim() ? { note: doc.note.trim() } : {}),
  aliases: doc.aliases ?? [],
});

export const exerciseDocsOf = (docs: Doc<Data>[]) =>
  docs.filter((doc): doc is Doc<Exercise> => doc.data.kind === "exercise");

export const allExercises = (docs: Doc<Data>[], language: Language): ResolvedExercise[] => {
  const overrides = new Map(exerciseDocsOf(docs).map((doc) => [doc.id, doc.data]));
  const list: ResolvedExercise[] = seedExerciseRows.map((row) => {
    const custom = overrides.get(row[0]);
    return custom ? mergeSeed(row, custom, language) : fromSeed(row, language);
  });
  for (const [id, data] of overrides) {
    if (!seedMap.has(id)) list.push(fromCustom(id, data));
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, language));
};

export const exerciseById = (
  docs: Doc<Data>[],
  id: string,
  language: Language,
): ResolvedExercise | undefined => {
  const doc = exerciseDocsOf(docs).find((item) => item.id === id);
  const seed = seedMap.get(id);
  if (seed) return doc ? mergeSeed(seed, doc.data, language) : fromSeed(seed, language);
  return doc ? fromCustom(doc.id, doc.data) : undefined;
};

export const exerciseName = (docs: Doc<Data>[], id: string, language: Language, fallback = id) =>
  exerciseById(docs, id, language)?.name ?? fallback;

export type ExerciseFilter = {
  category?: ExerciseCategory;
  muscle?: MuscleGroup;
  equipment?: Equipment;
  customOnly?: boolean;
};

export const searchExercises = (
  list: readonly ResolvedExercise[],
  query: string,
  filter?: ExerciseFilter,
  limit?: number,
): ResolvedExercise[] => {
  const filtered = list.filter((ex) => {
    if (filter?.category && ex.category !== filter.category) return false;
    if (filter?.muscle && !ex.muscles.includes(filter.muscle)) return false;
    if (filter?.equipment && ex.equipment !== filter.equipment) return false;
    if (filter?.customOnly && !ex.custom) return false;
    return true;
  });
  const words = fold(query).split(/\s+/).filter(Boolean);
  const [first] = words;
  if (!first) return limit === undefined ? filtered : filtered.slice(0, limit);
  const ranked = filtered
    .flatMap((exercise) => {
      const names = [exercise.name, exercise.de, exercise.en, ...exercise.aliases];
      const ranks = names.flatMap((candidate, idx) => {
        const text = fold(candidate);
        if (!words.every((word) => text.includes(word))) return [];
        const start = !text.startsWith(first)
          ? 2000
          : /[\p{L}-]/u.test(text.charAt(first.length))
            ? 1000
            : 0;
        return [start + (idx === 0 ? 0 : 100) + text.length];
      });
      return ranks.length ? [{ exercise, rank: Math.min(...ranks) }] : [];
    })
    .sort((a, b) => a.rank - b.rank || a.exercise.name.localeCompare(b.exercise.name))
    .map(({ exercise }) => exercise);
  return limit === undefined ? ranked : ranked.slice(0, limit);
};
