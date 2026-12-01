export type Doc<T> = { id: string; updatedAt: number; deleted?: true; seq?: number; data: T };

export type Adapter<T> = {
  load: () => Promise<Doc<T>[]>;
  save: (doc: Doc<T>) => Promise<void>;
  clear: () => Promise<void>;
};

export type Store<T> = ReturnType<typeof createStore<T>>;

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function createStore<T>(adapter: Adapter<T>, now = Date.now) {
  const docs = new Map<string, Doc<T>>();
  const listeners = new Set<() => void>();
  let live: Doc<T>[] = [];

  const apply = (incoming: Doc<T>[]) => {
    const won = incoming.filter((doc) => {
      const old = docs.get(doc.id);
      return !old || doc.updatedAt >= old.updatedAt;
    });
    for (const doc of won) docs.set(doc.id, doc);
    live = [...docs.values()].filter((doc) => !doc.deleted);
    for (const listener of listeners) listener();
    return won;
  };

  const merge = (incoming: Doc<T>[]) => Promise.all(apply(incoming).map(adapter.save));

  return {
    ready: adapter.load().then(apply),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    docs: () => live,
    all: () => [...docs.values()],
    put: (data: T, id = newId()) => merge([{ id, updatedAt: now(), data }]),
    remove: ({ id, data }: Doc<T>) => merge([{ id, updatedAt: now(), deleted: true, data }]),
    merge,
    clear: () => {
      docs.clear();
      apply([]);
      return adapter.clear();
    },
    pending: () => [...docs.values()].filter((doc) => doc.seq === undefined),
    cursor: () => Math.max(0, ...[...docs.values()].map((doc) => doc.seq ?? 0)),
  };
}
