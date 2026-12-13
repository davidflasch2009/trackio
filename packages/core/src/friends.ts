import { alcoholGrams, drinksOn, standardDrinks } from "./alcohol.ts";
import { nutrientsOf, onDay, shiftDay, total, waterMl, type Data, type Entry } from "./diary.ts";
import type { Key, Language, translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { unitText, type Units } from "./units.ts";

export type Friend = { id: string; name: string };
export type Friends = {
  name: string | null;
  invite: string;
  unread: number;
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
      meal: data.meal,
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

export type FeedEntry = Friend & FriendDay;

export const friendLine = (
  t: ReturnType<typeof translator>,
  language: Language,
  units: Units,
  view: ReturnType<typeof friendDay>,
) =>
  [
    view.foods.length > 0 && unitText(language, units, "energy", view.kcal),
    view.water > 0 && unitText(language, units, "volume", view.water),
    view.weight !== undefined && unitText(language, units, "weight", view.weight),
    ...view.workouts.map((workout) => t("share.minutes", workout)),
    ...view.supplements,
    view.drinks > 0 &&
      t("share.drinks", {
        drinks: view.drinks.toLocaleString(language, { maximumFractionDigits: 1 }),
      }),
  ].filter((part) => typeof part === "string");

export const cheers = ["cheer", "water", "move", "proud"] as const;
export type Cheer = (typeof cheers)[number];
export const maxNoteLength = 500;
export const notesPerDay = 100;
export type FriendNote = {
  id: string;
  from: string;
  to: string;
  day: string;
  text: string | null;
  cheer: Cheer | null;
  at: number;
};
export type InboxNote = FriendNote & { name: string };

export const noteBody = (body: unknown) => {
  const value = (key: string): unknown =>
    typeof body === "object" && body !== null ? new Map(Object.entries(body)).get(key) : undefined;
  const day = value("day");
  const text = value("text");
  const cheer = cheers.find((c) => c === value("cheer"));
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  if (cheer) return { day, text: null, cheer };
  if (typeof text !== "string" || !text.trim() || text.length > maxNoteLength) return undefined;
  return { day, text: text.trim(), cheer: null };
};

export const noteErrors = { 404: "friends.unknown", 429: "comment.limit" } satisfies Record<
  number,
  Key
>;

const encrypted = ["sleep and health", "habits", "digestion", "urine", "blood tests"];

export const friendsContext = (feed: FeedEntry[], today: string, span = 7) =>
  feed.slice(0, 20).map((entry) => ({
    name: entry.name,
    shares: entry.categories,
    does_not_share: [...shareable.filter((c) => !entry.categories.includes(c)), ...encrypted],
    days: Object.fromEntries(
      Array.from({ length: span }, (_, i) => shiftDay(today, -i)).flatMap((day) => {
        const view = friendDay(entry, day);
        const logged = {
          ...(view.foods.length > 0 && {
            meals: view.foods.slice(0, 12).map(({ meal, name, grams, kcal }) => ({
              meal,
              name,
              grams,
              kcal: Math.round(kcal),
            })),
          }),
          ...(view.water > 0 && { water_ml: view.water }),
          ...(view.weight !== undefined && { weight_kg: view.weight }),
          ...(view.supplements.length > 0 && { supplements: view.supplements }),
          ...(view.workouts.length > 0 && {
            workouts: view.workouts.map(({ name, minutes }) => ({ name, minutes })),
          }),
          ...(view.drinks > 0 && { standard_drinks: Math.round(view.drinks * 10) / 10 }),
        };
        return Object.keys(logged).length > 0 ? [[day, logged]] : [];
      }),
    ),
  }));

export type Noticed = { at: number; requests: string[] };

export const friendNotices = (last: Noticed | null, inbox: InboxNote[], incoming: Friend[]) => ({
  notes: last ? inbox.filter((note) => note.at > last.at).slice(0, 5) : [],
  requests: last ? incoming.filter((friend) => !last.requests.includes(friend.id)) : [],
  next: {
    at: Math.max(last?.at ?? 0, ...inbox.map((note) => note.at)),
    requests: incoming.map((friend) => friend.id),
  },
});
