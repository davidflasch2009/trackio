import { isStored, type Store, type Stored } from "./store.ts";

const format = "trackio";

export const withoutSeq = <T>(doc: Stored<T>): Stored<T> =>
  doc.deleted
    ? { id: doc.id, updatedAt: doc.updatedAt, deleted: true }
    : { id: doc.id, updatedAt: doc.updatedAt, data: doc.data };

export const toJson = <T>(docs: Stored<T>[]) =>
  JSON.stringify({ format, docs: docs.map(withoutSeq) });

function fromJson<T>(text: string) {
  const file: unknown = JSON.parse(text);
  const docs =
    typeof file === "object" && file !== null && "format" in file && file.format === format
      ? "docs" in file && file.docs
      : undefined;
  if (!Array.isArray(docs) || !docs.every(isStored<T>)) throw new Error("not a trackio export");
  return docs.map(withoutSeq<T>);
}

export async function importJson<T>(store: Store<T>, text: string) {
  const known = new Map(store.all().map((doc) => [doc.id, doc.updatedAt]));
  const newer = fromJson<T>(text).filter((doc) => !((known.get(doc.id) ?? -1) >= doc.updatedAt));
  await store.merge(newer);
  return newer.length;
}
