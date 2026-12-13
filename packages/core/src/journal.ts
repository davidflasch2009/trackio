import { cycleOn } from "./cycle.ts";
import { clockOf, dayOf, onDay, shiftDay, waterMl, type Data } from "./diary.ts";
import type { Panel } from "./day.ts";
import { profileOf } from "./goals.ts";
import { habitsOn } from "./habits.ts";
import { formatSleepHours, healthOn, sleepDuration } from "./health.ts";
import { dayFormat, type Language, type translator } from "./i18n.ts";
import { screenSummary } from "./screentime.ts";
import { mealName, mealsOn, settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { dueSupplements } from "./supplements.ts";
import { todosOf } from "./todos.ts";
import { unitNumber, unitText } from "./units.ts";
import { weatherOn } from "./weather.ts";
import { workoutsOn } from "./workouts.ts";

export const moods = [1, 2, 3, 4, 5] as const;
export const moodFaces = { 1: "😣", 2: "😕", 3: "😐", 4: "🙂", 5: "😄" } as const;

export type Journal = {
  kind: "journal";
  day: string;
  text?: string | undefined;
  mood?: (typeof moods)[number] | undefined;
  intro?: string | undefined;
  media?: Media[] | undefined;
};

export const mediaKinds = ["image", "video", "audio"] as const;
export type Media = {
  id: string;
  kind: (typeof mediaKinds)[number];
  mime: string;
  at: number;
  seconds?: number | undefined;
};

export const maxMediaBytes = 50 * 1024 * 1024;

export const mediaKindOf = (mime: string) => mediaKinds.find((kind) => mime.startsWith(`${kind}/`));

export const withMedia = (entry: Journal | undefined, day: string, media: Media): Journal => ({
  kind: "journal",
  day,
  ...entry,
  media: [...(entry?.media ?? []), media],
});

export const withoutMedia = (entry: Journal, id: string): Journal => {
  const media = entry.media?.filter((item) => item.id !== id);
  return { ...entry, media: media?.length ? media : undefined };
};

export const journalId = (day: string) => `journal:${day}`;

export const journalOn = (docs: Doc<Data>[], day: string) =>
  docs.find((doc): doc is Doc<Journal> => doc.id === journalId(day) && doc.data.kind === "journal");

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00Z`) - Date.parse(`${from}T12:00Z`)) / 86_400_000);

export const dayOnEarth = (birthday: string | undefined, day: string) =>
  birthday && birthday <= day ? daysBetween(birthday, day) + 1 : undefined;

export const lateAfterDays = 7;

export const editedLate = (doc: Doc<Journal> | undefined) =>
  doc && dayOf(new Date(doc.updatedAt)) > shiftDay(doc.data.day, lateAfterDays)
    ? doc.updatedAt
    : undefined;

const birthdayPattern =
  /^(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\.(\d{1,2})\.(\d{4})|(\d{1,2})\/(\d{1,2})\/(\d{4}))$/;

export const parseBirthday = (text: string, today: string) => {
  const m = birthdayPattern.exec(text.trim());
  if (!m) return undefined;
  const [year, month, date] = m[1]
    ? [m[1], m[2], m[3]]
    : m[6]
      ? [m[6], m[5], m[4]]
      : [m[9], m[7], m[8]];
  const day = `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
  const valid = dayOf(new Date(`${day}T00:00`)) === day && day <= today && day >= "1900-01-01";
  return valid ? day : undefined;
};

export const birthdayText = (language: Language, day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return language === "de" ? `${date}.${month}.${year}` : `${month}/${date}/${year}`;
};

export type Moment = {
  time?: string | undefined;
  text: string;
  detail?: string | undefined;
  panel?: Panel;
};

type Translate = ReturnType<typeof translator>;

const openers = [
  { key: "journal.open.round", needs: ["day", "round"] },
  { key: "journal.dayWake", needs: ["day", "wake"] },
  { key: "journal.open.lifeBegan", needs: ["day", "wake"] },
  { key: "journal.open.planet", needs: ["day", "wake"] },
  { key: "journal.open.alarm", needs: ["day", "wake"] },
  { key: "journal.open.sleptWake", needs: ["sleep", "wake"] },
  { key: "journal.day", needs: ["day"] },
  { key: "journal.open.morning", needs: ["wake"] },
  { key: "journal.open.outside", needs: ["weather", "wake"] },
  { key: "journal.open.place", needs: ["place"] },
  { key: "journal.open.plain", needs: [] },
] as const;

const duration = (minutes: number) =>
  minutes < 60 ? `${Math.round(minutes)} min` : formatSleepHours(minutes / 60);

export const dayStory = (t: Translate, language: Language, docs: Doc<Data>[], day: string) => {
  const settings = settingsOf(docs);
  const { units } = settings;
  const health = healthOn(docs, day);
  const slept = sleepDuration(health);
  const number = dayOnEarth(profileOf(docs).birthday, day);
  const weather = weatherOn(docs, day);
  const plainNumber = (n: number) => new Intl.NumberFormat(language).format(n);
  const degrees = (c: number) =>
    unitNumber(language, units, "temperature", c, { maximumFractionDigits: 0 });
  const weekday = dayFormat(language, { weekday: "long" })(day);
  const has = {
    day: number !== undefined,
    wake: !!health.wake,
    sleep: slept !== undefined,
    weather: !!weather,
    place: !!weather?.location,
    round: number !== undefined && number % 1000 === 0,
  };
  const fitting = openers.filter(({ needs }) => needs.every((need) => has[need]));
  const opener = has.round ? openers[0] : fitting[daysBetween("1970-01-01", day) % fitting.length];
  const uses = (need: keyof typeof has) => opener?.needs.some((n) => n === need);
  const vars = {
    day: number ?? 0,
    time: health.wake ?? "",
    hours: slept === undefined ? "" : formatSleepHours(slept),
    weekday,
    place: weather?.location?.split(",")[0] ?? "",
    condition: weather ? t(`weather.cond.${weather.condition}`) : "",
    low: weather ? degrees(weather.lowC) : "",
    high: weather ? degrees(weather.highC) : "",
    unit: units.temperature,
  };
  const opening = [
    opener && t(opener.key, vars),
    health.wake && !uses("wake") && t("journal.wake", vars),
    slept !== undefined && !uses("sleep") && t("journal.slept", vars),
    weather &&
      !uses("weather") &&
      !uses("place") &&
      t(weather.location ? "journal.weatherIn" : "journal.weather", vars),
  ]
    .filter(Boolean)
    .join(" ");

  const bed = healthOn(docs, shiftDay(day, 1)).bed;
  const doneOn = todosOf(docs).done.filter(
    ({ data }) => data.doneAt !== undefined && dayOf(new Date(data.doneAt)) === day,
  );
  const timed: Moment[] = [
    ...(health.wake
      ? [
          {
            time: health.wake,
            text: t("journal.woke"),
            detail: slept === undefined ? undefined : formatSleepHours(slept),
            panel: "health" as const,
          },
        ]
      : []),
    ...onDay(docs, day, "weight").map(({ data }) => ({
      time: data.time,
      text: t("journal.weighed", { weight: unitText(language, units, "weight", data.kg) }),
      panel: "weight" as const,
    })),
    ...workoutsOn(docs, day).map(({ id, data }) => {
      const seconds =
        data.durationSec ?? (data.endedAt ? (data.endedAt - data.startedAt) / 1000 : undefined);
      return {
        time: clockOf(new Date(data.startedAt)),
        text: data.name,
        detail: seconds ? duration(seconds / 60) : undefined,
        panel: { workout: id },
      };
    }),
    ...onDay(docs, day, "bowel").map(({ data }) => ({
      time: data.time,
      text: t("bowel.title"),
      detail: t(`bowel.${data.consistency}`),
      panel: "digestion" as const,
    })),
    ...docs.flatMap(({ data }) =>
      data.kind === "drink" && data.day === day
        ? [
            {
              time: data.time,
              text: data.name,
              detail: `${unitText(language, units, "volume", data.volumeMl)} · ${plainNumber(data.abv)} %`,
              panel: "alcohol" as const,
            },
          ]
        : [],
    ),
    ...doneOn.map(({ data }) => ({
      time: clockOf(new Date(data.doneAt ?? 0)),
      text: data.title,
      detail: t("journal.done"),
      panel: "todos" as const,
    })),
  ];
  const moments = [
    ...timed.sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99")),
    ...(bed ? [{ time: bed, text: t("journal.bed") }] : []),
  ];

  const foods = onDay(docs, day, "food");
  const meals = mealsOn(settings, foods).flatMap((meal) => {
    const eaten = foods.filter(({ data }) => data.meal === meal);
    if (!eaten.length) return [];
    const kcal = eaten.reduce(
      (sum, { data }) => sum + (data.food.per100g.kcal * data.grams) / 100,
      0,
    );
    return [
      {
        text: mealName(t, settings, meal),
        detail: `${eaten.map(({ data }) => data.food.name).join(", ")} · ${unitText(language, units, "energy", kcal)}`,
        panel: { meal, step: "list" as const },
      },
    ];
  });

  const water = waterMl(onDay(docs, day, "water"));
  const supplements = dueSupplements(docs, day);
  const habits = habitsOn(docs, day).filter((h) => h.habit.goal === "build" && h.today > 0);
  const screen = screenSummary(docs, day).today.minutes;
  const cycle = cycleOn(docs, day);
  const facts: Moment[] = [
    ...(water
      ? [{ text: unitText(language, units, "volume", water), panel: "water" as const }]
      : []),
    ...(health.steps !== undefined
      ? [{ text: t("health.stepCount", { steps: health.steps }), panel: "health" as const }]
      : []),
    ...(supplements.length
      ? [
          {
            text: t("supp.taken", {
              taken: supplements.filter((s) => s.taken).length,
              count: supplements.length,
            }),
            panel: "supplements" as const,
          },
        ]
      : []),
    ...(habits.length
      ? [{ text: habits.map((h) => h.habit.name).join(", "), panel: "habits" as const }]
      : []),
    ...(screen
      ? [
          {
            text: `${t("screen.title")} ${duration(screen)}`,
            panel: "screentime" as const,
          },
        ]
      : []),
    ...(health.status ? [{ text: t(`health.${health.status}`), panel: "health" as const }] : []),
    ...(health.symptoms ? [{ text: health.symptoms, panel: "health" as const }] : []),
    ...(cycle
      ? [
          {
            text: t("cycle.status", { day: cycle.day, phase: t(`cycle.phase.${cycle.phase}`) }),
            panel: "cycle" as const,
          },
        ]
      : []),
  ];
  return { opening, moments, meals, facts };
};

export const yearAgo = (day: string) => {
  const date = new Date(`${day}T00:00`);
  date.setFullYear(date.getFullYear() - 1);
  return dayOf(
    date.getDate() === Number(day.slice(8)) ? date : new Date(date.getFullYear(), 1, 28),
  );
};

export const journalLine = (t: Translate, docs: Doc<Data>[], day: string) => {
  const entry = journalOn(docs, day)?.data;
  const number = dayOnEarth(profileOf(docs).birthday, day);
  const wake = healthOn(docs, day).wake;
  const parts = [
    entry?.mood && moodFaces[entry.mood],
    number !== undefined && t("journal.short", { day: number }),
    wake && t("journal.wokeAt", { time: wake }),
    entry?.text?.trim().split("\n")[0],
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : t("journal.write");
};
