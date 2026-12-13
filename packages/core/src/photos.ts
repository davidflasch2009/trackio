import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { latestWeight } from "./weight.ts";

export const photoAngles = ["front", "side", "back"] as const;
export type PhotoAngle = (typeof photoAngles)[number];

export type ProgressPhoto = {
  kind: "photo";
  day: string;
  angle: PhotoAngle;
  note?: string | undefined;
  kg?: number | undefined;
};

export const photosOf = (docs: Doc<Data>[], angle?: PhotoAngle) =>
  docs
    .filter(
      (doc): doc is Doc<ProgressPhoto> =>
        doc.data.kind === "photo" && (!angle || doc.data.angle === angle),
    )
    .sort((a, b) => b.data.day.localeCompare(a.data.day) || b.updatedAt - a.updatedAt);

export const defaultComparePair = (photos: Doc<ProgressPhoto>[]) => {
  if (photos.length < 2) return null;
  return { before: photos.at(-1)!, after: photos[0]! };
};

export const photoKg = (docs: Doc<Data>[], photo: ProgressPhoto) =>
  photo.kg ?? latestWeight(docs, photo.day)?.kg;

export const photoComparison = (docs: Doc<Data>[], before: ProgressPhoto, after: ProgressPhoto) => {
  const days = Math.round((Date.parse(after.day) - Date.parse(before.day)) / 86_400_000);
  const beforeKg = photoKg(docs, before);
  const afterKg = photoKg(docs, after);
  const kgDelta =
    beforeKg !== undefined && afterKg !== undefined
      ? Math.round((afterKg - beforeKg) * 10) / 10
      : undefined;
  return { days, beforeKg, afterKg, kgDelta };
};
