import { nutrientsOf, type Data, type Food } from "./diary.ts";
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
  totalGrams: number;
  remainingGrams: number;
  cookedFactor?: number | undefined;
  createdDay: string;
  meal?: string | undefined;
  note?: string | undefined;
  status: "open" | "done" | "discarded";
};

export const cookedFactorOf = (id: CookedPresetId): number =>
  cookedPresets.find((preset) => preset.id === id)?.factor ?? 1;

export const toBaseGrams = (enteredGrams: number, cooked: boolean, factor: number): number => {
  if (enteredGrams <= 0) return 0;
  if (!cooked || !(factor > 0)) return Math.round(enteredGrams);
  return Math.max(1, Math.round(enteredGrams / factor));
};

export const toCookedGrams = (baseGrams: number, factor: number): number => {
  if (baseGrams <= 0 || !(factor > 0)) return Math.max(0, Math.round(baseGrams));
  return Math.round(baseGrams * factor);
};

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

export const inferCookedPreset = (name: string, note = ""): CookedPresetId => {
  const text = `${name} ${note}`;
  for (const { id, pattern } of cookedKeywords) {
    if (pattern.test(text)) return id;
  }
  return "pasta";
};

export const noteMentionsCooked = (note: string): boolean =>
  /\b(cooked|boiled|steamed|gekocht\w*|zubereitet\w*)\b/i.test(note) &&
  !/\b(dry|uncooked|raw|trocken\w*|ungekocht\w*|roh\w*)\b/i.test(note);

export const parseShareFromNote = (note: string): PortionShareId | undefined => {
  const text = note.toLowerCase();
  if (/\b(1\/4|quarter|viertel)\b/.test(text)) return "quarter";
  if (/\b(1\/3|third|drittel)\b/.test(text)) return "third";
  if (/\b(1\/2|half|hälfte|halb)\b/.test(text)) return "half";
  if (/\b(rest|leftover|tomorrow|morgen|übrig)\b/.test(text)) return "half";
  return undefined;
};

export const leftoversOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Leftover> => doc.data.kind === "leftover")
    .sort(
      (a, b) => b.data.createdDay.localeCompare(a.data.createdDay) || b.updatedAt - a.updatedAt,
    );

export const openLeftovers = (docs: Doc<Data>[], day: string) =>
  leftoversOf(docs).filter(
    ({ data }) => data.status === "open" && data.remainingGrams > 0 && data.createdDay <= day,
  );

export const takeLeftover = (leftover: Leftover, grams: number) => {
  const available = Math.max(0, Math.round(leftover.remainingGrams));
  const eatenGrams = Math.min(available, Math.max(0, Math.round(grams)));
  const remainingGrams = Math.max(0, available - eatenGrams);
  const done = remainingGrams <= 1;
  const next: Leftover = {
    ...leftover,
    remainingGrams: done ? 0 : remainingGrams,
    status: done ? "done" : "open",
  };
  return { eatenGrams: done ? available : eatenGrams, next };
};

export const discardLeftover = (leftover: Leftover): Leftover => ({
  ...leftover,
  remainingGrams: 0,
  status: "discarded",
});

export const leftoverKcal = (leftover: Leftover) =>
  Math.round(nutrientsOf(leftover.food, leftover.remainingGrams).kcal);
