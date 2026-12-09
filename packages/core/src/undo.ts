import { newId, type Store } from "./store.ts";

export function createUndo<T>(store: Store<T>, ms = 5000) {
  let restore: (() => void) | undefined;
  let label: "undo.removed" | "undo.logged" = "undo.removed";
  let offers = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const offer = (next: typeof restore, text = label) => {
    label = text;
    clearTimeout(timer);
    restore = next;
    if (next) {
      offers++;
      timer = setTimeout(() => offer(undefined), ms);
    }
    for (const listener of listeners) listener();
  };
  return {
    change: (doc: { id: string; data: T }, data?: T) => {
      void (data === undefined ? store.remove(doc) : store.put(data, doc.id));
      offer(() => void store.put(doc.data, doc.id), "undo.removed");
    },
    add: (data: T) => {
      const id = newId();
      void store.put(data, id);
      offer(() => void store.remove({ id }), "undo.logged");
    },
    offer: (next: () => void) => offer(next),
    undo: () => {
      restore?.();
      offer(undefined);
    },
    pending: () => (restore ? offers : 0),
    label: () => label,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
