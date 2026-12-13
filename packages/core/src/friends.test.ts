import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  friendDay,
  friendLine,
  friendNotices,
  friendTarget,
  inviteLink,
  noteBody,
  sharedWith,
  sharingOf,
  toggleShare,
  type Category,
  type InboxNote,
} from "./friends.ts";
import { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { metric } from "./units.ts";

test("friendTarget reads an invite link, a pasted name or nothing usable", () => {
  const invite = "0123456789abcdef0123456789abcdef";
  expect(friendTarget(inviteLink("https://trackio.anien.me/", invite))).toEqual({ invite });
  expect(friendTarget(` Join me: https://x.example/?a=1&friend=${invite} `)).toEqual({ invite });
  expect(friendTarget(" @Luca.M ")).toEqual({ name: "luca.m" });
  expect(friendTarget("lu")).toBeUndefined();
  expect(friendTarget("luca m")).toBeUndefined();
  expect(friendTarget("https://x.example/?friend=short")).toBeUndefined();
});

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });

test("sharingOf keeps only known categories, and a friend's own list replaces the default", () => {
  const sharing = sharingOf({
    all: ["water", "sleep", "meals", 3],
    friends: { luca: ["meals"], luna: [], mia: "all" },
  });
  expect(sharing).toEqual({
    kind: "sharing",
    all: ["meals", "water"],
    friends: { luca: ["meals"], luna: [], mia: [] },
  });
  expect(sharedWith(sharing, "luca")).toEqual(["meals"]);
  expect(sharedWith(sharing, "luna")).toEqual([]);
  expect(sharedWith(sharing, "noah")).toEqual(["meals", "water"]);
  expect(sharingOf(null)).toEqual({ kind: "sharing", all: [], friends: {} });
  expect(toggleShare(["water"], "meals")).toEqual(["meals", "water"]);
  expect(toggleShare(["meals", "water"], "meals")).toEqual(["water"]);
});

test("friendDay sums what a friend shared on that day", () => {
  const day = "2026-12-13";
  const view = friendDay(
    {
      categories: ["meals", "water", "supplements"],
      docs: [
        doc("a", {
          kind: "food",
          day,
          meal: "lunch",
          grams: 200,
          food: { name: "Pasta", per100g: { kcal: 150, protein: 5, carbs: 30, fat: 1 } },
        }),
        doc("b", { kind: "water", day, ml: 250 }),
        doc("c", { kind: "water", day: "2026-12-12", ml: 500 }),
        doc("d", {
          kind: "supplement",
          name: "Vitamin D",
          dose: 1,
          form: "capsule",
          timing: "any",
          every: 1,
          ingredients: [],
          periods: [],
        }),
        doc("e", { kind: "intake", day, supplement: "d", doses: 1, at: 1 }),
      ],
    },
    day,
  );
  expect(view).toMatchObject({
    shared: ["meals", "water", "supplements"],
    foods: [{ id: "a", meal: "lunch", name: "Pasta", grams: 200, kcal: 300 }],
    kcal: 300,
    water: 250,
    weight: undefined,
    supplements: ["Vitamin D"],
    workouts: [],
    drinks: 0,
  });
});

test("friendLine sums a friend's day into short parts in the viewer's units", () => {
  const t = translator("en");
  const view = {
    shared: ["meals", "water", "workouts", "alcohol"] as Category[],
    foods: [{ id: "a", meal: "lunch", name: "Pasta", grams: 200, kcal: 300 }],
    kcal: 300,
    water: 1500,
    weight: undefined,
    supplements: [],
    workouts: [{ id: "r", name: "Run", minutes: 31 }],
    drinks: 1.28,
  };
  expect(friendLine(t, "en", metric, view)).toEqual([
    "300 kcal",
    "1.5 l",
    "Run, 31 min",
    "1.3 standard drinks",
  ]);
  expect(
    friendLine(t, "en", metric, { ...view, foods: [], water: 0, workouts: [], drinks: 0 }),
  ).toEqual([]);
});

test("noteBody accepts a trimmed text or a known cheer for a valid day", () => {
  expect(noteBody({ day: "2026-12-13", text: "  Nice!  " })).toEqual({
    day: "2026-12-13",
    text: "Nice!",
    cheer: null,
  });
  expect(noteBody({ day: "2026-12-13", cheer: "water", text: "x" })).toEqual({
    day: "2026-12-13",
    text: null,
    cheer: "water",
  });
  expect(noteBody({ day: "2026-12-13", cheer: "spam" })).toBeUndefined();
  expect(noteBody({ day: "2026-12-13", text: "x".repeat(501) })).toBeUndefined();
  expect(noteBody({ day: "today", text: "hi" })).toBeUndefined();
  expect(noteBody(null)).toBeUndefined();
});

const note = (id: string, at: number): InboxNote => ({
  id,
  from: "luna",
  to: "me",
  name: "luna",
  day: "2026-12-13",
  text: id,
  cheer: null,
  at,
});

test("friendNotices tells about each note and request once, and nothing on the first check", () => {
  const luca = { id: "luca", name: "luca" };
  const first = friendNotices(null, [note("old", 5)], [luca]);
  expect(first).toEqual({ notes: [], requests: [], next: { at: 5, requests: ["luca"] } });
  const second = friendNotices(
    first.next,
    [note("new", 9), note("old", 5)],
    [luca, { id: "mia", name: "mia" }],
  );
  expect(second.notes.map((n) => n.id)).toEqual(["new"]);
  expect(second.requests).toEqual([{ id: "mia", name: "mia" }]);
  expect(friendNotices(second.next, [note("new", 9)], [])).toMatchObject({
    notes: [],
    requests: [],
    next: { at: 9, requests: [] },
  });
});
