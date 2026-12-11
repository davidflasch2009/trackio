import { bristolOf, dayOf, shiftDay, type Bowel, type Data } from "./diary.ts";
import { ratings, type Health } from "./health.ts";
import type { Doc } from "./store.ts";
import { weighIns, weekTrend } from "./weight.ts";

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
export const plans = [
  "workouts",
  "appointments",
  "travel",
  "meals",
  "busy",
  "window",
  "focus",
] as const;
export const followUps = ["stress", "digestion", "illness"] as const;
export type FollowUp = (typeof followUps)[number];

export type CheckIn = {
  kind: "checkin";
  day: string;
  status: "open" | "done" | "skipped";
  scales: { [S in (typeof scales)[number]]?: number | undefined };
  plan: { [P in (typeof plans)[number]]?: string | undefined };
  followUps?: { [F in FollowUp]?: string | undefined } | undefined;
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
  [...Object.values(c.scales), ...Object.values(c.plan), ...Object.values(c.followUps ?? {})].some(
    (v) => v !== undefined && v !== "",
  );

const weightJumpKg = 1.5;
const trendJumpKg = 1;

export const followUpsFor = (docs: Doc<Data>[], day: string): FollowUp[] => {
  const from = shiftDay(day, -7);
  const inWeek = (d: string) => d > from && d <= day;
  const prev = doneCheckins(docs)
    .reverse()
    .find((c) => c.day < day && c.day >= shiftDay(day, -14));

  const picked: FollowUp[] = [];

  if (
    prev &&
    ((prev.scales.stress !== undefined && prev.scales.stress >= 7) ||
      (prev.scales.mood !== undefined && prev.scales.mood <= 4))
  ) {
    picked.push("stress");
  }

  const ins = weighIns(docs);
  const weekIns = ins.filter((w) => inWeek(w.day));
  const beforeWeek = [...ins].reverse().find((w) => w.day <= from && w.day >= shiftDay(from, -2));
  const series = beforeWeek ? [beforeWeek, ...weekIns] : weekIns;
  const weightJump =
    series.some((w, i) => i > 0 && Math.abs(w.kg - series[i - 1]!.kg) >= weightJumpKg) ||
    Math.abs(weekTrend(docs, day).delta ?? 0) >= trendJumpKg;

  const bowels = docs
    .map((d) => d.data)
    .filter((d): d is Bowel => d.kind === "bowel" && inWeek(d.day));
  const badBowels = bowels.filter((b) => b.consistency !== "normal");
  const extremeBowel = bowels.some((b) => {
    const n = bristolOf(b);
    return n === 1 || n === 7;
  });
  const digestionTrouble =
    (prev?.scales.digestion !== undefined && prev.scales.digestion <= 4) ||
    weekIns.some((w) => w.stomach === "bloated") ||
    extremeBowel ||
    badBowels.length >= 2;

  if (weightJump || digestionTrouble) picked.push("digestion");

  const ill = docs
    .map((d) => d.data)
    .some(
      (d): d is Health =>
        d.kind === "health" &&
        inWeek(d.day) &&
        ((d.status !== undefined && d.status !== "fit") || Boolean(d.symptoms?.trim())),
    );
  if (ill) picked.push("illness");

  return picked;
};

export const followUpQuestions = (docs: Doc<Data>[], checkin: CheckIn): FollowUp[] => {
  const triggered = new Set(followUpsFor(docs, checkin.day));
  return followUps.filter((key) => triggered.has(key) || Boolean(checkin.followUps?.[key]));
};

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
