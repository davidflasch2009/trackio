import { drinkKcal, drinksOn, withDrinks } from "./alcohol.ts";
import { onDay, total, weekOf, type Data } from "./diary.ts";
import type { Doc, Store } from "./store.ts";
import type { Dimension } from "./units.ts";
import { fromSupplements, withSupplements } from "./supplements.ts";
import { weighIns } from "./weight.ts";

export const sexes = ["female", "male"] as const;
export const activities = ["low", "light", "medium", "high"] as const;
export const aims = ["lose", "keep", "gain"] as const;
export const diets = ["omnivore", "vegetarian", "vegan"] as const;
export const patterns = ["meals", "fasting", "omad"] as const;
export const about = ["allergies", "dislikes", "deficiencies", "routine", "coach"] as const;
export const targets = ["kcal", "protein", "carbs", "fat", "waterMl"] as const;
export const experiences = ["beginner", "intermediate", "returning"] as const;
export const trainingFocuses = ["hypertrophy", "strength", "endurance", "team"] as const;
export const trainingPlaces = ["gym", "homeGym", "bodyweight", "outdoor"] as const;
export const trainingDays = [1, 2, 3, 4, 5, 6, 7] as const;
export const sessionMinutes = [30, 45, 60, 90] as const;
export const splits = ["fullBody", "upperLower", "pushPullLegs", "bodyPart"] as const;
export const trainingNotes = ["injuries", "weakSpots", "avoid", "context"] as const;

export const recommendedDays: Record<(typeof experiences)[number], readonly [number, number]> = {
  beginner: [2, 3],
  intermediate: [3, 5],
  returning: [2, 3],
};

export const splitFor = (days: number) =>
  days <= 3 ? "fullBody" : days === 4 ? "upperLower" : "pushPullLegs";

export type Training = {
  experience?: (typeof experiences)[number];
  focus?: (typeof trainingFocuses)[number];
  place?: (typeof trainingPlaces)[number];
  days?: (typeof trainingDays)[number];
  minutes?: (typeof sessionMinutes)[number];
  split?: (typeof splits)[number];
} & { [K in TrainingNote]?: string };
export type TrainingNote = (typeof trainingNotes)[number];

export const withTrainingNotes = (
  training: Training,
  typed: Partial<Record<TrainingNote, string | undefined>>,
) => {
  const next = { ...training };
  for (const key of trainingNotes) {
    if (!(key in typed)) continue;
    const text = typed[key]?.trim();
    if (text) next[key] = text;
    else delete next[key];
  }
  return next;
};

export const targetDimension: { [K in (typeof targets)[number]]?: Dimension } = {
  kcal: "energy",
  waterMl: "volume",
};

export type Goals = Record<(typeof targets)[number], number>;
export type Override = {
  kind: "override";
  target: (typeof targets)[number];
  value: number;
  from: string;
  until?: string | undefined;
  reason?: string | undefined;
};
export type Profile = {
  kind: "profile";
  height?: number | undefined;
  born?: number | undefined;
  birthday?: string | undefined;
  sex?: (typeof sexes)[number] | undefined;
  activity: (typeof activities)[number];
  aim: (typeof aims)[number];
  targets: { [K in keyof Goals]?: number | undefined };
  targetWeight?: number | undefined;
  diet?: (typeof diets)[number] | undefined;
  pattern?: (typeof patterns)[number] | undefined;
  about?: { [K in (typeof about)[number]]?: string | undefined };
  onboarded?: true;
  training?: Training;
  phases?: { aim: (typeof aims)[number]; from?: string | undefined }[];
};

export const withBirthday = (profile: Profile, birthday: string | undefined): Profile => ({
  ...profile,
  birthday,
  ...(birthday && { born: Number(birthday.slice(0, 4)) }),
});

export const withAim = (profile: Profile, aim: (typeof aims)[number], day: string): Profile =>
  aim === profile.aim
    ? profile
    : {
        ...profile,
        aim,
        phases: [
          ...(profile.phases ?? [{ aim: profile.aim }]).filter((phase) => phase.from !== day),
          { aim, from: day },
        ],
      };

export const targetKg = (p: Profile) => (p.aim === "keep" ? undefined : p.targetWeight);

export const needsOnboarding = (docs: Doc<Data>[]) =>
  docs.length === 0 && !profileOf(docs).onboarded;

export const profileId = "profile";

export const profileOf = (docs: Doc<Data>[]): Profile =>
  docs.map((doc) => doc.data).find((data) => data.kind === "profile") ?? {
    kind: "profile",
    activity: "light",
    aim: "keep",
    targets: {},
  };

const fallback: Goals = { kcal: 2000, protein: 100, carbs: 250, fat: 70, waterMl: 2500 };
const factor = { low: 1.2, light: 1.375, medium: 1.55, high: 1.725 };
const aim = { lose: [-500, 2], keep: [0, 1.6], gain: [300, 1.8] } as const;
const round = (value: number, step: number) => Math.round(value / step) * step;

export const weeklyKg = (a: Profile["aim"]) => (aim[a][0] * 7) / 7700;

const suggest = (p: Profile, kg: number | undefined, day: string): Goals | undefined => {
  if (!p.height || !p.born || !p.sex || !kg) return undefined;
  const age = Number(day.slice(0, 4)) - p.born;
  const bmr = 10 * kg + 6.25 * p.height - 5 * age + (p.sex === "male" ? 5 : -161);
  const [shift, perKg] = aim[p.aim];
  const kcal = round(bmr * factor[p.activity] + shift, 10);
  const protein = Math.round(kg * perKg);
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, waterMl: round(kg * 35, 250) };
};

export const overridesFrom = (docs: Doc<Data>[], day: string) =>
  docs
    .filter(
      (doc): doc is Doc<Override> =>
        doc.data.kind === "override" && (!doc.data.until || doc.data.until >= day),
    )
    .sort((a, b) => a.updatedAt - b.updatedAt);

const lasting = (docs: Doc<Data>[], target: (typeof targets)[number]) =>
  docs.filter(({ data }) => data.kind === "override" && data.target === target && !data.until);

export const setTarget = (
  store: Store<Data>,
  target: (typeof targets)[number],
  value: number | undefined,
) => {
  const docs = store.docs();
  const profile = profileOf(docs);
  return Promise.all([
    store.put({ ...profile, targets: { ...profile.targets, [target]: value } }, profileId),
    ...lasting(docs, target).map(store.remove),
  ]);
};

const goalsBy = (docs: Doc<Data>[]) => {
  const profile = profileOf(docs);
  const ins = weighIns(docs).reverse();
  const overrides = overridesFrom(docs, "");
  return (day: string) => {
    const personal = suggest(profile, ins.find((w) => w.day <= day)?.kg, day);
    const suggested = personal ?? fallback;
    const goals = { ...suggested };
    const own = { ...profile.targets };
    for (const key of targets) goals[key] = profile.targets[key] ?? goals[key];
    for (const { data } of overrides)
      if (data.from <= day && (!data.until || data.until >= day)) {
        goals[data.target] = data.value;
        if (!data.until) own[data.target] = data.value;
      }
    return { profile, suggested, goals, own, personal: !!personal };
  };
};

export const goalsOf = (docs: Doc<Data>[], day: string) => goalsBy(docs)(day);

export const eatenOn = (docs: Doc<Data>[], day: string) =>
  withDrinks(
    withSupplements(total(onDay(docs, day, "food")), fromSupplements(docs, day)),
    drinksOn(docs, day),
  );

export const kcalOn = (docs: Doc<Data>[], days: string[]) => {
  const kcal = new Map(days.map((day) => [day, 0]));
  for (const { data } of docs) {
    const sum = "day" in data ? kcal.get(data.day) : undefined;
    if (sum === undefined) continue;
    if (data.kind === "food") kcal.set(data.day, sum + (data.food.per100g.kcal * data.grams) / 100);
    if (data.kind === "drink")
      kcal.set(data.day, sum + drinkKcal(data.volumeMl, data.abv, data.drinkType));
  }
  const goalOn = goalsBy(docs);
  return days.map((day) => ({ day, kcal: kcal.get(day) ?? 0, goal: goalOn(day).goals.kcal }));
};

export const week = (docs: Doc<Data>[], day: string) => {
  const days = kcalOn(docs, weekOf(day));
  const eaten = days.filter((d) => d.kcal > 0);
  const average = eaten.length ? eaten.reduce((sum, d) => sum + d.kcal, 0) / eaten.length : 0;
  return { days, average };
};
