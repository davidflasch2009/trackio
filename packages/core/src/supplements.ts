import { onDay, type Data } from "./diary.ts";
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

export const supplementReminders = (
  docs: Doc<Data>[],
  day: string,
  nowClock: string,
  reminderAt = defaultReminderAt,
): {
  due: DueReminder[];
  waitingForMeal: Doc<Supplement>[];
  openCount: number;
  eveningAt: string;
} => {
  const hasMeal = onDay(docs, day, "food").length > 0;
  const isEvening = !!reminderAt && nowClock >= reminderAt;
  const open = dueSupplements(docs, day).filter((item) => !item.taken);
  const due: DueReminder[] = [];
  const waitingForMeal: Doc<Supplement>[] = [];
  for (const item of open) {
    if (item.data.timing === "fatty") {
      if (hasMeal) due.push({ ...item, reason: "meal" });
      else if (isEvening) due.push({ ...item, reason: "evening" });
      else waitingForMeal.push(item);
    } else if (item.data.timing === "sleep") {
      if (isEvening) due.push({ ...item, reason: "evening" });
    } else {
      due.push({ ...item, reason: isEvening ? "evening" : "any" });
    }
  }
  return { due, waitingForMeal, openCount: open.length, eveningAt: reminderAt };
};

export const nextEveningReminderDate = (
  day: string,
  reminderAt: string,
  now: Date,
): Date | undefined => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(reminderAt);
  if (!match) return undefined;
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  const target = new Date(y, m - 1, d, Number(match[1]), Number(match[2]), 0, 0);
  return target.getTime() > now.getTime() ? target : undefined;
};
