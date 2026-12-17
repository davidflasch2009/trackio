import { alcoholGrams, drinksOn, standardDrinks } from "./alcohol.ts";
import { nutrientsOf, onDay, shiftDay, total, waterMl, type Data, type Entry } from "./diary.ts";
import { formatSleepHours, sleepDuration, type Health } from "./health.ts";
import type { Key, Language, translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { unitText, type Units } from "./units.ts";
import { isPublicKey, sealForFriend, unsealFromFriend, type SealedCopy } from "./vault.ts";

export type Friend = { id: string; name: string; publicKey?: string | null };
export type Friends = {
  name: string | null;
  invite: string;
  unread: number;
  publicKey?: string | null;
  friends: Friend[];
  incoming: Friend[];
  outgoing: Friend[];
};
export type FriendTarget = { name: string } | { invite: string };

export const maxFriends = 200;
export const maxRequests = 50;
export const maxSealedDocs = 500;
export const sealedHistoryDays = 90;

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

export const plainShareable = [
  "meals",
  "water",
  "weight",
  "supplements",
  "workouts",
  "alcohol",
] as const;
export type PlainCategory = (typeof plainShareable)[number];

export const encryptedShareable = ["health", "habits", "digestion", "urine", "blood"] as const;
export type EncryptedCategory = (typeof encryptedShareable)[number];

export const shareable = [...plainShareable, ...encryptedShareable] as const;
export type Category = (typeof shareable)[number];

export const isEncryptedCategory = (category: Category): category is EncryptedCategory =>
  encryptedShareable.some((c) => c === category);

export const isPlainCategory = (category: Category): category is PlainCategory =>
  plainShareable.some((c) => c === category);

export const kindsOf = {
  meals: "food",
  water: "water",
  weight: "weight",
  supplements: "intake",
  workouts: "workout",
  alcohol: "drink",
} as const satisfies Record<PlainCategory, Data["kind"]>;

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

export type SealedFriendDoc = SealedCopy & {
  category: EncryptedCategory;
  day: string | null;
};

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

export const isSealedFriendDoc = (value: unknown): value is SealedFriendDoc => {
  if (typeof value !== "object" || value === null) return false;
  const map = new Map(Object.entries(value));
  const id = map.get("id");
  const updatedAt = map.get("updatedAt");
  const box = map.get("box");
  const category = map.get("category");
  const day = map.get("day");
  return (
    typeof id === "string" &&
    id.length > 0 &&
    id.length <= 200 &&
    typeof updatedAt === "number" &&
    Number.isSafeInteger(updatedAt) &&
    typeof box === "string" &&
    box.length > 0 &&
    box.length <= 100_000 &&
    /^[0-9a-f]+$/.test(box) &&
    encryptedShareable.some((c) => c === category) &&
    (day === null || (typeof day === "string" && dayPattern.test(day)))
  );
};

const sanitizeHealth = (health: Health): Health => {
  const { sex: _sex, sexNote: _sexNote, ...rest } = health;
  return rest;
};

const classifyEncrypted = (
  doc: Doc<Data>,
  allowed: EncryptedCategory[],
  oldestDay?: string,
): { category: EncryptedCategory; day: string | null; doc: Doc<Data> } | undefined => {
  const { data } = doc;
  if (data.kind === "health" && allowed.includes("health")) {
    if (oldestDay && data.day < oldestDay) return undefined;
    return { category: "health", day: data.day, doc: { ...doc, data: sanitizeHealth(data) } };
  }
  if (data.kind === "habit" && allowed.includes("habits")) {
    return { category: "habits", day: null, doc };
  }
  if (data.kind === "habitDay" && allowed.includes("habits")) {
    if (oldestDay && data.day < oldestDay) return undefined;
    return { category: "habits", day: data.day, doc };
  }
  if (data.kind === "bowel" && allowed.includes("digestion")) {
    if (oldestDay && data.day < oldestDay) return undefined;
    return { category: "digestion", day: data.day, doc };
  }
  if (data.kind === "urine" && allowed.includes("urine")) {
    if (oldestDay && data.day < oldestDay) return undefined;
    return { category: "urine", day: data.day, doc };
  }
  if (data.kind === "blood" && allowed.includes("blood")) {
    return { category: "blood", day: data.day, doc };
  }
  return undefined;
};

const isDataDoc = (doc: Doc<unknown>): doc is Doc<Data> =>
  typeof doc.data === "object" && doc.data !== null && "kind" in doc.data;

export const sealFriendDocs = (
  docs: Doc<unknown>[],
  allowed: Category[],
  key: string,
  friendKey: string,
  today?: string,
): SealedFriendDoc[] => {
  const encrypted = allowed.filter(isEncryptedCategory);
  if (encrypted.length === 0 || !isPublicKey(friendKey)) return [];
  const oldestDay = today ? shiftDay(today, -(sealedHistoryDays - 1)) : undefined;
  const picked = docs
    .filter(isDataDoc)
    .flatMap((doc) => {
      const match = classifyEncrypted(doc, encrypted, oldestDay);
      return match ? [match] : [];
    })
    .sort((a, b) => {
      if (a.day === null && b.day !== null) return -1;
      if (a.day !== null && b.day === null) return 1;
      if (a.day !== null && b.day !== null && a.day !== b.day) return b.day.localeCompare(a.day);
      return b.doc.updatedAt - a.doc.updatedAt;
    })
    .slice(0, maxSealedDocs);
  return picked.map(({ category, day, doc }) => {
    const sealed = sealForFriend(doc, key, friendKey);
    return { id: sealed.id, updatedAt: sealed.updatedAt, box: sealed.box, category, day };
  });
};

export type FriendDay = {
  categories: Category[];
  docs: Doc<Data>[];
  sealed?: SealedCopy[];
  publicKey?: string | null;
};

export const openFriendDay = <T extends FriendDay>(
  entry: T,
  key?: string,
): Omit<T, "docs" | "sealed"> & { docs: Doc<Data>[]; sealed?: SealedCopy[] } => {
  if (!key || !entry.publicKey || !isPublicKey(entry.publicKey) || !entry.sealed?.length)
    return entry;
  const ownerKey = entry.publicKey;
  const opened: Doc<Data>[] = [];
  for (const copy of entry.sealed) {
    try {
      opened.push(unsealFromFriend<Data>(copy, key, ownerKey));
    } catch {
      // Skip copies sealed for a different key or tampered with
    }
  }
  return { ...entry, docs: [...entry.docs, ...opened], sealed: [] };
};

export const friendDay = ({ categories: shared, docs }: FriendDay, day: string) => {
  const of = <K extends Entry["kind"]>(kind: K) => onDay(docs, day, kind);
  const supplements = new Map(
    docs.flatMap((doc) => (doc.data.kind === "supplement" ? [[doc.id, doc.data.name]] : [])),
  );
  const healthDoc = docs.find(
    (doc): doc is Doc<Health> => doc.data.kind === "health" && doc.data.day === day,
  )?.data;
  const sleepHours = healthDoc ? sleepDuration(healthDoc) : undefined;
  const health =
    healthDoc &&
    (sleepHours !== undefined ||
      healthDoc.rested !== undefined ||
      healthDoc.steps !== undefined ||
      healthDoc.status !== undefined ||
      healthDoc.symptoms ||
      healthDoc.medication ||
      healthDoc.feverC !== undefined)
      ? {
          ...(sleepHours !== undefined && { sleepHours }),
          ...(healthDoc.rested !== undefined && { rested: healthDoc.rested }),
          ...(healthDoc.steps !== undefined && { steps: healthDoc.steps }),
          ...(healthDoc.status !== undefined && { status: healthDoc.status }),
          ...(healthDoc.symptoms && { symptoms: healthDoc.symptoms }),
          ...(healthDoc.medication && { medication: healthDoc.medication }),
          ...(healthDoc.feverC !== undefined && { feverC: healthDoc.feverC }),
        }
      : undefined;
  const habitMap = new Map(
    docs.flatMap((doc) => (doc.data.kind === "habit" ? [[doc.id, doc.data] as const] : [])),
  );
  const habits = docs.flatMap((doc) => {
    if (doc.data.kind !== "habitDay" || doc.data.day !== day || doc.data.count <= 0) return [];
    const habit = habitMap.get(doc.data.habit);
    return habit ? [{ id: doc.id, name: habit.name, goal: habit.goal, count: doc.data.count }] : [];
  });
  const bowels = of("bowel").map(({ id, data }) =>
    data.bristol !== undefined
      ? { id, time: data.time, consistency: data.consistency, bristol: data.bristol }
      : { id, time: data.time, consistency: data.consistency },
  );
  const urines = of("urine").map(({ id, data }) =>
    data.time
      ? { id, time: data.time, amount: data.amount, color: data.color }
      : { id, amount: data.amount, color: data.color },
  );
  const bloods = docs.flatMap((doc) =>
    doc.data.kind === "blood" && doc.data.day === day
      ? [{ id: doc.id, ...(doc.data.lab && { lab: doc.data.lab }), results: doc.data.results }]
      : [],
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
    health,
    habits,
    bowels,
    urines,
    bloods,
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
    view.health?.sleepHours !== undefined && formatSleepHours(view.health.sleepHours),
    view.health?.steps !== undefined &&
      view.health.steps > 0 &&
      t("health.stepCount", { steps: view.health.steps.toLocaleString(language) }),
    view.health?.status && view.health.status !== "fit" && t(`health.${view.health.status}`),
    ...view.habits.map((habit) => habit.name),
    view.bowels.length > 0 && t("share.digestionCount", { count: view.bowels.length }),
    view.urines.length > 0 && t("share.urineCount", { count: view.urines.length }),
    view.bloods.length > 0 &&
      t("share.bloodCount", {
        count: view.bloods.reduce((sum, blood) => sum + blood.results.length, 0),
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
  if (typeof day !== "string" || !dayPattern.test(day)) return undefined;
  if (cheer) return { day, text: null, cheer };
  if (typeof text !== "string" || !text.trim() || text.length > maxNoteLength) return undefined;
  return { day, text: text.trim(), cheer: null };
};

export const noteErrors = { 404: "friends.unknown", 429: "comment.limit" } satisfies Record<
  number,
  Key
>;

export const friendsContext = (feed: FeedEntry[], today: string, span = 7) =>
  feed.slice(0, 20).map((entry) => ({
    name: entry.name,
    shares: entry.categories,
    does_not_share: shareable.filter((c) => !entry.categories.includes(c)),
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
          ...(view.health && {
            health: {
              ...(view.health.sleepHours !== undefined && {
                sleep_hours: Math.round(view.health.sleepHours * 10) / 10,
              }),
              ...(view.health.rested !== undefined && { rested: view.health.rested }),
              ...(view.health.steps !== undefined && { steps: view.health.steps }),
              ...(view.health.status && { status: view.health.status }),
              ...(view.health.symptoms && { symptoms: view.health.symptoms }),
              ...(view.health.medication && { medication: view.health.medication }),
              ...(view.health.feverC !== undefined && { fever_c: view.health.feverC }),
            },
          }),
          ...(view.habits.length > 0 && {
            habits: view.habits.map(({ name, goal, count }) => ({ name, goal, count })),
          }),
          ...(view.bowels.length > 0 && {
            digestion: view.bowels.map(({ time, consistency, bristol }) =>
              bristol !== undefined ? { time, consistency, bristol } : { time, consistency },
            ),
          }),
          ...(view.urines.length > 0 && {
            urine: view.urines.map(({ time, amount, color }) =>
              time ? { time, amount, color } : { amount, color },
            ),
          }),
          ...(view.bloods.length > 0 && {
            blood: view.bloods.map(({ lab, results }) => {
              const items = results.map(({ marker, value, unit }) => ({ marker, value, unit }));
              return lab ? { lab, results: items } : { results: items };
            }),
          }),
        };
        return Object.keys(logged).length > 0 ? [[day, logged]] : [];
      }),
    ),
  }));

export const friendCategoryStatus = (
  feed: (FriendDay & { name: string })[],
  category: "alcohol" | "water",
  day: string,
  t: ReturnType<typeof translator>,
  language: Language,
  units: Units,
): string[] => {
  const out: string[] = [];
  for (const entry of feed) {
    if (!entry.categories.includes(category)) continue;
    const view = friendDay(entry, day);
    if (category === "alcohol") {
      out.push(
        view.drinks > 0
          ? t("friends.statusAlcohol", {
              name: entry.name,
              drinks: (Math.round(view.drinks * 10) / 10).toLocaleString(language),
            })
          : t("friends.statusAlcoholFree", { name: entry.name }),
      );
    } else if (view.water > 0) {
      out.push(
        t("friends.statusWater", {
          name: entry.name,
          amount: unitText(language, units, "volume", view.water),
        }),
      );
    }
  }
  return out;
};

export type Noticed = { at: number; requests: string[] };

export const friendNotices = (last: Noticed | null, inbox: InboxNote[], incoming: Friend[]) => ({
  notes: last ? inbox.filter((note) => note.at > last.at).slice(0, 5) : [],
  requests: last ? incoming.filter((friend) => !last.requests.includes(friend.id)) : [],
  next: {
    at: Math.max(last?.at ?? 0, ...inbox.map((note) => note.at)),
    requests: incoming.map((friend) => friend.id),
  },
});
