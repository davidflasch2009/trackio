import { expect, test } from "vite-plus/test";
import { importJson, toJson } from "./backup.ts";
import { createStore } from "./store.ts";

const memory = (initial: unknown[]) =>
  createStore<object>({ load: async () => initial, save: async () => {}, clear: async () => {} });

test("an export imports on another device, tombstones without content, newest wins", async () => {
  const from = memory([
    { id: "a", updatedAt: 3, seq: 4, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true, data: { kind: "weight", kg: 70 } },
    { id: "c", updatedAt: 1, data: { kind: "water", ml: 500 } },
  ]);
  const to = memory([{ id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } }]);
  await Promise.all([from.ready, to.ready]);

  expect(await importJson(to, toJson(from.all()))).toBe(2);
  expect(await importJson(to, toJson(from.all()))).toBe(0);

  expect(to.all()).toEqual([
    { id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } },
    { id: "a", updatedAt: 3, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true },
  ]);
  expect(to.pending().map((doc) => doc.id)).toEqual(["a", "b"]);
});

test("importJson rejects files that are not a trackio export", async () => {
  const store = memory([]);
  await store.ready;
  const bad = [
    "nope",
    "[]",
    '{"docs":[]}',
    '{"format":"trackio","docs":[{"id":1,"updatedAt":1,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1,"deleted":false,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1.5,"data":{}}]}',
  ];
  await Promise.all(bad.map((text) => expect(importJson(store, text), text).rejects.toThrow()));
  expect(await importJson(store, '{"format":"trackio","docs":[]}')).toBe(0);
});
