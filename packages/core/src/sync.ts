import type { Store, Stored } from "./store.ts";

export type SyncRequest<T> = { since: number; docs: Stored<T>[] };
export type Send<T> = (request: SyncRequest<T>) => Promise<Stored<T>[]>;

export const batch = 50;
export const page = 500;

const debounceMs = 1000;
const everyMs = 30_000;

export function startSync<T>(
  store: Store<T>,
  send: Send<T>,
  report: (error?: unknown) => void = () => {},
  syncable: (doc: Stored<T>) => boolean = () => true,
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
        /* eslint-disable no-await-in-loop */
        for (;;) {
          const docs = store.pending().filter(syncable).slice(0, batch);
          const got = await send({ since: store.cursor(), docs });
          await store.merge(got);
          if (stopped || (got.length < page && docs.length < batch)) break;
        }
        /* eslint-enable no-await-in-loop */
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
