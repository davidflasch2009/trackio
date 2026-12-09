import { weekOf, type Data } from "./diary.ts";
import type { Doc } from "./store.ts";

export type Note = { kind: "note"; text: string; until?: string };

export const spans = ["always", "week", "today"] as const;

export const untilOf = (span: (typeof spans)[number], day: string) =>
  span === "always" ? undefined : span === "today" ? day : weekOf(day).at(-1);

export const notesOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Note> => doc.data.kind === "note")
    .sort((a, b) => a.updatedAt - b.updatedAt);

export const notesOn = (docs: Doc<Data>[], day: string) =>
  notesOf(docs).filter(({ data }) => (data.until ?? day) >= day);
