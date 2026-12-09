import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { notesOf, notesOn, untilOf } from "./notes.ts";
import type { Doc } from "./store.ts";

const note = (id: string, text: string, until?: string, updatedAt = 1): Doc<Data> => ({
  id,
  updatedAt,
  data: { kind: "note", text, ...(until && { until }) },
});

test("a note counts until its last day, a note without one for good", () => {
  const docs = [
    note("b", "Knee hurts", "2026-12-06", 2),
    note("a", "Lactose intolerant"),
    note("c", "Night shift", "2026-12-04"),
  ];
  expect(notesOn(docs, "2026-12-05").map(({ id }) => id)).toEqual(["a", "b"]);
  expect(notesOn(docs, "2026-12-07").map(({ id }) => id)).toEqual(["a"]);
  expect(notesOf(docs).map(({ id }) => id)).toEqual(["a", "c", "b"]);
});

test("a note for today or this week ends today or on Sunday", () => {
  expect(untilOf("always", "2026-12-02")).toBeUndefined();
  expect(untilOf("today", "2026-12-02")).toBe("2026-12-02");
  expect(untilOf("week", "2026-12-02")).toBe("2026-12-06");
  expect(untilOf("week", "2026-12-06")).toBe("2026-12-06");
});
