import { nutrientsOf, type Data, type Entry, type Food } from "./diary.ts";
import type { Doc } from "./store.ts";

export const cookedPresets = [
  { id: "pasta", factor: 2.4 },
  { id: "rice", factor: 2.6 },
  { id: "oats", factor: 3.0 },
  { id: "legumes", factor: 2.5 },
  { id: "meat", factor: 0.75 },
  { id: "potatoes", factor: 0.95 },
] as const;

export type CookedPresetId = (typeof cookedPresets)[number]["id"];

export const portionShares = [
  { id: "all", share: 1 },
  { id: "half", share: 1 / 2 },
  { id: "third", share: 1 / 3 },
  { id: "quarter", share: 1 / 4 },
] as const;

export type PortionShareId = (typeof portionShares)[number]["id"];

export type Leftover = {
  kind: "leftover";
  food: Food;
  remainingGrams: number;
  cookedFactor?: number | undefined;
  createdDay: string;
  meal?: string | undefined;
  note?: string | undefined;
  status: "open" | "discarded";
};

export const cookedFactorOf = (id: CookedPresetId | undefined) =>
  cookedPresets.find((preset) => preset.id === id)?.factor;

export const toBaseGrams = (enteredGrams: number, factor: number | undefined) => {
  if (enteredGrams <= 0) return 0;
  if (!factor || !(factor > 0)) return Math.round(enteredGrams);
  return Math.max(1, Math.round(enteredGrams / factor));
};

export const toCookedGrams = (baseGrams: number, factor: number) =>
  Math.round(Math.max(0, baseGrams) * (factor > 0 ? factor : 1));

export const splitBatch = (totalBaseGrams: number, share: number) => {
  const total = Math.max(0, Math.round(totalBaseGrams));
  const clamped = Math.min(1, Math.max(0, share));
  if (total === 0 || clamped >= 0.999) return { eatenGrams: total, remainingGrams: 0 };
  const eatenGrams = Math.max(1, Math.round(total * clamped));
  const remainingGrams = Math.max(0, total - eatenGrams);
  return { eatenGrams, remainingGrams };
};

const cookedKeywords: { id: CookedPresetId; pattern: RegExp }[] = [
  { id: "pasta", pattern: /(pasta|nudel|spaghetti|penne|fusilli|macaroni|makkaroni|tagliatelle)/i },
  { id: "rice", pattern: /(\brice\b|reis|basmati|risotto|quinoa|couscous|bulgur)/i },
  { id: "oats", pattern: /(\boats?\b|oatmeal|porridge|hafer)/i },
  { id: "legumes", pattern: /(lentil|linse|bean|bohne|chickpea|kichererbse|\bpeas\b|erbse)/i },
  {
    id: "meat",
    pattern:
      /(chicken|hähnchen|hühn|beef|rind|pork|schwein|turkey|pute|steak|meat|fleisch|salmon|lachs|\bfish\b|fisch)/i,
  },
  { id: "potatoes", pattern: /(potato|kartoffel)/i },
];

export const inferCookedPreset = (name: string, note = "") =>
  cookedKeywords.find(({ pattern }) => pattern.test(`${name} ${note}`))?.id;

export const noteMentionsCooked = (note: string): boolean =>
  /\b(cooked|boiled|steamed|gekocht\w*|zubereitet\w*)\b/i.test(note) &&
  !/\b(dry|uncooked|raw|trocken\w*|ungekocht\w*|roh\w*)\b/i.test(note);

const word = (words: string) => new RegExp(`(?<![\\p{L}\\d/])(${words})(?![\\p{L}\\d/])`, "iu");
const noteShares: [PortionShareId, RegExp][] = [
  ["quarter", word("1/4|quarter|viertel")],
  ["third", word("1/3|third|drittel")],
  ["half", word("1/2|half|hälfte|halb")],
  ["half", word("rest|leftover|tomorrow|morgen|übrig")],
];

export const parseShareFromNote = (note: string) =>
  noteShares.find(([, pattern]) => pattern.test(note))?.[0];

export const leftoversOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Leftover> => doc.data.kind === "leftover")
    .sort(
      (a, b) => b.data.createdDay.localeCompare(a.data.createdDay) || b.updatedAt - a.updatedAt,
    );

export const openLeftovers = (docs: Doc<Data>[], day: string) =>
  leftoversOf(docs).flatMap((doc) => {
    if (doc.data.status !== "open" || doc.data.createdDay > day) return [];
    const grams = docs.reduce(
      (left, { data }) =>
        data.kind === "food" && data.leftover === doc.id ? left - data.grams : left,
      Math.round(doc.data.remainingGrams),
    );
    if (grams <= 1) return [];
    const { cookedFactor } = doc.data;
    return [
      {
        doc,
        grams,
        cookedGrams: cookedFactor ? toCookedGrams(grams, cookedFactor) : undefined,
        kcal: Math.round(nutrientsOf(doc.data.food, grams).kcal),
        canHalve: grams >= 20,
      },
    ];
  });

export type OpenLeftover = ReturnType<typeof openLeftovers>[number];

export const eatLeftover = (
  { doc, grams }: OpenLeftover,
  share: 1 | 0.5,
  day: string,
  meals: string[],
): Entry => ({
  kind: "food",
  day,
  meal: doc.data.meal ?? meals[0] ?? "lunch",
  food: doc.data.food,
  grams: share === 1 ? grams : Math.round(grams * share),
  ...(doc.data.note && { note: doc.data.note }),
  leftover: doc.id,
});

export const discardLeftover = (leftover: Leftover): Leftover => ({
  ...leftover,
  status: "discarded",
});

export const leftoverOf = (
  entry: Extract<Entry, { kind: "food" }>,
  remainingGrams: number,
  cookedFactor?: number,
): Leftover => ({
  kind: "leftover",
  food: entry.food,
  remainingGrams,
  ...(cookedFactor && { cookedFactor }),
  createdDay: entry.day,
  meal: entry.meal,
  ...(entry.note && { note: entry.note }),
  status: "open",
});
