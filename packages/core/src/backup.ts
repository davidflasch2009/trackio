import type { Doc, Store } from "./store.ts";

const format = "trackio";

const withoutSeq = <T>({ id, updatedAt, deleted, data }: Doc<T>): Doc<T> => ({
  id,
  updatedAt,
  ...(deleted && { deleted }),
  data,
});

export const toJson = <T>(docs: Doc<T>[]) => JSON.stringify({ format, docs: docs.map(withoutSeq) });

const isDoc = <T>(value: unknown): value is Doc<T> => {
  if (typeof value !== "object" || value === null) return false;
  const doc: Partial<Record<keyof Doc<unknown>, unknown>> = value;
  return (
    typeof doc.id === "string" &&
    Number.isFinite(doc.updatedAt) &&
    (doc.deleted === undefined || doc.deleted === true) &&
    typeof doc.data === "object" &&
    doc.data !== null
  );
};

function fromJson<T>(text: string) {
  const file: unknown = JSON.parse(text);
  const docs =
    typeof file === "object" && file !== null && "format" in file && file.format === format
      ? "docs" in file && file.docs
      : undefined;
  if (!Array.isArray(docs) || !docs.every(isDoc<T>)) throw new Error("not a trackio export");
  return docs.map(withoutSeq<T>);
}

export async function importJson<T>(store: Store<T>, text: string) {
  const known = new Map(store.all().map((doc) => [doc.id, doc.updatedAt]));
  const newer = fromJson<T>(text).filter((doc) => !((known.get(doc.id) ?? -1) >= doc.updatedAt));
  await store.merge(newer);
  return newer.length;
}
