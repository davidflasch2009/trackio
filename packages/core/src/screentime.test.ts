import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import {
  dayWindowMs,
  eyeBreakEveryMin,
  eyeBreakSeconds,
  formatClock,
  formatScreenTime,
  longScrollMinutes,
  screenMinutes,
  screenSuggestions,
  screenSummary,
  screenTimeId,
  sessionBreakNotices,
  sessionState,
  withImportedScreenTime,
} from "./screentime.ts";
import type { Doc } from "./store.ts";

const doc = (data: Data, id = "id"): Doc<Data> => ({ id, updatedAt: 1, data });

test("screenMinutes sums manual and session entries without double-counting imported device time", () => {
  expect(screenMinutes({})).toBe(0);
  expect(
    screenMinutes({
      entries: [
        { minutes: 25, source: "session", breaks: 1 },
        { minutes: 15, source: "manual" },
      ],
    }),
  ).toBe(40);
  expect(
    screenMinutes({
      entries: [{ minutes: 25, source: "session" }],
      importedMinutes: 90,
    }),
  ).toBe(90);
  expect(
    screenMinutes({
      entries: [{ minutes: 100, source: "manual" }],
      importedMinutes: 90,
    }),
  ).toBe(100);
});

test("formatScreenTime and formatClock format durations cleanly", () => {
  expect(formatScreenTime(0)).toBe("0 min");
  expect(formatScreenTime(45)).toBe("45 min");
  expect(formatScreenTime(60)).toBe("1 h");
  expect(formatScreenTime(95)).toBe("1 h 35");
  expect(formatClock(0)).toBe("00:00");
  expect(formatClock(125)).toBe("02:05");
  expect(formatClock(3665)).toBe("1:01:05");
});

test("screenSummary computes 7-day average, trend, and daily limit status", () => {
  const day = "2026-12-13";
  const docs: Doc<Data>[] = [
    doc(
      { kind: "screentime", day: "2026-12-05", entries: [{ minutes: 180, source: "manual" }] },
      screenTimeId("2026-12-05"),
    ),
    doc(
      { kind: "screentime", day: "2026-12-06", entries: [{ minutes: 160, source: "manual" }] },
      screenTimeId("2026-12-06"),
    ),
    doc(
      { kind: "screentime", day: "2026-12-11", entries: [{ minutes: 90, source: "manual" }] },
      screenTimeId("2026-12-11"),
    ),
    doc(
      {
        kind: "screentime",
        day,
        entries: [
          { minutes: 60, source: "session", breaks: 3 },
          { minutes: 70, source: "manual" },
        ],
      },
      screenTimeId(day),
    ),
  ];
  const info = screenSummary(docs, day, 120);
  expect(info.today.minutes).toBe(130);
  expect(info.today.breaks).toBe(3);
  expect(info.days).toHaveLength(7);
  expect(info.days.at(-1)).toEqual({ day, minutes: 130 });
  expect(info.weekAvg).toBe(110);
  expect(info.prevWeekAvg).toBe(170);
  expect(info.trend).toBe("down");
  expect(info.limitReached).toBe(true);
  expect(info.daysWithinLimit).toBe(1);
  expect(info.loggedDays).toBe(2);
});

test("sessionState tracks 20-20-20 eye breaks and long scrolling", () => {
  const start = 1_000_000;
  const early = sessionState({ startedAt: start, breaksDone: 0 }, start + 5 * 60_000);
  expect(early.elapsedMin).toBe(5);
  expect(early.breakNeeded).toBe(false);
  expect(early.nextBreakInSec).toBe(15 * 60);
  expect(early.runningLong).toBe(false);

  const due = sessionState({ startedAt: start, breaksDone: 0 }, start + eyeBreakEveryMin * 60_000);
  expect(due.breakNeeded).toBe(true);
  expect(due.breaksDue).toBe(1);

  const breakAt = start + eyeBreakEveryMin * 60_000;
  const active = sessionState(
    { startedAt: start, breaksDone: 0, breakStartedAt: breakAt },
    breakAt + 8_000,
  );
  expect(active.breakActive).toBe(true);
  expect(active.breakLeftSec).toBe(eyeBreakSeconds - 8);
  expect(active.breakNeeded).toBe(false);

  const done = sessionState(
    { startedAt: start, breaksDone: 0, breakStartedAt: breakAt },
    breakAt + eyeBreakSeconds * 1000,
  );
  expect(done.breakActive).toBe(false);
  expect(done.breakDone).toBe(true);

  const long = sessionState(
    { startedAt: start, breaksDone: 1 },
    start + longScrollMinutes * 60_000,
  );
  expect(long.runningLong).toBe(true);
  expect(long.breakNeeded).toBe(true);
});

test("sessionBreakNotices schedules only future 20-minute reminders", () => {
  const start = 1_000_000;
  const notices = sessionBreakNotices(start, start + 25 * 60_000, "Eye break", "Look away", 4);
  expect(notices.map((n) => n.id)).toEqual([
    "trackio-screen-2",
    "trackio-screen-3",
    "trackio-screen-4",
  ]);
  expect(notices[0]?.at).toBe(start + 40 * 60_000);
});

test("screenSuggestions prioritizes unfinished build habits before general alternatives", () => {
  const day = "2026-12-13";
  const docs: Doc<Data>[] = [
    doc(
      { kind: "habit", name: "Read 10 pages", goal: "build", perWeek: 7, from: "2026-12-01" },
      "habit:1",
    ),
    doc(
      { kind: "habit", name: "Meditate", goal: "build", perWeek: 7, from: "2026-12-01" },
      "habit:2",
    ),
    doc({ kind: "habitDay", habit: "habit:2", day, count: 1 }, "habitDay:habit:2:2026-12-13"),
    doc(
      { kind: "habit", name: "No soda", goal: "quit", perWeek: 0, from: "2026-12-01" },
      "habit:3",
    ),
  ];
  expect(screenSuggestions(docs, day)).toEqual([
    { kind: "habit", id: "habit:1", name: "Read 10 pages" },
    { kind: "water" },
    { kind: "walk" },
    { kind: "stretch" },
  ]);
});

test("dayWindowMs bounds local days to now and skips future days", () => {
  const midday = new Date("2026-12-13T12:30:00").getTime();
  const todayWindow = dayWindowMs("2026-12-13", midday);
  expect(todayWindow).toEqual({
    startMs: new Date("2026-12-13T00:00:00").getTime(),
    endMs: midday,
  });
  const pastWindow = dayWindowMs("2026-12-12", midday);
  expect(pastWindow).toEqual({
    startMs: new Date("2026-12-12T00:00:00").getTime(),
    endMs: new Date("2026-12-13T00:00:00").getTime(),
  });
  expect(dayWindowMs("2026-12-14", midday)).toBeNull();
});

test("withImportedScreenTime updates only when imported minutes change", () => {
  const base = { kind: "screentime" as const, day: "2026-12-13" };
  expect(withImportedScreenTime(base, 0)).toBeNull();
  const updated = withImportedScreenTime(base, 74.6);
  expect(updated).toEqual({ kind: "screentime", day: "2026-12-13", importedMinutes: 75 });
  expect(withImportedScreenTime(updated!, 75)).toBeNull();
});
