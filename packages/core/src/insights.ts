import { alcoholSummary } from "./alcohol.ts";
import { cycleOn } from "./cycle.ts";
import { shiftDay, type Data } from "./diary.ts";
import type { Panel } from "./day.ts";
import { profileOf, targetKg } from "./goals.ts";
import { habitsOn } from "./habits.ts";
import { formatSleepHours, sleepSummary } from "./health.ts";
import type { Language, translator } from "./i18n.ts";
import { journalOn, moodFaces, moods } from "./journal.ts";
import { screenSummary } from "./screentime.ts";
import { settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { nutrientGaps } from "./summary.ts";
import { unitText } from "./units.ts";
import { weekTrend } from "./weight.ts";

type Translate = ReturnType<typeof translator>;

export type Insight = { title: string; text: string; panel?: Panel };

const arrows = { up: "↑", down: "↓", steady: "→" } as const;

export const healthInsights = (
  t: Translate,
  language: Language,
  docs: Doc<Data>[],
  day: string,
) => {
  const settings = settingsOf(docs);
  const { units } = settings;
  const weight = (kg: number) => unitText(language, units, "weight", kg);

  const gap = nutrientGaps(docs, day)[0];
  const cards: Insight[] = gap
    ? [
        {
          title: t("insight.nutrients", { days: gap.days }),
          text: t("insight.gap", { nutrient: t(`nutrient.${gap.nutrient}`), percent: gap.percent }),
        },
      ]
    : [];

  const trend = weekTrend(docs, day);
  const sleep = sleepSummary(docs, day, 7);
  const alcohol = alcoholSummary(docs, day, settings.weeklyDrinkLimit);
  const screen = screenSummary(docs, day, settings.dailyScreenLimit);
  const streak = habitsOn(docs, day)
    .filter((h) => h.streak > 1)
    .sort((a, b) => b.streak - a.streak)[0];
  const mood = Array.from(
    { length: 7 },
    (_, i) => journalOn(docs, shiftDay(day, -i))?.data.mood,
  ).flatMap((m) => (m ? [m] : []));
  const cycle = cycleOn(docs, day);
  const trends: Insight[] = [
    ...(trend.kg !== undefined
      ? [
          {
            title: t("weight.title"),
            text:
              trend.delta === undefined
                ? weight(trend.kg)
                : `${weight(trend.kg)} · ${trend.delta > 0 ? "+" : trend.delta < 0 ? "−" : "±"}${weight(Math.abs(trend.delta))}`,
            panel: "weight" as const,
          },
        ]
      : []),
    ...(sleep.avgHours !== undefined
      ? [
          {
            title: t("insight.sleep"),
            text: t("insight.average", { value: formatSleepHours(sleep.avgHours) }),
            panel: "health" as const,
          },
        ]
      : []),
    ...(alcohol.week.drinks > 0
      ? [
          {
            title: t("alcohol.title"),
            text: t("insight.alcohol", {
              count: alcohol.week.drinks,
              free: alcohol.week.alcoholFreeDays,
            }),
            panel: "alcohol" as const,
          },
        ]
      : []),
    ...(screen.weekAvg !== undefined
      ? [
          {
            title: t("screen.title"),
            text: `${t("insight.average", { value: formatSleepHours(screen.weekAvg / 60) })}${screen.trend ? ` ${arrows[screen.trend]}` : ""}`,
            panel: "screentime" as const,
          },
        ]
      : []),
    ...(streak
      ? [
          {
            title: t("habit.title"),
            text: t(streak.unit === "days" ? "insight.streakDays" : "insight.streakWeeks", {
              name: streak.habit.name,
              count: streak.streak,
            }),
            panel: "habits" as const,
          },
        ]
      : []),
    ...(mood.length
      ? [
          {
            title: t("insight.mood"),
            text: t("insight.average", {
              value:
                moodFaces[
                  moods[Math.round(mood.reduce((sum, m) => sum + m, 0) / mood.length) - 1] ?? 3
                ],
            }),
            panel: "journal" as const,
          },
        ]
      : []),
    ...(cycle
      ? [
          {
            title: t("cycle.title"),
            text: t("cycle.status", { day: cycle.day, phase: t(`cycle.phase.${cycle.phase}`) }),
            panel: "cycle" as const,
          },
        ]
      : []),
  ];

  const target = targetKg(profileOf(docs));
  const goal =
    target !== undefined && trend.kg !== undefined
      ? {
          title: t("insight.goal", { weight: weight(target) }),
          text:
            Math.abs(trend.kg - target) < 0.1
              ? t("insight.goalReached")
              : t("insight.goalLeft", { weight: weight(Math.abs(trend.kg - target)) }),
          panel: "weight" as const,
        }
      : undefined;

  return { cards, trends, goal };
};
