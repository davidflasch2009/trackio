export type Doc<T> = { id: string; updatedAt: number; deleted?: true; data: T };

export type Adapter<T> = {
  load: () => Promise<Doc<T>[]>;
  save: (doc: Doc<T>) => Promise<void>;
};

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function createStore<T>(adapter: Adapter<T>, now = Date.now) {
  const docs = new Map<string, Doc<T>>();
  const listeners = new Set<() => void>();
  let live: Doc<T>[] = [];

  const apply = (incoming: Doc<T>[]) => {
    for (const doc of incoming) {
      const old = docs.get(doc.id);
      if (!old || doc.updatedAt >= old.updatedAt) docs.set(doc.id, doc);
    }
    live = [...docs.values()].filter((doc) => !doc.deleted);
    for (const listener of listeners) listener();
  };

  const write = (doc: Doc<T>) => {
    apply([doc]);
    return adapter.save(doc);
  };

  return {
    ready: adapter.load().then(apply),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    docs: () => live,
    put: (data: T, id = newId()) => write({ id, updatedAt: now(), data }),
    remove: (doc: Doc<T>) => write({ ...doc, deleted: true, updatedAt: now() }),
  };
}
