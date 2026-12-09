import { onDay, shiftDay, type Data } from "./diary.ts";
import { extras, type Extra, type Nutrients } from "./nutrients.ts";
import type { Doc } from "./store.ts";

export const defaultReminderAt = "20:00";

export const timings = ["any", "fatty", "sleep"] as const;
export const intervals = [1, 2, 7] as const;
export const forms = ["capsule", "tablet", "drop", "g", "ml"] as const;

export const isForm = (form: string): form is (typeof forms)[number] =>
  (forms as readonly string[]).includes(form);

export type Ingredient = {
  name: string;
  amount: number;
  unit: string;
  nutrient?: Extra | undefined;
};
export type Period = { from: string; to?: string | undefined };
export type Supplement = {
  kind: "supplement";
  name: string;
  dose: number;
  form: string;
  timing: (typeof timings)[number];
  every: (typeof intervals)[number];
  ingredients: Ingredient[];
  periods: Period[];
  stock?: { count: number; at: number } | undefined;
  lowAt?: number | undefined;
};
export type Intake = { kind: "intake"; day: string; supplement: string; doses: number; at: number };

export const intakeId = (supplement: string, day: string) => `intake:${supplement}:${day}`;

export const supplementsOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Supplement> => doc.data.kind === "supplement")
    .sort((a, b) => a.data.name.localeCompare(b.data.name));

export const intakesOf = (docs: Doc<Data>[], supplement: string) =>
  docs.flatMap((doc) =>
    doc.data.kind === "intake" && doc.data.supplement === supplement ? [doc.data] : [],
  );

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00`) - Date.parse(`${from}T12:00`)) / 864e5);

export const periodOn = ({ periods }: Supplement, day: string) =>
  periods.find((p) => p.from <= day && (!p.to || day < p.to));

export const dueOn = (s: Supplement, day: string) => {
  const period = periodOn(s, day);
  return !!period && daysBetween(period.from, day) % s.every === 0;
};

export const dueSupplements = (docs: Doc<Data>[], day: string) =>
  supplementsOf(docs)
    .flatMap((doc) => {
      const taken = docs.find((d) => d.id === intakeId(doc.id, day));
      return dueOn(doc.data, day) || taken ? [{ ...doc, taken }] : [];
    })
    .sort((a, b) => timings.indexOf(a.data.timing) - timings.indexOf(b.data.timing));

export const pause = (s: Supplement, day: string): Period[] =>
  s.periods.map((p) => (p === periodOn(s, day) ? { ...p, to: day } : p));

export const resume = (s: Supplement, day: string): Period[] =>
  periodOn(s, day) ? s.periods : [...s.periods.filter((p) => p.from !== day), { from: day }];

export const stockLeft = (s: Supplement, intakes: Intake[]) =>
  s.stock &&
  intakes.reduce(
    (left, intake) => (intake.at > (s.stock?.at ?? 0) ? left - intake.doses * s.dose : left),
    s.stock.count,
  );

export const lowOn = (s: Supplement, left: number | undefined) =>
  left !== undefined && left <= (s.lowAt ?? s.dose * (7 / s.every));

export const fromSupplements = (docs: Doc<Data>[], day: string) => {
  const byId = new Map(supplementsOf(docs).map((doc) => [doc.id, doc.data]));
  const out: { [N in Extra]?: number } = {};
  for (const { data } of docs) {
    if (data.kind !== "intake" || data.day !== day) continue;
    for (const { nutrient, amount } of byId.get(data.supplement)?.ingredients ?? []) {
      if (nutrient) out[nutrient] = (out[nutrient] ?? 0) + amount * data.doses;
    }
  }
  return out;
};

export const withSupplements = (eaten: Nutrients, extra: { [N in Extra]?: number }) => {
  const out = { ...eaten };
  for (const n of extras) {
    const value = extra[n];
    if (value !== undefined) out[n] = (out[n] ?? 0) + value;
  }
  return out;
};

export type ReminderReason = "meal" | "any" | "evening";
export type DueReminder = Doc<Supplement> & { reason: ReminderReason };

const timeOn = (day: string, clock: string) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock);
  const [y, m, d] = day.split("-").map(Number);
  return match && y && m && d
    ? new Date(y, m - 1, d, Number(match[1]), Number(match[2])).getTime()
    : undefined;
};

const mealFrom: { [meal: string]: string } = { lunch: "11:00", dinner: "17:00" };

export const firstMealAt = (docs: Doc<Data>[], day: string) =>
  Math.min(
    ...onDay(docs, day, "food").map(({ updatedAt, data }) =>
      Math.max(updatedAt, timeOn(day, mealFrom[data.meal] ?? "06:00") ?? 0),
    ),
  );

export const supplementReminders = (
  docs: Doc<Data>[],
  day: string,
  now: number,
  reminderAt = defaultReminderAt,
) => {
  const hasMeal = firstMealAt(docs, day) <= now;
  const isEvening = (timeOn(day, reminderAt) ?? Infinity) <= now;
  return dueSupplements(docs, day).flatMap((item): DueReminder[] => {
    if (item.taken) return [];
    if (item.data.timing === "fatty") {
      if (hasMeal) return [{ ...item, reason: "meal" }];
      return isEvening ? [{ ...item, reason: "evening" }] : [];
    }
    if (item.data.timing === "sleep") return isEvening ? [{ ...item, reason: "evening" }] : [];
    return [{ ...item, reason: isEvening ? "evening" : "any" }];
  });
};

export type Notice = { id: string; at: number; kind: "meal" | "evening"; names: string[] };

export const supplementNotices = (
  docs: Doc<Data>[],
  today: string,
  reminderAt: string,
  now: number,
  days = 7,
) =>
  Array.from({ length: days }, (_, i) => shiftDay(today, i)).flatMap((day) => {
    const open = dueSupplements(docs, day).filter((item) => !item.taken);
    const fatty = open.filter((item) => item.data.timing === "fatty");
    const notices: Notice[] = [
      {
        id: `trackio-supp-meal:${day}`,
        at: firstMealAt(docs, day),
        kind: "meal",
        names: fatty.map((s) => s.data.name),
      },
      {
        id: `trackio-supp-evening:${day}`,
        at: timeOn(day, reminderAt) ?? 0,
        kind: "evening",
        names: open.map((s) => s.data.name),
      },
    ];
    return notices.filter((n) => n.names.length > 0 && n.at > now && n.at < Infinity);
  });

const same = (a: Notice, b: Notice) =>
  a.id === b.id && a.at === b.at && a.names.join("\n") === b.names.join("\n");

export const notificationPlan = (prev: Notice[], next: Notice[]) => ({
  cancel: prev.filter((p) => !next.some((n) => same(p, n))).map((p) => p.id),
  schedule: next.filter((n) => !prev.some((p) => same(p, n))),
});
