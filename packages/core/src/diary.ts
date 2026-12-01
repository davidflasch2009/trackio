import type { Settings } from "./settings.ts";
import type { Doc } from "./store.ts";

export type Entry = { day: string; kind: "water"; ml: number };
export type Data = Entry | Settings;

const pad = (n: number) => String(n).padStart(2, "0");

export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const shiftDay = (day: string, days: number) => {
  const date = new Date(`${day}T00:00`);
  date.setDate(date.getDate() + days);
  return dayOf(date);
};

export const shiftMonth = (day: string, months: number) => {
  const date = new Date(`${day.slice(0, 8)}01T00:00`);
  date.setMonth(date.getMonth() + months);
  return dayOf(date);
};

const daysFromMonday = (day: string, length: number) => {
  const start = shiftDay(day, -((new Date(`${day}T00:00`).getDay() + 6) % 7));
  return Array.from({ length }, (_, i) => shiftDay(start, i));
};

export const weekOf = (day: string) => daysFromMonday(day, 7);

export const monthGrid = (day: string) => daysFromMonday(`${day.slice(0, 8)}01`, 42);

export const onDay = (docs: Doc<Data>[], day: string) =>
  docs.filter((doc): doc is Doc<Entry> => doc.data.kind === "water" && doc.data.day === day);

export const waterMl = (docs: Doc<Entry>[]) =>
  docs.reduce((sum, doc) => sum + (doc.data.kind === "water" ? doc.data.ml : 0), 0);
