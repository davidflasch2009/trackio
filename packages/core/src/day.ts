import { cycleOn } from "./cycle.ts";
import { alcoholSummary } from "./alcohol.ts";
import { bloodTests, dueBloodCheck, flagOf, type BloodTest } from "./blood.ts";
import { doneCheckins, dueDay, pendingCheckin } from "./checkin.ts";
import {
  bowelsOn,
  byTime,
  dayOf,
  onDay,
  waterMl,
  type Data,
  type EntryDoc,
  type Food,
} from "./diary.ts";
import { eatenOn, goalsOf, week } from "./goals.ts";
import { habitsOf, type Habit } from "./habits.ts";
import {
  burnedKcal,
  dayHealth,
  energyRing,
  healthOn,
  sickDayGoals,
  sleptHours,
  type Health,
} from "./health.ts";
import type { Language, translator } from "./i18n.ts";
import { openLeftovers } from "./leftovers.ts";
import type { Recipe } from "./recipes.ts";
import { screenSummary } from "./screentime.ts";
import { mealName, settingsOf, type Settings } from "./settings.ts";
import type { Doc } from "./store.ts";
import {
  defaultReminderAt,
  dueSupplements,
  supplementReminders,
  supplementsOf,
  type Supplement,
} from "./supplements.ts";
import { unitText, type Units } from "./units.ts";
import { chart, weekTrend, weighIns } from "./weight.ts";
import type { Sport } from "./workouts.ts";

type Translate = ReturnType<typeof translator>;

export const tabs = [
  [
    "diary",
    "M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15ZM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6M9 10.5h4",
  ],
  [
    "health",
    "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z",
  ],
  [
    "coach",
    "M20 12a8 8 0 0 1-11.6 7.1L4 20l.9-4.4A8 8 0 1 1 20 12ZM8.5 12h.01M12 12h.01M15.5 12h.01",
  ],
  ["workout", "M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"],
  [
    "settings",
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
  ],
] as const;

export type Tab = (typeof tabs)[number][0];

export type MealPanel = { meal: string; back?: MealPanel } & (
  | { step: "list" }
  | { step: "add"; query?: string }
  | { step: "new"; name: string }
  | { step: "describe"; sentence: string }
  | { step: "recipe"; id: string; draft?: Recipe }
  | { step: "amount" | "edit"; food: Food; entry?: EntryDoc<"food"> }
);

export type Panel =
  | "calendar"
  | "friends"
  | { friend: string; name: string; day?: string }
  | "wrapped"
  | "challenges"
  | "ears"
  | "cycle"
  | "profile"
  | "export"
  | "weight"
  | "water"
  | "digestion"
  | "urine"
  | "nutrients"
  | { details: string }
  | "health"
  | "alcohol"
  | "blood"
  | "bloodImport"
  | { blood: string; draft?: BloodTest }
  | { marker: string; test: string }
  | "supplements"
  | { supplement: string; draft?: Supplement }
  | "habits"
  | { habit: string; draft?: Habit }
  | "screentime"
  | "todos"
  | "journal"
  | "checkin"
  | "checkinHistory"
  | "exerciseLibrary"
  | "exercisePicker"
  | "workoutProgress"
  | "workoutTools"
  | { exercise?: string | undefined; back: "exerciseLibrary" | "exercisePicker" }
  | {
      exerciseProgress: string;
      back: "workoutProgress" | "exerciseLibrary" | { workout: string };
    }
  | { workout: string }
  | { activity?: string | undefined; sport?: Sport | undefined; name?: string | undefined }
  | { template?: string | undefined }
  | { plan?: string | undefined }
  | null
  | MealPanel;

export const afterLog = (p: MealPanel): MealPanel | null =>
  p.back?.step === "add" ? { ...p.back, query: "" } : (p.back ?? null);

export const mealTitle = (t: Translate, settings: Settings, p: MealPanel) =>
  p.step === "list" || p.step === "add"
    ? mealName(t, settings, p.meal)
    : p.step === "describe"
      ? t("mealLog.button")
      : p.step === "new"
        ? t("food.new")
        : p.step === "recipe"
          ? t("recipe.edit")
          : p.step === "edit"
            ? t("food.edit")
            : p.food.name;

export const panelDocs = (docs: Doc<Data>[], panel: Panel) => {
  const of = panel && typeof panel === "object" ? panel : undefined;
  return {
    meal: of && "meal" in of ? of : undefined,
    blood:
      of && "blood" in of
        ? (bloodTests(docs).find((doc) => doc.id === of.blood) ??
          (of.draft && { id: of.blood, updatedAt: 0, data: of.draft }))
        : undefined,
    supplement:
      of && "supplement" in of
        ? (supplementsOf(docs).find((doc) => doc.id === of.supplement) ??
          (of.draft && { id: of.supplement, updatedAt: 0, data: of.draft }))
        : undefined,
    habit:
      of && "habit" in of
        ? (habitsOf(docs).find((doc) => doc.id === of.habit) ??
          (of.draft && { id: of.habit, updatedAt: 0, data: of.draft }))
        : undefined,
  };
};

const view = (docs: Doc<Data>[], day: string, now: Date) => {
  const settings = settingsOf(docs);
  const today = dayOf(now);
  const waterEntries = onDay(docs, day, "water");
  const foods = onDay(docs, day, "food");
  const eaten = eatenOn(docs, day);
  const health = healthOn(docs, day);
  const { illness, tip: sleepTip } = dayHealth(docs, day);
  const { goals: baseGoals, profile } = goalsOf(docs, day);
  const goals = sickDayGoals(baseGoals, illness);
  const burned = burnedKcal(docs, day);
  const lastBlood = bloodTests(docs).find(({ data }) => data.day <= day);
  const cycle = cycleOn(docs, day);
  const reminderAt = settings.supplementReminderAt ?? defaultReminderAt;
  return {
    settings,
    today,
    waterEntries,
    water: waterMl(waterEntries),
    foods,
    eaten,
    planned: day > today,
    alcohol: alcoholSummary(docs, day, settings.weeklyDrinkLimit),
    screenTime: screenSummary(docs, day, settings.dailyScreenLimit),
    cycle,
    showCycle: profile.sex !== "male" || !!cycle,
    weight: weekTrend(docs, day),
    trend: chart(weighIns(docs), day, 7, settings.units),
    bowels: bowelsOn(docs, day),
    lastUrine: byTime(onDay(docs, day, "urine")).at(-1)?.data,
    lastBlood,
    flagged: lastBlood?.data.results.filter((r) => flagOf(r)).length,
    dueBlood: dueBloodCheck(docs, day),
    health,
    illness,
    sleepTip,
    supplements: dueSupplements(docs, day),
    reminderAt,
    suppReminders:
      day === today ? supplementReminders(docs, day, now.getTime(), reminderAt) : undefined,
    leftovers: openLeftovers(docs, day),
    goals,
    profile,
    week: week(docs, day),
    burned,
    ring: energyRing(goals.kcal + burned, eaten.kcal, illness),
    due: dueDay(now, settings.checkinDay),
    pending: day === today ? pendingCheckin(docs, now, settings.checkinDay) : undefined,
    lastCheckin: doneCheckins(docs).at(-1),
  };
};

export const dayView = (() => {
  let last:
    | { docs: Doc<Data>[]; day: string; now: number; view: ReturnType<typeof view> }
    | undefined;
  return (docs: Doc<Data>[], day: string, now: Date) => {
    if (last?.docs !== docs || last.day !== day || last.now !== now.getTime())
      last = { docs, day, now: now.getTime(), view: view(docs, day, now) };
    return last.view;
  };
})();

export const cycleLine = (t: Translate, cycle: ReturnType<typeof cycleOn>) =>
  cycle
    ? t("cycle.status", { day: cycle.day, phase: t(`cycle.phase.${cycle.phase}`) })
    : t("cycle.none");

export const healthLine = (t: Translate, language: Language, units: Units, health: Health) => {
  const slept = health.sleepHours ?? sleptHours(health);
  return [
    slept !== undefined && t("health.slept", { hours: Math.round(slept * 10) / 10 }),
    health.steps !== undefined && t("health.stepCount", { steps: health.steps }),
    health.status && t(`health.${health.status}`),
    health.feverC !== undefined && unitText(language, units, "temperature", health.feverC),
    health.vomiting?.length && t("sick.vomitingCount", { count: health.vomiting.length }),
    health.diarrhea && t("sick.diarrheaCount", { count: health.diarrhea }),
  ].filter(Boolean);
};
