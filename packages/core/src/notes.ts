import { weekOf, type Data } from "./diary.ts";
import type { Doc } from "./store.ts";

export type Note = { kind: "note"; text: string; until?: string };

export const spans = ["always", "week", "today"] as const;

export const untilOf = (span: (typeof spans)[number], day: string) =>
  span === "always" ? undefined : span === "today" ? day : weekOf(day).at(-1);

export const notesOn = (docs: Doc<Data>[], day: string) =>
  docs
    .filter((doc): doc is Doc<Note> => doc.data.kind === "note" && (doc.data.until ?? day) >= day)
    .sort((a, b) => a.updatedAt - b.updatedAt);
