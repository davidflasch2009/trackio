import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  friendDay,
  friendTarget,
  inviteLink,
  sharedWith,
  sharingOf,
  toggleShare,
} from "./friends.ts";
import type { Doc } from "./store.ts";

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
    foods: [{ id: "a", name: "Pasta", grams: 200, kcal: 300 }],
    kcal: 300,
    water: 250,
    weight: undefined,
    supplements: ["Vitamin D"],
    workouts: [],
    drinks: 0,
  });
});
