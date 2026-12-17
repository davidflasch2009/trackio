import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { exportFile, exportOf, exportRange, localFiles, phaseStart, since } from "./export.ts";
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
  doc("d1", {
    kind: "drink",
    day: "2026-12-08",
    drinkType: "beer",
    name: "Pils",
    volumeMl: 500,
    abv: 5,
  }),
];

test("an export keeps the chosen kinds inside the range, undated ones always", () => {
  const picked = exportOf(docs, ["weight", "notes", "workouts", "alcohol"], {
    from: "2026-12-01",
    to: "2026-12-06",
  });
  expect(picked.map(({ group, docs: kept }) => [group, kept.map(({ id }) => id)])).toEqual([
    ["weight", ["w2"]],
    ["notes", ["n1"]],
    ["workouts", ["wo1"]],
    ["alcohol", []],
  ]);
  const choice = { count: 30, period: "days", aim: "lose" } as const;
  const all = exportRange(docs, "2026-12-06", { ...choice, range: "all" });
  expect(all).toEqual({});
  const everything = exportOf(docs, ["weight", "coach", "alcohol"], all);
  expect(everything.map(({ docs: kept }) => kept.length)).toEqual([2, 2, 1]);
  expect(exportRange(docs, "2026-12-06", { ...choice, range: "last", count: 0 })).toEqual({
    from: "2026-12-06",
    to: "2026-12-06",
  });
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
    { aim: "lose" },
    { aim: "gain", from: "2026-11-10" },
    { aim: "lose", from: "2026-12-01" },
  ]);
  expect(phaseStart([doc("profile", bulked)], "gain")).toBe("2026-11-10");
  expect(phaseStart([doc("profile", bulked)], "lose")).toBe("2026-12-01");
  expect(phaseStart([...docs, doc("profile", bulked)], "lose")).toBe("2026-12-01");
  expect(
    phaseStart([...docs, doc("profile", withAim(profile, "gain", "2026-11-10"))], "lose"),
  ).toBe("2026-10-01");
  expect(withAim(bulked, "lose", "2026-12-02")).toBe(bulked);
  expect(withAim(bulked, "keep", "2026-12-01").phases?.at(-1)).toEqual({
    aim: "keep",
    from: "2026-12-01",
  });
});

test("markdown carries the range and every chosen group; json imports like a backup", async () => {
  const span = { from: "2026-12-01", to: "2026-12-06" };
  const exported = exportOf(docs, ["weight", "blood"], span);
  const file = (format: "md" | "json" | "csv") =>
    exportFile(exported, format, span, "2026-12-06", translator("de")).text;
  const md = file("md");
  expect(md).toContain("# Daten exportieren\n\n2026-12-01 – 2026-12-06");
  expect(md).toContain("## Gewicht\n\n- **2026-12-05** · weight · kg: 80");
  expect(md).toContain("## Blutwerte\n\n–");
  const note = exportOf([doc("n2", { kind: "note", text: "a *b*\n# c" })], ["notes"], {});
  expect(exportFile(note, "md", {}, "2026-12-06", translator("en")).text).toContain(
    "- note · text: a \\*b\\* \\# c\n",
  );
  const store = createStore<Data>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  expect((await importJson(store, file("json"))).count).toBe(1);
  expect(store.docs()[0]?.data).toEqual({ kind: "weight", day: "2026-12-05", kg: 80 });
});

test("csv has one row per doc and quotes what would split a cell", () => {
  const exported = exportOf(
    [
      doc("w2", { kind: "weight", day: "2026-12-05", kg: 80 }),
      doc("n2", { kind: "note", text: 'say "hi",\nthen go' }),
    ],
    ["weight", "notes"],
    {},
  );
  expect(exportFile(exported, "csv", {}, "2026-12-06", translator("en")).text).toBe(
    'day,kind,kg,text\r\n2026-12-05,weight,80,\r\n,note,,"say ""hi"",\nthen go"\r\n',
  );
});

test("journal is its own export group and journal media files can be toggled separately", () => {
  const mixed: Doc<Data>[] = [
    doc("n1", { kind: "note", text: "Remember" }),
    doc("j1", {
      kind: "journal",
      day: "2026-12-05",
      text: "Good day",
      media: [{ id: "media:1", kind: "image", mime: "image/jpeg", at: 1 }],
    }),
    doc("p1", { kind: "photo", day: "2026-12-05", angle: "front" }),
  ];
  expect(exportOf(mixed, ["journal"], {})[0]?.docs.map((d) => d.id)).toEqual(["j1"]);
  expect(exportOf(mixed, ["notes"], {})[0]?.docs.map((d) => d.id)).toEqual(["n1"]);
  expect(localFiles(mixed).map((f) => f.id)).toEqual(["media:1", "p1"]);
  expect(localFiles(mixed, { journalMedia: false }).map((f) => f.id)).toEqual(["p1"]);
});
