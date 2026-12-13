import { isStored, type Store, type Stored } from "./store.ts";

const format = "trackio";

export type Files = Record<string, string>;

export const withoutSeq = <T>(doc: Stored<T>): Stored<T> =>
  doc.deleted
    ? { id: doc.id, updatedAt: doc.updatedAt, deleted: true }
    : { id: doc.id, updatedAt: doc.updatedAt, data: doc.data };

export const toJson = <T>(docs: Stored<T>[], files: Files = {}) =>
  JSON.stringify({
    format,
    docs: docs.map(withoutSeq),
    ...(Object.keys(files).length > 0 && { files }),
  });

function fromJson<T>(text: string) {
  const file: unknown = JSON.parse(text);
  const ours =
    typeof file === "object" && file !== null && "format" in file && file.format === format;
  const docs = ours && "docs" in file && file.docs;
  if (!Array.isArray(docs) || !docs.every(isStored<T>)) throw new Error("not a trackio export");
  const listed =
    ours && "files" in file && typeof file.files === "object" && file.files ? file.files : {};
  const files: Files = Object.fromEntries(
    Object.entries(listed).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" &&
        /^data:[\w.+-]+\/[\w.+-]+(;[\w.+-]+=[\w.+-]+)*;base64,/.test(entry[1]),
    ),
  );
  return { docs: docs.map(withoutSeq<T>), files };
}

export async function importJson<T>(store: Store<T>, text: string) {
  const known = new Map(store.all().map((doc) => [doc.id, doc.updatedAt]));
  const { docs, files } = fromJson<T>(text);
  const newer = docs.filter((doc) => !((known.get(doc.id) ?? -1) >= doc.updatedAt));
  await store.merge(newer);
  return { count: newer.length, files };
}

export const mimeOf = (dataUrl: string) => /^data:([^;]+);/.exec(dataUrl)?.[1] ?? "";
