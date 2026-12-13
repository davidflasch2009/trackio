import { alcoholGrams, drinksOn, standardDrinks } from "./alcohol.ts";
import { nutrientsOf, onDay, total, waterMl, type Data, type Entry } from "./diary.ts";
import type { Key } from "./i18n.ts";
import type { Doc } from "./store.ts";

export type Friend = { id: string; name: string };
export type Friends = {
  name: string | null;
  invite: string;
  friends: Friend[];
  incoming: Friend[];
  outgoing: Friend[];
};
export type FriendTarget = { name: string } | { invite: string };

export const maxFriends = 200;
export const maxRequests = 50;

export const friendName = (text: string) => text.trim().replace(/^@/, "").toLowerCase();

export const isFriendName = (name: string) => /^[a-z0-9._-]{3,30}$/.test(name);

export const inviteLink = (server: string, invite: string) =>
  `${server.replace(/\/+$/, "")}/?friend=${invite}`;

export const friendTarget = (text: string): FriendTarget | undefined => {
  const invite = /[?&]friend=([a-f0-9]{32})\b/.exec(text)?.[1];
  if (invite) return { invite };
  const name = friendName(text);
  return isFriendName(name) ? { name } : undefined;
};

export const friendErrors = {
  400: "friends.invalid",
  403: "friends.needName",
  404: "friends.unknown",
  422: "friends.taken",
  429: "friends.limit",
} satisfies Record<number, Key>;

export const shareable = [
  "meals",
  "water",
  "weight",
  "supplements",
  "workouts",
  "alcohol",
] as const;
export type Category = (typeof shareable)[number];

export const kindsOf = {
  meals: "food",
  water: "water",
  weight: "weight",
  supplements: "intake",
  workouts: "workout",
  alcohol: "drink",
} as const satisfies Record<Category, Data["kind"]>;

export type Sharing = { kind: "sharing"; all: Category[]; friends: Record<string, Category[]> };
export const sharingId = "sharing";

const categories = (value: unknown) =>
  Array.isArray(value) ? shareable.filter((c) => value.includes(c)) : [];

export const sharingOf = (data: unknown): Sharing => {
  const friends: unknown =
    typeof data === "object" && data !== null && "friends" in data ? data.friends : undefined;
  return {
    kind: "sharing",
    all: categories(typeof data === "object" && data !== null && "all" in data && data.all),
    friends: Object.fromEntries(
      Object.entries(typeof friends === "object" && friends !== null ? friends : {}).map(
        ([id, list]) => [id, categories(list)],
      ),
    ),
  };
};

export const sharedWith = (sharing: Sharing, friend: string) =>
  sharing.friends[friend] ?? sharing.all;

export const toggleShare = (list: Category[], category: Category) =>
  shareable.filter((c) => (c === category) !== list.includes(c));

export type FriendDay = { categories: Category[]; docs: Doc<Data>[] };

export const friendDay = ({ categories: shared, docs }: FriendDay, day: string) => {
  const of = <K extends Entry["kind"]>(kind: K) => onDay(docs, day, kind);
  const supplements = new Map(
    docs.flatMap((doc) => (doc.data.kind === "supplement" ? [[doc.id, doc.data.name]] : [])),
  );
  return {
    shared,
    foods: of("food").map(({ id, data }) => ({
      id,
      name: data.food.name,
      grams: data.grams,
      kcal: nutrientsOf(data.food, data.grams).kcal,
    })),
    kcal: total(of("food")).kcal,
    water: waterMl(of("water")),
    weight: of("weight").at(-1)?.data.kg,
    supplements: docs.flatMap((doc) =>
      doc.data.kind === "intake" && doc.data.day === day && doc.data.doses > 0
        ? [supplements.get(doc.data.supplement) ?? ""]
        : [],
    ),
    workouts: docs.flatMap((doc) =>
      doc.data.kind === "workout" && doc.data.day === day
        ? [
            {
              id: doc.id,
              name: doc.data.name,
              minutes: Math.round((doc.data.durationSec ?? 0) / 60),
            },
          ]
        : [],
    ),
    drinks: drinksOn(docs, day).reduce(
      (sum, { data }) => sum + standardDrinks(alcoholGrams(data.volumeMl, data.abv)),
      0,
    ),
  };
};
