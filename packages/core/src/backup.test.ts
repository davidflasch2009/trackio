import { expect, test } from "vite-plus/test";
import { fromJson, toJson } from "./backup.ts";
import { createStore, type Doc } from "./store.ts";

const memory = (initial: Doc<object>[]) =>
  createStore<object>({ load: async () => initial, save: async () => {}, clear: async () => {} });

test("an export imports losslessly on another device, tombstones included, newest wins", async () => {
  const from = memory([
    { id: "a", updatedAt: 3, seq: 4, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true, data: { kind: "weight", kg: 70 } },
    { id: "c", updatedAt: 1, data: { kind: "water", ml: 500 } },
  ]);
  const to = memory([{ id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } }]);
  await Promise.all([from.ready, to.ready]);

  await to.merge(fromJson(toJson(from.all())));

  expect(to.all()).toEqual([
    { id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } },
    { id: "a", updatedAt: 3, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true, data: { kind: "weight", kg: 70 } },
  ]);
  expect(to.pending().map((doc) => doc.id)).toEqual(["a", "b"]);
});

test("fromJson rejects files that are not a trackio export", () => {
  for (const text of [
    "nope",
    "[]",
    '{"docs":[]}',
    '{"format":"trackio","docs":[{"id":1,"updatedAt":1,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1,"deleted":false,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1}]}',
  ])
    expect(() => fromJson(text), text).toThrow();
  expect(fromJson('{"format":"trackio","docs":[]}')).toEqual([]);
});
