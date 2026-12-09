import { drinkKcalOn } from "./alcohol.ts";
import { onDay, total, weekOf, type Data } from "./diary.ts";
import type { Doc, Store } from "./store.ts";
import type { Dimension } from "./units.ts";
import { latestWeight } from "./weight.ts";

export const sexes = ["female", "male"] as const;
export const activities = ["low", "light", "medium", "high"] as const;
export const aims = ["lose", "keep", "gain"] as const;
export const diets = ["omnivore", "vegetarian", "vegan"] as const;
export const patterns = ["meals", "fasting", "omad"] as const;
export const about = ["allergies", "dislikes", "deficiencies", "routine"] as const;
export const targets = ["kcal", "protein", "carbs", "fat", "waterMl"] as const;
export const experiences = ["beginner", "intermediate", "returning"] as const;
export const trainingFocuses = ["hypertrophy", "strength", "endurance", "team"] as const;
export const trainingPlaces = ["gym", "homeGym", "bodyweight", "outdoor"] as const;
export const trainingDays = [1, 2, 3, 4, 5, 6, 7] as const;
export const sessionMinutes = [30, 45, 60, 90] as const;
export const splits = ["fullBody", "upperLower", "pushPullLegs", "bodyPart"] as const;
export const trainingNotes = ["injuries", "weakSpots", "avoid"] as const;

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

export const goalsOf = (docs: Doc<Data>[], day: string) => {
  const profile = profileOf(docs);
  const personal = suggest(profile, latestWeight(docs, day)?.kg, day);
  const suggested = personal ?? fallback;
  const goals = { ...suggested };
  const chosen = { ...profile.targets };
  for (const key of targets) goals[key] = profile.targets[key] ?? goals[key];
  for (const { data } of overridesFrom(docs, day))
    if (data.from <= day) {
      goals[data.target] = data.value;
      if (!data.until) chosen[data.target] = data.value;
    }
  return { profile, suggested, goals, chosen, personal: !!personal };
};

export const kcalOn = (docs: Doc<Data>[], day: string) => ({
  day,
  kcal: total(onDay(docs, day, "food")).kcal + drinkKcalOn(docs, day),
  goal: goalsOf(docs, day).goals.kcal,
});

export const week = (docs: Doc<Data>[], day: string) => {
  const days = weekOf(day).map((d) => kcalOn(docs, d));
  const eaten = days.filter((d) => d.kcal > 0);
  const average = eaten.length ? eaten.reduce((sum, d) => sum + d.kcal, 0) / eaten.length : 0;
  return { days, average };
};
