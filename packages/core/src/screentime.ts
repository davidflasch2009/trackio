import { shiftDay, type Data } from "./diary.ts";
import { habitsOn } from "./habits.ts";
import type { Scheduled } from "./notify.ts";
import type { Doc } from "./store.ts";

export type ScreenSource = "manual" | "session";

export type ScreenEntry = {
  minutes: number;
  time?: string | undefined;
  source: ScreenSource;
  breaks?: number | undefined;
};

export type ScreenTime = {
  kind: "screentime";
  day: string;
  entries?: ScreenEntry[] | undefined;
  importedMinutes?: number | undefined;
};

export type ScreenSession = {
  startedAt: number;
  breaksDone: number;
  breakStartedAt?: number | undefined;
};

export const screenTimeId = (day: string) => `screentime:${day}`;

export const screenPresets = [15, 30, 60, 120] as const;
export const screenLimitPresets = [60, 120, 180, 240] as const;

export const eyeBreakEveryMin = 20;
export const eyeBreakSeconds = 20;
export const longScrollMinutes = 40;

export const screenTimeOn = (docs: Doc<Data>[], day: string): ScreenTime =>
  docs
    .map((doc) => doc.data)
    .find((data): data is ScreenTime => data.kind === "screentime" && data.day === day) ?? {
    kind: "screentime",
    day,
  };

export const screenMinutes = ({
  entries = [],
  importedMinutes,
}: Pick<ScreenTime, "entries" | "importedMinutes">) => {
  const logged = entries.reduce((sum, entry) => sum + Math.max(0, Math.round(entry.minutes)), 0);
  return Math.max(Math.max(0, Math.round(importedMinutes ?? 0)), logged);
};

export const dayWindowMs = (day: string, nowMs: number) => {
  const start = new Date(`${day}T00:00:00`).getTime();
  if (!Number.isFinite(start) || start >= nowMs) return null;
  const next = new Date(`${shiftDay(day, 1)}T00:00:00`).getTime();
  const end = Math.min(next, nowMs);
  return end > start ? { startMs: start, endMs: end } : null;
};

export const withImportedScreenTime = (current: ScreenTime, minutes: number): ScreenTime | null => {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded === 0 && current.importedMinutes === undefined) return null;
  if (current.importedMinutes === rounded) return null;
  return { ...current, importedMinutes: rounded };
};

export const formatScreenTime = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const formatClock = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

export type ScreenSummary = {
  today: {
    minutes: number;
    entries: ScreenEntry[];
    importedMinutes?: number | undefined;
    breaks: number;
  };
  days: { day: string; minutes: number }[];
  weekAvg?: number | undefined;
  prevWeekAvg?: number | undefined;
  trend?: "up" | "down" | "steady" | undefined;
  dailyLimit?: number | undefined;
  limitReached: boolean;
  daysWithinLimit: number;
  loggedDays: number;
};

const avgOf = (values: number[]) =>
  values.length > 0 ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : undefined;

export const screenSummary = (
  docs: Doc<Data>[],
  day: string,
  dailyLimit?: number,
): ScreenSummary => {
  const byDay = new Map<string, ScreenTime>();
  for (const { data } of docs) {
    if (data.kind === "screentime") byDay.set(data.day, data);
  }
  const todayDoc = byDay.get(day);
  const todayEntries = todayDoc?.entries ?? [];
  const todayMinutes = todayDoc ? screenMinutes(todayDoc) : 0;
  const todayBreaks = todayEntries.reduce((sum, e) => sum + (e.breaks ?? 0), 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDay(day, i - 6);
    const entry = byDay.get(d);
    return { day: d, minutes: entry ? screenMinutes(entry) : 0 };
  });
  const prevDays = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDay(day, i - 13);
    const entry = byDay.get(d);
    return entry ? screenMinutes(entry) : 0;
  });

  const logged = days.filter((d) => d.minutes > 0).map((d) => d.minutes);
  const prevLogged = prevDays.filter((m) => m > 0);
  const weekAvg = avgOf(logged);
  const prevWeekAvg = avgOf(prevLogged);

  const trend =
    weekAvg === undefined || prevWeekAvg === undefined
      ? undefined
      : Math.abs(weekAvg - prevWeekAvg) < 10
        ? "steady"
        : weekAvg > prevWeekAvg
          ? "up"
          : "down";

  const limit = dailyLimit !== undefined && dailyLimit > 0 ? Math.round(dailyLimit) : undefined;
  return {
    today: {
      minutes: todayMinutes,
      entries: todayEntries,
      ...(todayDoc?.importedMinutes !== undefined && { importedMinutes: todayDoc.importedMinutes }),
      breaks: todayBreaks,
    },
    days,
    ...(weekAvg !== undefined && { weekAvg }),
    ...(prevWeekAvg !== undefined && { prevWeekAvg }),
    ...(trend && { trend }),
    ...(limit !== undefined && { dailyLimit: limit }),
    limitReached: limit !== undefined && todayMinutes >= limit,
    daysWithinLimit: limit !== undefined ? logged.filter((m) => m <= limit).length : 0,
    loggedDays: logged.length,
  };
};

export const sessionState = (session: ScreenSession, nowMs: number) => {
  const elapsedSec = Math.max(0, Math.floor((nowMs - session.startedAt) / 1000));
  const elapsedMin = Math.floor(elapsedSec / 60);
  const breaksDue = Math.floor(elapsedMin / eyeBreakEveryMin);
  const breakLeftSec =
    session.breakStartedAt !== undefined
      ? Math.max(0, eyeBreakSeconds - Math.floor((nowMs - session.breakStartedAt) / 1000))
      : 0;
  const breakActive = session.breakStartedAt !== undefined && breakLeftSec > 0;
  const breakDone = session.breakStartedAt !== undefined && breakLeftSec === 0;
  const nextBreakInSec = Math.max(0, (session.breaksDone + 1) * eyeBreakEveryMin * 60 - elapsedSec);
  return {
    elapsedSec,
    elapsedMin,
    breaksDue,
    breakActive,
    breakDone,
    breakLeftSec,
    breakNeeded: breaksDue > session.breaksDone && !breakActive && !breakDone,
    nextBreakInSec,
    runningLong: elapsedMin >= longScrollMinutes,
  };
};

export const sessionBreakNotices = (
  startedAt: number,
  nowMs: number,
  title: string,
  body: string,
  count = 6,
): Scheduled[] => {
  const notices: Scheduled[] = [];
  for (let i = 1; i <= count; i++) {
    const at = startedAt + i * eyeBreakEveryMin * 60_000;
    if (at > nowMs) notices.push({ id: `trackio-screen-${i}`, at, title, body });
  }
  return notices;
};

export type ScreenSuggestion =
  | { kind: "habit"; id: string; name: string }
  | { kind: "water" }
  | { kind: "walk" }
  | { kind: "stretch" };

export const screenSuggestions = (docs: Doc<Data>[], day: string): ScreenSuggestion[] => {
  const openHabits = habitsOn(docs, day)
    .filter(({ habit, today }) => habit.goal === "build" && today === 0)
    .slice(0, 2)
    .map(({ id, habit }): ScreenSuggestion => ({ kind: "habit", id, name: habit.name }));
  return [...openHabits, { kind: "water" }, { kind: "walk" }, { kind: "stretch" }];
};
