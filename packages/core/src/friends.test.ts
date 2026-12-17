import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  friendCategoryStatus,
  friendDay,
  friendLine,
  friendNotices,
  friendsContext,
  friendTarget,
  inviteLink,
  noteBody,
  openFriendDay,
  sealFriendDocs,
  sharedWith,
  sharingOf,
  toggleShare,
  type Category,
  type InboxNote,
} from "./friends.ts";
import { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { metric } from "./units.ts";
import { friendPublicKey, vaultKey } from "./vault.ts";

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
    health: undefined,
    habits: [],
    bowels: [],
    urines: [],
    bloods: [],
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

test("encrypted categories seal per friend, strip intimate fields, and open into friendDay and coach context", () => {
  const day = "2026-12-13";
  const aliceKey = vaultKey("alice pass", "alice@example.com");
  const bobKey = vaultKey("bob pass", "bob@example.com");
  const eveKey = vaultKey("eve pass", "eve@example.com");
  const alicePub = friendPublicKey(aliceKey);
  const bobPub = friendPublicKey(bobKey);

  const docs: Doc<Data>[] = [
    doc("health:2026-12-13", {
      kind: "health",
      day,
      sleepHours: 7.5,
      rested: 8,
      steps: 8400,
      status: "fit",
      sex: ["22:00"],
      sexNote: "private",
    }),
    doc("h1", { kind: "habit", name: "Meditate", goal: "build", perWeek: 7, from: "2026-12-01" }),
    doc("hd1", { kind: "habitDay", habit: "h1", day, count: 1 }),
    doc("b1", { kind: "bowel", day, time: "08:30", consistency: "normal", bristol: 4 }),
    doc("u1", { kind: "urine", day, time: "09:00", amount: "normal", color: "clear" }),
    doc("bl1", {
      kind: "blood",
      day,
      lab: "Lab A",
      results: [{ marker: "ferritin", value: 65, unit: "ng/mL" }],
    }),
  ];

  const categories: Category[] = ["health", "habits", "digestion", "urine", "blood"];
  const sealed = sealFriendDocs(docs, categories, aliceKey, bobPub, day);
  expect(sealed).toHaveLength(6);
  expect(JSON.stringify(sealed)).not.toContain("Meditate");
  expect(JSON.stringify(sealed)).not.toContain("private");

  const openedForBob = openFriendDay({ categories, docs: [], sealed, publicKey: alicePub }, bobKey);
  const healthDoc = openedForBob.docs.find((d) => d.data.kind === "health");
  expect(healthDoc?.data).not.toHaveProperty("sex");
  expect(healthDoc?.data).not.toHaveProperty("sexNote");

  const view = friendDay(openedForBob, day);
  expect(view.health).toMatchObject({ sleepHours: 7.5, rested: 8, steps: 8400, status: "fit" });
  expect(view.habits).toEqual([{ id: "hd1", name: "Meditate", goal: "build", count: 1 }]);
  expect(view.bowels).toEqual([{ id: "b1", time: "08:30", consistency: "normal", bristol: 4 }]);
  expect(view.urines).toEqual([{ id: "u1", time: "09:00", amount: "normal", color: "clear" }]);
  expect(view.bloods).toEqual([
    { id: "bl1", lab: "Lab A", results: [{ marker: "ferritin", value: 65, unit: "ng/mL" }] },
  ]);

  const t = translator("en");
  expect(friendLine(t, "en", metric, view)).toEqual([
    "7 h 30",
    "8,400 steps",
    "Meditate",
    "1× digestion",
    "1× urine",
    "1 blood markers",
  ]);

  const ctx = friendsContext([{ id: "alice", name: "alice", ...openedForBob }], day, 1);
  expect(ctx[0]?.shares).toEqual(categories);
  expect(ctx[0]?.does_not_share).not.toContain("health");
  expect(ctx[0]?.days[day]).toMatchObject({
    health: { sleep_hours: 7.5, rested: 8, steps: 8400, status: "fit" },
    habits: [{ name: "Meditate", goal: "build", count: 1 }],
    digestion: [{ time: "08:30", consistency: "normal", bristol: 4 }],
    urine: [{ time: "09:00", amount: "normal", color: "clear" }],
    blood: [{ lab: "Lab A", results: [{ marker: "ferritin", value: 65, unit: "ng/mL" }] }],
  });

  const openedForEve = openFriendDay({ categories, docs: [], sealed, publicKey: alicePub }, eveKey);
  expect(openedForEve.docs).toEqual([]);
});

test("friendCategoryStatus returns hints only for friends sharing that category", () => {
  const day = "2026-12-10";
  const t = translator("en");
  const feed = [
    {
      name: "alice",
      categories: ["alcohol" as const],
      docs: [
        {
          id: "d1",
          updatedAt: 1,
          data: {
            kind: "drink" as const,
            day,
            drinkType: "beer" as const,
            name: "Beer",
            volumeMl: 500,
            abv: 5,
          },
        },
      ],
    },
    {
      name: "bob",
      categories: ["alcohol" as const, "water" as const],
      docs: [{ id: "w1", updatedAt: 1, data: { kind: "water" as const, day, ml: 1500 } }],
    },
    { name: "carol", categories: ["meals" as const], docs: [] },
  ];
  expect(friendCategoryStatus(feed, "alcohol", day, t, "en", metric)).toEqual([
    "alice: 1.6 drinks",
    "bob: alcohol-free",
  ]);
  expect(friendCategoryStatus(feed, "water", day, t, "en", metric)).toEqual(["bob: 1.5 l"]);
});
