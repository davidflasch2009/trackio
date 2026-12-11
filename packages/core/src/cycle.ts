import { shiftDay, type Data } from "./diary.ts";
import type { Doc } from "./store.ts";

export const flows = ["spotting", "light", "medium", "heavy"] as const;
export type Flow = (typeof flows)[number];
export const cycleSymptoms = [
  "cramps",
  "headache",
  "bloating",
  "tender",
  "mood",
  "acne",
  "fatigue",
  "cravings",
] as const;
export type CycleSymptom = (typeof cycleSymptoms)[number];
export type CyclePhase = "menstrual" | "follicular" | "ovulation" | "luteal";

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00Z`) - Date.parse(`${from}T12:00Z`)) / 86_400_000);

export const periodStarts = (docs: Doc<Data>[]) => {
  const bleeding = new Set(
    docs.flatMap(({ data }) =>
      data.kind === "health" && data.flow && data.flow !== "spotting" ? [data.day] : [],
    ),
  );
  return [...bleeding]
    .filter((day) => !bleeding.has(shiftDay(day, -1)) && !bleeding.has(shiftDay(day, -2)))
    .sort();
};

export const cycleOn = (docs: Doc<Data>[], day: string) => {
  const starts = periodStarts(docs).filter((start) => start <= day);
  const start = starts.at(-1);
  if (!start) return undefined;
  const lengths = starts
    .slice(1)
    .map((next, i) => daysBetween(starts[i]!, next))
    .filter((n) => n >= 21 && n <= 45)
    .slice(-6);
  const length = lengths.length
    ? Math.round(lengths.reduce((sum, n) => sum + n, 0) / lengths.length)
    : 28;
  const cycleDay = daysBetween(start, day) + 1;
  const ovulation = length - 14;
  const phase: CyclePhase =
    cycleDay <= 5
      ? "menstrual"
      : cycleDay < ovulation - 1
        ? "follicular"
        : cycleDay <= ovulation + 1
          ? "ovulation"
          : "luteal";
  const next = shiftDay(start, length);
  return {
    start,
    day: cycleDay,
    length,
    estimated: !lengths.length,
    phase,
    next,
    inDays: daysBetween(day, next),
  };
};
