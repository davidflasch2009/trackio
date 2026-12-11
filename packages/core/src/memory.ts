import type { Data } from "./diary.ts";
import type { Doc, Store } from "./store.ts";

export type Memory = { kind: "memory"; text: string; at: number };

export const memoriesOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Memory> => doc.data.kind === "memory")
    .sort((a, b) => a.data.at - b.data.at);

export const clearMemory = (store: Store<Data>) =>
  Promise.all(memoriesOf(store.docs()).map(store.remove));
