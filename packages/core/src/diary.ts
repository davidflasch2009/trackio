import type { Doc } from "./store.ts";

export type Entry = { day: string; kind: "water"; ml: number };

const pad = (n: number) => String(n).padStart(2, "0");

export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const onDay = (docs: Doc<Entry>[], day: string) =>
  docs.filter((doc) => doc.data.day === day);

export const waterMl = (docs: Doc<Entry>[]) =>
  docs.reduce((sum, doc) => sum + (doc.data.kind === "water" ? doc.data.ml : 0), 0);
