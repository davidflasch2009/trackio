import type { Nudges } from "./nudges.ts";
import type { Data, EntryDoc } from "./diary.ts";
import type { TrackerConnection } from "./healthImport.ts";
import type { Key } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { extras, type Extra } from "./nutrients.ts";
import { accents } from "./theme.ts";
import { metric, type Units } from "./units.ts";
import type { WeatherLocation } from "./weather.ts";

export type Theme = "auto" | "light" | "dark";
export const workoutFinales = ["off", "wave", "fight"] as const;
export type WorkoutFinale = (typeof workoutFinales)[number];
export type Settings = {
  kind: "settings";
  theme: Theme;
  accent: string;
  nutrients: Extra[];
  units: Units;
  meals: Meal[];
  urineCheck: boolean;
  checkinDay: number;
  workoutFinale?: WorkoutFinale | undefined;
  weatherLocation?: WeatherLocation | undefined;
  supplementReminderAt?: string | undefined;
  weeklyDrinkLimit?: number | undefined;
  dailyScreenLimit?: number | undefined;
  cycleCoach?: boolean | undefined;
  journalCoach?: false | undefined;
  nudges?: Nudges | undefined;
  tracker?: TrackerConnection | undefined;
};
export type Meal = { id: string; name?: string; removed?: boolean };

const builtIn = ["breakfast", "lunch", "dinner", "snacks"] as const;

export const settingsId = "settings";

const hiddenOf = (saved: object | undefined) => {
  const hidden = saved && "hidden" in saved && Array.isArray(saved.hidden) ? saved.hidden : [];
  return hidden.length ? extras.filter((n) => !hidden.includes(n)) : [];
};

export const settingsOf = (docs: Doc<Data>[]): Settings => {
  const saved = docs.map((doc) => doc.data).find((data) => data.kind === "settings");
  return {
    kind: "settings",
    theme: "auto",
    accent: accents[0],
    nutrients: hiddenOf(saved),
    meals: builtIn.map((id) => ({ id })),
    urineCheck: false,
    checkinDay: 0,
    ...saved,
    units: { ...metric, ...saved?.units },
  };
};

export const workoutFinaleOf = ({
  workoutFinale,
}: Pick<Settings, "workoutFinale">): WorkoutFinale =>
  workoutFinale && workoutFinales.includes(workoutFinale) ? workoutFinale : "off";

export const shownExtras = ({ nutrients }: Settings) => extras.filter((n) => nutrients.includes(n));

export const toggleNutrient = ({ nutrients }: Settings, n: Extra) =>
  nutrients.includes(n) ? nutrients.filter((m) => m !== n) : [...nutrients, n];

export const schemeOf = (theme: Theme, systemDark: boolean) =>
  theme === "auto" ? (systemDark ? "dark" : "light") : theme;

export const mealsOn = ({ meals }: Settings, foods: EntryDoc<"food">[]) => {
  const used = new Set(foods.map((doc) => doc.data.meal));
  return [
    ...meals.filter((m) => !m.removed || used.has(m.id)).map((m) => m.id),
    ...[...used].filter((id) => !meals.some((m) => m.id === id)),
  ];
};

export const mealName = (t: (key: Key) => string, { meals }: Settings, id: string) => {
  const name = meals.find((m) => m.id === id)?.name;
  const known = builtIn.find((b) => b === id);
  return name || t(known ? `meal.${known}` : "meals.new");
};

export const moveMeal = (meals: Meal[], from: number, to: number) => {
  const shown = meals.filter((m) => !m.removed);
  shown.splice(to, 0, ...shown.splice(from, 1));
  let next = 0;
  return meals.map((m) => (m.removed ? m : shown[next++]!));
};

export const patchMeal = (meals: Meal[], id: string, patch: Partial<Meal>) =>
  meals.map((m) => (m.id === id ? { ...m, ...patch } : m));
