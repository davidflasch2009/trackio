import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { exportJson, exportMarkdown, exportOf, phaseStart, since } from "./export.ts";
import { profileOf, withAim, type Profile } from "./goals.ts";
import { translator } from "./i18n.ts";
import { importJson } from "./backup.ts";
import { createStore, type Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const docs = [
  doc("w1", { kind: "weight", day: "2026-11-01", kg: 82 }),
  doc("w2", { kind: "weight", day: "2026-12-05", kg: 80 }),
  doc("h1", { kind: "health", day: "2026-12-05", steps: 9000 }),
  doc("n1", { kind: "note", text: "No dairy" }),
  doc("m1", { kind: "message", role: "user", text: "Hi", at: new Date(2026, 9, 1, 12).getTime() }),
  doc("session:b", { kind: "session", title: "Plan my week" }),
  doc("wo1", {
    kind: "workout",
    day: "2026-12-05",
    sport: "strength",
    name: "Push",
    startedAt: 1000,
    durationSec: 2400,
  }),
];

test("an export keeps the chosen kinds inside the range, undated ones always", () => {
  const picked = exportOf(docs, ["weight", "notes", "workouts"], "2026-12-01", "2026-12-06");
  expect(picked.map(({ group, docs: kept }) => [group, kept.map(({ id }) => id)])).toEqual([
    ["weight", ["w2"]],
    ["notes", ["n1"]],
    ["workouts", ["wo1"]],
  ]);
  const everything = exportOf(docs, ["weight", "coach"], undefined, "2026-12-06");
  expect(everything.map(({ docs: kept }) => kept.length)).toEqual([2, 2]);
});

test("ranges count back whole days, months and years, today included", () => {
  expect(since("2026-12-06", 7, "days")).toBe("2026-11-30");
  expect(since("2026-12-06", 1, "months")).toBe("2026-11-07");
  expect(since("2026-03-31", 1, "months")).toBe("2026-03-01");
  expect(since("2028-03-31", 1, "months")).toBe("2028-03-01");
  expect(since("2026-12-06", 2, "years")).toBe("2024-12-07");
});

test("a phase starts when its aim was last chosen; the current one without a record at the first entry", () => {
  const profile: Profile = { ...profileOf([]), aim: "lose" };
  expect(phaseStart([...docs, doc("profile", profile)], "lose")).toBe("2026-10-01");
  expect(phaseStart([...docs, doc("profile", profile)], "gain")).toBeUndefined();
  const bulked = withAim(withAim(profile, "gain", "2026-11-10"), "lose", "2026-12-01");
  expect(bulked.phases).toEqual([
    { aim: "gain", from: "2026-11-10" },
    { aim: "lose", from: "2026-12-01" },
  ]);
  expect(phaseStart([doc("profile", bulked)], "gain")).toBe("2026-11-10");
  expect(phaseStart([doc("profile", bulked)], "lose")).toBe("2026-12-01");
  expect(withAim(bulked, "lose", "2026-12-02")).toBe(bulked);
  expect(withAim(bulked, "keep", "2026-12-01").phases?.at(-1)).toEqual({
    aim: "keep",
    from: "2026-12-01",
  });
});

test("markdown carries the range and every chosen group; json imports like a backup", async () => {
  const exported = exportOf(docs, ["weight", "blood"], "2026-12-01", "2026-12-06");
  const md = exportMarkdown(exported, "2026-12-01", "2026-12-06", translator("de"));
  expect(md).toContain("# Daten exportieren\n\n2026-12-01 – 2026-12-06");
  expect(md).toContain("## Gewicht\n\n- **2026-12-05** · weight · kg: 80");
  expect(md).toContain("## Blutwerte\n\n–");
  const store = createStore<Data>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  expect(await importJson(store, exportJson(exported))).toBe(1);
  expect(store.docs()[0]?.data).toEqual({ kind: "weight", day: "2026-12-05", kg: 80 });
});
