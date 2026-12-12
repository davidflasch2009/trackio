import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { translator } from "./i18n.ts";
import { dueNudges, isNudgeCache, nudgeNotices, nudgePrompt, parseNudges } from "./nudges.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const at = (day: string, clock: string) => new Date(`${day}T${clock}`).getTime();
const t = translator("en");
const food = (day: string, protein: number) =>
  doc(`food:${day}:${protein}`, {
    kind: "food",
    day,
    meal: "lunch",
    grams: 100,
    food: { name: "Skyr", per100g: { kcal: 60, protein, carbs: 4, fat: 0 } },
  });
const water = (day: string, ml: number) => doc(`water:${day}:${ml}`, { kind: "water", day, ml });

test("an empty day is due for every trigger that can see it", () => {
  expect(dueNudges([], "2026-12-12")).toEqual(["nothing", "water", "protein"]);
  expect(dueNudges([food("2026-12-12", 80), water("2026-12-12", 1500)], "2026-12-12")).toEqual([]);
  expect(dueNudges([food("2026-12-12", 20), water("2026-12-12", 300)], "2026-12-12")).toEqual([
    "water",
    "protein",
  ]);
});

test("a planned workout without a log and a streak about to break are due", () => {
  const docs: Doc<Data>[] = [
    food("2026-12-12", 80),
    water("2026-12-12", 2000),
    doc("tpl", { kind: "workoutTemplate", name: "Push", exercises: [] }),
    doc("plan", {
      kind: "workoutPlan",
      name: "Week",
      active: true,
      schedule: [null, null, null, null, null, "tpl", null],
    }),
    doc("habit", { kind: "habit", name: "Read", goal: "build", perWeek: 7, from: "2026-12-01" }),
    doc("habitDay:habit:2026-12-11", {
      kind: "habitDay",
      habit: "habit",
      day: "2026-12-11",
      count: 1,
    }),
  ];
  expect(dueNudges(docs, "2026-12-12")).toEqual(["workout", "streak"]);
  expect(dueNudges(docs, "2026-12-13")).toEqual(["nothing", "water", "protein"]);
});

test("notices are planned ahead, skip the past and quiet hours, keep the cap and turn off", () => {
  const now = at("2026-12-12", "14:00");
  const plan = (nudges = {}) =>
    nudgeNotices([food("2026-12-12", 20)], "2026-12-12", now, nudges, t, {}, 2).map((n) => [
      n.id,
      new Date(n.at).toTimeString().slice(0, 5),
    ]);
  expect(plan()).toEqual([
    ["trackio-nudge-water:2026-12-12", "16:00"],
    ["trackio-nudge-protein:2026-12-12", "19:00"],
    ["trackio-nudge-nothing:2026-12-13", "13:00"],
    ["trackio-nudge-water:2026-12-13", "16:00"],
    ["trackio-nudge-protein:2026-12-13", "19:00"],
  ]);
  expect(plan({ cap: 1, muted: ["water"], quietFrom: "18:00", quietTo: "08:00" })).toEqual([
    ["trackio-nudge-nothing:2026-12-13", "13:00"],
  ]);
  expect(plan({ off: true })).toEqual([]);
});

const nothingTexts = (nudges = {}, ai = {}) =>
  nudgeNotices([], "2026-12-12", at("2026-12-12", "06:00"), nudges, t, ai, 2)
    .filter((n) => n.id.startsWith("trackio-nudge-nothing"))
    .map((n) => n.body);

test("texts follow the tone, vary by day and prefer what the ai wrote for today", () => {
  const [today, tomorrow] = nothingTexts();
  expect(today).not.toEqual(tomorrow);
  expect(nothingTexts({ tone: "harsh" })[0]).not.toEqual(today);
  expect(nothingTexts({}, { nothing: "Hey, log your breakfast!" })).toEqual([
    "Hey, log your breakfast!",
    tomorrow,
  ]);
});

test("the ai reply is parsed into one short text per due trigger", () => {
  const prompt = nudgePrompt(["nothing", "water"], "harsh", "de");
  expect(prompt.at(-1)?.content).toContain("German");
  expect(
    parseNudges(
      'Sure!\n```json\n{"nothing":"Noch nichts?","water":"Trink was.","protein":"x","streak":5}\n```',
      ["nothing", "water"],
    ),
  ).toEqual({ nothing: "Noch nichts?", water: "Trink was." });
  expect(parseNudges(`{"nothing":"${"a".repeat(200)}"}`, ["nothing"])).toEqual({});
  expect(parseNudges("no json", ["nothing"])).toEqual({});
  expect(isNudgeCache({ day: "2026-12-12", tone: "harsh", texts: { water: "Drink." } })).toBe(true);
  expect(isNudgeCache({ day: "2026-12-12", tone: "harsh", texts: { water: 1 } })).toBe(false);
});
