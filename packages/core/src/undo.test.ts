import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { createStore } from "./store.ts";
import { createUndo } from "./undo.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("undo restores a removed or changed doc until the next change or 5 s pass, each offer with its own number", async () => {
  let clock = 1;
  const store = createStore<string>(
    { load: async () => [], save: async () => {}, clear: async () => {} },
    () => clock++,
  );
  await store.ready;
  const undo = createUndo(store);
  await store.put("water", "a");
  await store.put("tea", "b");

  undo.change(store.docs()[0]!);
  const first = undo.pending();
  expect(first).toBeGreaterThan(0);
  expect(store.docs().map((d) => d.id)).toEqual(["b"]);
  undo.undo();
  expect(store.docs().find((d) => d.id === "a")?.data).toBe("water");
  expect(undo.pending()).toBe(0);

  undo.change(
    store.docs().find((d) => d.id === "b")!,
    "coffee",
  );
  undo.change(store.docs().find((d) => d.id === "a")!);
  expect(undo.pending()).not.toBe(first);
  undo.undo();
  expect(
    store
      .docs()
      .map((d) => d.data)
      .sort(),
  ).toEqual(["coffee", "water"]);

  undo.change(store.docs().find((d) => d.id === "a")!);
  vi.advanceTimersByTime(5000);
  expect(undo.pending()).toBe(0);
  undo.undo();
  expect(store.docs().map((d) => d.data)).toEqual(["coffee"]);

  undo.add("juice");
  expect(undo.label()).toBe("undo.logged");
  expect(store.docs().map((d) => d.data)).toEqual(["coffee", "juice"]);
  undo.undo();
  expect(store.docs().map((d) => d.data)).toEqual(["coffee"]);
  undo.change(store.docs()[0]!);
  expect(undo.label()).toBe("undo.removed");
});
