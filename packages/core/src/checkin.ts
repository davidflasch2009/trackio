import { dayOf, shiftDay, type Data } from "./diary.ts";
import { ratings } from "./health.ts";
import type { Doc } from "./store.ts";

export const scales = [
  "energy",
  "stress",
  "mood",
  "cravings",
  "sleep",
  "digestion",
  "weight",
  "routine",
] as const;
export const plans = ["workouts", "appointments", "travel", "meals", "busy", "window"] as const;

export type CheckIn = {
  kind: "checkin";
  day: string;
  status: "open" | "done" | "skipped";
  scales: { [S in (typeof scales)[number]]?: number | undefined };
  plan: { [P in (typeof plans)[number]]?: string | undefined };
};

export const checkinId = (day: string) => `checkin:${day}`;
const fromHour = 17;

export const dueDay = (now: Date, weekday: number) => {
  const today = dayOf(now);
  const back = (now.getDay() - weekday + 7) % 7;
  const due = shiftDay(today, back === 0 && now.getHours() < fromHour ? -7 : -back);
  return due;
};

export const checkinsOf = (docs: Doc<Data>[]) =>
  docs
    .flatMap(({ data }) => (data.kind === "checkin" ? [data] : []))
    .sort((a, b) => a.day.localeCompare(b.day));

export const checkinOn = (docs: Doc<Data>[], day: string): CheckIn =>
  checkinsOf(docs).find((c) => c.day === day) ?? {
    kind: "checkin",
    day,
    status: "open",
    scales: {},
    plan: {},
  };

export const pendingCheckin = (docs: Doc<Data>[], now: Date, weekday: number) => {
  const day = dueDay(now, weekday);
  return checkinOn(docs, day).status === "open" ? day : undefined;
};

export const scaleHistory = (docs: Doc<Data>[], scale: (typeof scales)[number]) => {
  const points = checkinsOf(docs).flatMap((c) => {
    const value = c.scales[scale];
    return c.status === "done" && value !== undefined ? [{ day: c.day, value }] : [];
  });
  return points.map(({ day, value }, i) => ({
    day,
    value,
    x: points.length > 1 ? i / (points.length - 1) : 0.5,
    y: (value - 1) / (ratings.length - 1),
  }));
};
