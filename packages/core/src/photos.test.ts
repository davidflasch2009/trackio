import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { defaultComparePair, photoComparison, photosOf } from "./photos.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({ id, updatedAt, data });

test("photosOf filters by angle and sorts newest first", () => {
  const docs: Doc<Data>[] = [
    doc("photo:1", { kind: "photo", day: "2026-10-01", angle: "front", kg: 84 }),
    doc("photo:2", { kind: "photo", day: "2026-12-01", angle: "front", kg: 79.5 }),
    doc("photo:3", { kind: "photo", day: "2026-11-01", angle: "side" }),
  ];
  expect(photosOf(docs).map((p) => p.id)).toEqual(["photo:2", "photo:3", "photo:1"]);
  expect(photosOf(docs, "front").map((p) => p.id)).toEqual(["photo:2", "photo:1"]);
  expect(photosOf(docs, "back")).toEqual([]);
});

test("defaultComparePair picks oldest as before and newest as after", () => {
  const docs: Doc<Data>[] = [
    doc("photo:1", { kind: "photo", day: "2026-10-01", angle: "front" }),
    doc("photo:2", { kind: "photo", day: "2026-11-01", angle: "front" }),
    doc("photo:3", { kind: "photo", day: "2026-12-01", angle: "front" }),
  ];
  const pair = defaultComparePair(photosOf(docs, "front"));
  expect(pair?.before.id).toBe("photo:1");
  expect(pair?.after.id).toBe("photo:3");
  expect(defaultComparePair(photosOf(docs, "side"))).toBeNull();
});

test("photoComparison computes elapsed days and weight delta using weigh-in fallback", () => {
  const docs: Doc<Data>[] = [
    doc("w1", { kind: "weight", day: "2026-10-01", kg: 84 }),
    doc("w2", { kind: "weight", day: "2026-12-01", kg: 79.6 }),
  ];
  const cmp = photoComparison(
    docs,
    { kind: "photo", day: "2026-10-01", angle: "front" },
    { kind: "photo", day: "2026-12-01", angle: "front" },
  );
  expect(cmp).toEqual({ days: 61, beforeKg: 84, afterKg: 79.6, kgDelta: -4.4 });
});
