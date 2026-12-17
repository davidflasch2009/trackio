import type { Drink } from "./alcohol.ts";
import type { BloodTest } from "./blood.ts";
import type { Challenge } from "./challenges.ts";
import type { CheckIn } from "./checkin.ts";
import type { Memory } from "./memory.ts";
import type { Message, Session } from "./coach.ts";
import type { Exercise } from "./exercises.ts";
import { foodKey, uniqueFoods } from "./food.ts";
import type { Override, Profile } from "./goals.ts";
import type { Habit, HabitDay } from "./habits.ts";
import type { Sharing } from "./friends.ts";
import type { Health } from "./health.ts";
import { dayFormat, translator, type Language } from "./i18n.ts";
import type { Leftover } from "./leftovers.ts";
import type { ProgressPhoto } from "./photos.ts";
import type { Recipe } from "./recipes.ts";
import type { ScreenTime } from "./screentime.ts";
import type { Settings } from "./settings.ts";
import type { Todo } from "./todos.ts";
import type { Journal } from "./journal.ts";
import type { DayWeather } from "./weather.ts";
import type { Note } from "./notes.ts";
import type { Intake, Supplement } from "./supplements.ts";
import { newId, type Doc, type Store } from "./store.ts";
import { addUp, all, main, type Nutrient, type Nutrients } from "./nutrients.ts";
import { fromUnit, unitInput, type Units } from "./units.ts";
import type { Workout, WorkoutPlan, WorkoutTemplate } from "./workouts.ts";

export type Food = {
  name: string;
  per100g: Nutrients;
  source?: string;
  serving?: number;
  liquid?: true;
  diet?: "vegan" | "vegetarian" | "omnivore";
};
export const urineAmounts = ["little", "normal", "much"] as const;
export const urineColors = ["clear", "yellow", "dark"] as const;
export const consistencies = ["hard", "normal", "soft"] as const;
export const bristols = [1, 2, 3, 4, 5, 6, 7] as const;
export type Bristol = (typeof bristols)[number];
export const stomachs = ["empty", "normal", "full", "bloated"] as const;

export type Bowel = {
  day: string;
  kind: "bowel";
  time: string;
  consistency: (typeof consistencies)[number];
  bristol?: Bristol;
};
export type Entry =
  | Bowel
  | { day: string; kind: "water"; ml: number; time?: string }
  | {
      day: string;
      kind: "urine";
      time?: string;
      amount: (typeof urineAmounts)[number];
      color: (typeof urineColors)[number];
    }
  | {
      day: string;
      kind: "food";
      meal: string;
      food: Food;
      grams: number;
      note?: string | undefined;
      leftover?: string | undefined;
      social?: true | undefined;
    }
  | {
      day: string;
      kind: "weight";
      kg: number;
      time?: string;
      fasted?: boolean;
      stomach?: (typeof stomachs)[number];
    };
export type Product = { kind: "product"; food: Food };
export type Data =
  | Entry
  | Product
  | Settings
  | Profile
  | Health
  | BloodTest
  | Supplement
  | Intake
  | Recipe
  | CheckIn
  | Memory
  | Challenge
  | Habit
  | HabitDay
  | ScreenTime
  | ProgressPhoto
  | Todo
  | Message
  | Session
  | Override
  | Sharing
  | Note
  | Journal
  | DayWeather
  | Drink
  | Leftover
  | Exercise
  | Workout
  | WorkoutTemplate
  | WorkoutPlan;
export type EntryDoc<K extends Entry["kind"]> = Doc<Extract<Entry, { kind: K }>>;

const pad = (n: number) => String(n).padStart(2, "0");

export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const clockOf = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const clockOn = (day: string, date: Date) =>
  dayOf(date) === day ? clockOf(date) : undefined;

export const timeOn = (day: string, date: Date) => {
  const time = clockOn(day, date);
  return time ? { time } : {};
};

export const pickDay = (
  old: string | undefined,
  next: string | ((day: string) => string),
  today: string,
) => {
  const day = typeof next === "string" ? next : next(old ?? today);
  return day === today ? undefined : day;
};

export const parseClock = (text: string) => {
  const match = /^(\d{1,2})[:.]?(\d{2})\s*(?:([ap])\.?\s*m\.?)?$/i.exec(text.trim());
  const [hours, minutes, half] = [Number(match?.[1]), Number(match?.[2]), match?.[3]];
  const valid = match && minutes < 60 && (half ? hours >= 1 && hours <= 12 : hours < 24);
  return valid
    ? `${pad(half ? (hours % 12) + (/p/i.test(half) ? 12 : 0) : hours)}:${pad(minutes)}`
    : undefined;
};

export const consistencyOf = (bristol: Bristol) =>
  bristol <= 2 ? "hard" : bristol <= 5 ? "normal" : "soft";

export const bristolOf = ({ bristol, consistency }: Bowel): Bristol =>
  bristol ?? ({ hard: 2, normal: 4, soft: 6 } as const)[consistency];

export const bowelsOn = (docs: Doc<Data>[], day: string) =>
  onDay(docs, day, "bowel").sort((a, b) => a.data.time.localeCompare(b.data.time));

export const shiftDay = (day: string, days: number) => {
  const date = new Date(`${day}T00:00`);
  date.setDate(date.getDate() + days);
  return dayOf(date);
};

export const dayTitle = (language: Language, day: string, today: string) => {
  const say = translator(language);
  if (day === today) return say("day.today");
  if (day === shiftDay(today, -1)) return say("day.yesterday");
  if (day === shiftDay(today, 1)) return say("day.tomorrow");
  const weekday = dayFormat(language, { weekday: "short" })(day).replace(".", "");
  const [, month, date] = day.split("-").map(Number);
  return `${weekday} ${language === "de" ? `${date}.${month}.` : `${month}/${date}`}`;
};

export const shiftMonth = (day: string, months: number) => {
  const date = new Date(`${day.slice(0, 8)}01T00:00`);
  date.setMonth(date.getMonth() + months);
  return dayOf(date);
};

const daysFromMonday = (day: string, length: number) => {
  const start = shiftDay(day, -((new Date(`${day}T00:00`).getDay() + 6) % 7));
  return Array.from({ length }, (_, i) => shiftDay(start, i));
};

export const weekOf = (day: string) => daysFromMonday(day, 7);

export const monthGrid = (day: string) => daysFromMonday(`${day.slice(0, 8)}01`, 42);

export const onDay = <K extends Entry["kind"]>(docs: Doc<Data>[], day: string, kind: K) =>
  docs.filter(
    (doc): doc is EntryDoc<K> =>
      doc.data.kind === kind && "day" in doc.data && doc.data.day === day,
  );

export const waterMl = (docs: EntryDoc<"water">[]) =>
  docs.reduce((sum, doc) => sum + doc.data.ml, 0);

export const glassMl = 250;

export const lastWaterMl = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is EntryDoc<"water"> => doc.data.kind === "water")
    .reduce<EntryDoc<"water"> | undefined>(
      (last, doc) => (last && last.updatedAt >= doc.updatedAt ? last : doc),
      undefined,
    )?.data.ml ?? glassMl;

export const byTime = <T extends { data: { time?: string } }>(docs: T[]) =>
  [...docs].sort((a, b) => (a.data.time ?? "").localeCompare(b.data.time ?? ""));

export const timeline = (docs: Doc<Data>[], day: string) =>
  byTime([...onDay(docs, day, "water"), ...onDay(docs, day, "urine")]);

export const nutrientsOf = (food: Food, grams: number) => addUp([[food.per100g, grams]]);

export const total = (docs: EntryDoc<"food">[]) =>
  addUp(docs.map(({ data }) => [data.food.per100g, data.grams]));

const shownFoods = 50;

export const foodLog = (docs: Doc<Data>[]) => {
  const entries = docs
    .flatMap((doc) => (doc.data.kind === "food" ? [{ ...doc.data, at: doc.updatedAt }] : []))
    .sort((a, b) => b.at - a.at);
  const usual = new Map<string, number>();
  const count = new Map<string, number>();
  for (const { food, grams } of entries) {
    const key = foodKey(food);
    if (!usual.has(key)) usual.set(key, grams);
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const recent = uniqueFoods(entries.map(({ food }) => food));
  return {
    usual: (food: Food) => usual.get(foodKey(food)),
    recent: (query = "") => {
      const needle = query.trim().toLowerCase();
      return recent
        .filter(
          (food) =>
            food.name.toLowerCase().includes(needle) || food.source?.split(":")[1] === needle,
        )
        .slice(0, shownFoods);
    },
    frequent: [...recent]
      .sort((a, b) => (count.get(foodKey(b)) ?? 0) - (count.get(foodKey(a)) ?? 0))
      .slice(0, shownFoods),
  };
};

export const parseAmount = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : undefined;
};

export const numberText = (typed: string, shown: string) =>
  parseAmount(typed) === parseAmount(shown) ? typed : shown;

export const parseFood = (
  name: string,
  text: { [N in Nutrient]?: string },
  units: Units,
  barcode?: string,
): Food | undefined => {
  const per100g: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const n of all) {
    const raw = text[n]?.trim();
    if (!raw && !main.some((m) => m === n)) continue;
    const value = parseAmount(raw || "0");
    if (value === undefined) return undefined;
    per100g[n] = n === "kcal" ? fromUnit(units, "energy", value) : value;
  }
  return name.trim()
    ? { name: name.trim(), per100g, ...(barcode && { source: `barcode:${barcode}` }) }
    : undefined;
};

export const foodInput = ({ per100g }: Food, units: Units) =>
  Object.fromEntries(
    all.flatMap((n) => {
      const value = per100g[n];
      if (value === undefined) return [];
      return [[n, n === "kcal" ? unitInput(units, "energy", value) : String(value)]];
    }),
  );

export const shareFood = (store: Store<Data>, food: Food) => {
  if (food.source) return food;
  const id = newId();
  const shared = { ...food, source: `trackio:${id}` };
  void store.put({ kind: "product", food: shared }, id);
  return shared;
};
