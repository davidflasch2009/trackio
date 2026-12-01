import type { Doc, Store } from "./store.ts";

export type SyncRequest<T> = { since: number; docs: Doc<T>[] };
export type Send<T> = (request: SyncRequest<T>) => Promise<Doc<T>[]>;

const debounceMs = 1000;
const everyMs = 30_000;

export function startSync<T>(
  store: Store<T>,
  send: Send<T>,
  report: (error?: unknown) => void = () => {},
) {
  let stopped = false;
  let tail = Promise.resolve();
  let queued: Promise<void> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const run = () =>
    (queued ??= tail = tail
      .then(async () => {
        queued = undefined;
        if (stopped) return;
        await store.merge(await send({ since: store.cursor(), docs: store.pending() }));
        report();
      })
      .catch(report));

  const unsubscribe = store.subscribe(() => {
    if (store.pending().length === 0) return;
    clearTimeout(timer);
    timer = setTimeout(run, debounceMs);
  });
  const interval = setInterval(run, everyMs);
  void store.ready.then(run);

  return {
    run,
    stop: () => {
      stopped = true;
      unsubscribe();
      clearTimeout(timer);
      clearInterval(interval);
      return tail;
    },
  };
}
