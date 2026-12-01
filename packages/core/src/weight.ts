import { shiftDay, type Data, type Entry } from "./diary.ts";
import type { Doc } from "./store.ts";

export type WeighIn = Extract<Entry, { kind: "weight" }>;

export const ranges = [
  ["month", 30],
  ["halfYear", 182],
  ["year", 365],
] as const;

export const weightId = (day: string) => `weight:${day}`;

export const weighIns = (docs: Doc<Data>[]) =>
  docs
    .flatMap(({ data }) => (data.kind === "weight" ? [data] : []))
    .toSorted((a, b) => a.day.localeCompare(b.day));

export const latestWeight = (docs: Doc<Data>[], day: string) =>
  weighIns(docs).findLast((w) => w.day <= day);

export const chart = (ins: WeighIn[], end: string, days: number) => {
  const from = shiftDay(end, -days);
  const shown = ins.filter((w) => w.day > from && w.day <= end);
  if (!shown.length) return undefined;
  const kgs = shown.map((w) => w.kg);
  const lo = Math.floor(Math.min(...kgs)) - 1;
  const hi = Math.ceil(Math.max(...kgs)) + 1;
  const points = shown.map((w) => ({
    day: w.day,
    kg: w.kg,
    x: 1 - (Date.parse(end) - Date.parse(w.day)) / 864e5 / days,
    y: (w.kg - lo) / (hi - lo),
  }));
  return { lo, hi, points };
};
