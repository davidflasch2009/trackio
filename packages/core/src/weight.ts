import { shiftDay, type Data, type Entry } from "./diary.ts";
import type { Doc } from "./store.ts";
import { inUnit, type Units } from "./units.ts";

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
    .sort((a, b) => a.day.localeCompare(b.day));

export const latestWeight = (docs: Doc<Data>[], day: string) =>
  weighIns(docs)
    .reverse()
    .find((w) => w.day <= day);

export const chart = (ins: WeighIn[], end: string, days: number, units: Units) => {
  const from = shiftDay(end, -days);
  const shown = ins.filter((w) => w.day > from && w.day <= end);
  if (!shown.length) return undefined;
  const values = shown.map((w) => inUnit(units, "weight", w.kg));
  const lo = Math.floor(Math.min(...values)) - 1;
  const hi = Math.ceil(Math.max(...values)) + 1;
  const points = shown.map((w, i) => ({
    day: w.day,
    kg: w.kg,
    weighIn: w,
    x: 1 - (Date.parse(end) - Date.parse(w.day)) / 864e5 / days,
    y: (values[i]! - lo) / (hi - lo),
  }));
  return { lo, hi, points };
};

const average = (ins: WeighIn[], end: string) => {
  const from = shiftDay(end, -7);
  const kgs = ins.filter((w) => w.day > from && w.day <= end).map((w) => w.kg);
  return kgs.length ? kgs.reduce((sum, kg) => sum + kg, 0) / kgs.length : undefined;
};

export const weekTrend = (docs: Doc<Data>[], day: string) => {
  const ins = weighIns(docs);
  const kg = average(ins, day);
  const before = average(ins, shiftDay(day, -7));
  return { kg, delta: kg !== undefined && before !== undefined ? kg - before : undefined };
};

export const flagsOf = (w: WeighIn) =>
  [w.fasted && "weight.fasted", w.bowel && `weight.${w.bowel}`].filter(
    (key): key is "weight.fasted" | "weight.before" | "weight.after" => !!key,
  );

export const sameWeighIn = (a: WeighIn | undefined, b: WeighIn) =>
  !!a &&
  a.kg === b.kg &&
  a.time === b.time &&
  !!a.fasted === !!b.fasted &&
  a.bowel === b.bowel &&
  a.stomach === b.stomach;
