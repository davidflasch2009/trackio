import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  allExercises,
  exerciseById,
  exerciseCount,
  exerciseName,
  exerciseUsageCounts,
  isSeedExercise,
  searchExercises,
  seedExerciseRows,
} from "./exercises.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("seed library preserves all 323 unique Trainio IDs with German and English names", () => {
  expect(seedExerciseRows).toHaveLength(323);
  expect(new Set(seedExerciseRows.map((row) => row[0])).size).toBe(323);
  expect(isSeedExercise("ex_bankdruecken")).toBe(true);
  expect(isSeedExercise("custom_1")).toBe(false);

  const de = exerciseById([], "ex_bankdruecken", "de");
  const en = exerciseById([], "ex_bankdruecken", "en");
  expect(de?.name).toBe("Bankdrücken");
  expect(en?.name).toBe("Bench Press");
  expect(de?.muscles).toEqual(["chest", "triceps", "shoulders"]);
  expect(exerciseById([], "ex_kniebeuge", "de")?.muscles).toEqual(["quads", "glutes"]);
  expect(exerciseById([], "ex_bulgarian", "en")?.unilateral).toBe(true);
});

test("custom exercises merge with seeds and seed overrides attach persistent notes", () => {
  const docs = [
    doc("ex_bankdruecken", {
      kind: "exercise",
      name: "",
      category: "push",
      muscles: ["chest", "triceps"],
      equipment: "barbell",
      unit: "kg",
      note: "Grip ring finger on ring",
    }),
    doc("custom_zercher", {
      kind: "exercise",
      name: "Zercher Squat",
      category: "legs",
      muscles: ["quads", "glutes"],
      equipment: "barbell",
      unit: "kg",
      note: "Use bar pad",
    }),
  ];

  const list = allExercises(docs, "en");
  expect(list).toHaveLength(324);
  expect(allExercises(docs, "en")).toBe(list);
  expect(exerciseCount([])).toBe(323);
  expect(exerciseCount([docs[0]!])).toBe(323);
  expect(exerciseCount(docs)).toBe(324);

  const bench = exerciseById(docs, "ex_bankdruecken", "en");
  expect(bench?.custom).toBe(false);
  expect(bench?.name).toBe("Bench Press");
  expect(bench?.note).toBe("Grip ring finger on ring");

  const zercher = exerciseById(docs, "custom_zercher", "de");
  expect(zercher?.custom).toBe(true);
  expect(zercher?.name).toBe("Zercher Squat");
  expect(exerciseName(docs, "missing_id", "en", "Fallback")).toBe("Fallback");
});

test("search folds umlauts, matches both languages and aliases, and applies filters", () => {
  const deList = allExercises([], "de");
  const hits = searchExercises(deList, "bankdrucken");
  expect(hits[0]?.id).toBe("ex_bankdruecken");

  const byEnglish = searchExercises(deList, "bench press");
  expect(byEnglish.some((e) => e.id === "ex_bankdruecken")).toBe(true);

  const byAlias = searchExercises(deList, "rdl");
  expect(byAlias.length).toBeGreaterThan(0);

  const filtered = searchExercises(deList, "", {
    category: "pull",
    equipment: "cable",
    muscle: "back",
  });
  expect(filtered.length).toBeGreaterThan(0);
  expect(
    filtered.every(
      (e) => e.category === "pull" && e.equipment === "cable" && e.muscles.includes("back"),
    ),
  ).toBe(true);
});

test("searchExercises puts most-used exercises first when query is empty", () => {
  const docs = [
    doc("w1", {
      kind: "workout",
      day: "2026-12-01",
      sport: "strength",
      name: "A",
      startedAt: 1,
      durationSec: 600,
      entries: [
        { exerciseId: "ex_kniebeuge", exerciseName: "Squat", sets: [] },
        { exerciseId: "ex_kniebeuge", exerciseName: "Squat", sets: [] },
      ],
    }),
    doc("w2", {
      kind: "workout",
      day: "2026-12-02",
      sport: "strength",
      name: "B",
      startedAt: 2,
      durationSec: 600,
      entries: [
        { exerciseId: "ex_kniebeuge", exerciseName: "Squat", sets: [] },
        { exerciseId: "ex_bankdruecken", exerciseName: "Bench", sets: [] },
      ],
    }),
  ];
  const usage = exerciseUsageCounts(docs);
  expect(usage.get("ex_kniebeuge")).toBe(2);
  expect(usage.get("ex_bankdruecken")).toBe(1);

  const ordered = searchExercises(allExercises(docs, "en"), "", undefined, undefined, usage);
  expect(ordered[0]?.id).toBe("ex_kniebeuge");
  expect(ordered[1]?.id).toBe("ex_bankdruecken");
});
