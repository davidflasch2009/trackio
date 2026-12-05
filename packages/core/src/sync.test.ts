import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { createStore, type Stored } from "./store.ts";
import { startSync, type SyncRequest } from "./sync.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const setup = async () => {
  const store = createStore<string>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  const requests: SyncRequest<string>[] = [];
  let seq = 0;
  const sync = startSync(store, async (request) => {
    requests.push(request);
    return request.docs.map((doc): Stored<string> => ({ ...doc, seq: ++seq }));
  });
  await vi.advanceTimersByTimeAsync(0);
  return { store, requests, sync };
};

test("syncs on start, 1 s after the last local change, and every 30 s", async () => {
  const { store, requests, sync } = await setup();
  expect(requests).toHaveLength(1);

  await store.put("a");
  await vi.advanceTimersByTimeAsync(500);
  await store.put("b");
  await vi.advanceTimersByTimeAsync(999);
  expect(requests).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(requests[1]?.docs.map((doc) => doc.data)).toEqual(["a", "b"]);
  expect(store.pending()).toEqual([]);

  await vi.advanceTimersByTimeAsync(30_000);
  expect(requests.at(-1)).toEqual({ since: 2, docs: [] });

  await sync.stop();
  const count = requests.length;
  await store.put("c");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(requests).toHaveLength(count);
});

test("run calls made together collapse into one request", async () => {
  const { requests, sync } = await setup();
  void sync.run();
  void sync.run();
  await sync.run();
  expect(requests).toHaveLength(2);
});
