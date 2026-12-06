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

export const answered = (c: CheckIn) =>
  [...Object.values(c.scales), ...Object.values(c.plan)].some((v) => v !== undefined && v !== "");

export const pendingCheckin = (docs: Doc<Data>[], now: Date, weekday: number) => {
  const day = dueDay(now, weekday);
  const tracked = docs.some(
    ({ data }) => data.kind !== "checkin" && "day" in data && data.day < day,
  );
  return tracked && checkinOn(docs, day).status === "open" ? day : undefined;
};

export const doneCheckins = (docs: Doc<Data>[]) =>
  checkinsOf(docs).filter((c) => c.status === "done");

const level = (value: number) => (value - 1) / (ratings.length - 1);
const dayNumber = (day: string) => Date.parse(`${day}T00:00Z`) / 86_400_000;

export const scaleHistory = (docs: Doc<Data>[], scale: (typeof scales)[number]) => {
  const done = doneCheckins(docs);
  const first = dayNumber(done[0]?.day ?? "");
  const span = dayNumber(done.at(-1)?.day ?? "") - first;
  return done.flatMap((c) => {
    const value = c.scales[scale];
    return value === undefined
      ? []
      : [{ day: c.day, value, x: span ? (dayNumber(c.day) - first) / span : 0.5, y: level(value) }];
  });
};
