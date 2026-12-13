import type { CycleSymptom, Flow } from "./cycle.ts";
import { onDay, shiftDay, total, type Data } from "./diary.ts";
import type { Sound } from "./ears.ts";
import type { TrackerMetrics } from "./healthImport.ts";
import type { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";
import { latestWeight } from "./weight.ts";

type Translate = ReturnType<typeof translator>;

export const ratings = Array.from({ length: 10 }, (_, i) => i + 1);

export const statuses = ["fit", "unwell", "cold", "recovering"] as const;

export type Health = {
  kind: "health";
  day: string;
  bed?: string | undefined;
  wake?: string | undefined;
  sleepHours?: number | undefined;
  sleepScore?: number | undefined;
  rested?: number | undefined;
  steps?: number | undefined;
  status?: (typeof statuses)[number] | undefined;
  symptoms?: string | undefined;
  medication?: string | undefined;
  caffeine?: string[] | undefined;
  feverC?: number | undefined;
  vomiting?: string[] | undefined;
  diarrhea?: number | undefined;
  doctorVisit?: boolean | undefined;
  doctorNote?: string | undefined;
  flow?: Flow | undefined;
  cycleSymptoms?: CycleSymptom[] | undefined;
  sex?: string[] | undefined;
  sexNote?: string | undefined;
  sound?: Sound[] | undefined;
  tracker?: TrackerMetrics | undefined;
};

export const healthId = (day: string) => `health:${day}`;

export const healthOn = (docs: Doc<Data>[], day: string): Health =>
  docs
    .map((doc) => doc.data)
    .find((data): data is Health => data.kind === "health" && data.day === day) ?? {
    kind: "health",
    day,
  };

const healthByDay = (docs: Doc<Data>[]) => {
  const byDay = new Map<string, Health>();
  for (const { data } of docs) if (data.kind === "health") byDay.set(data.day, data);
  return (day: string): Health => byDay.get(day) ?? { kind: "health", day };
};

const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

export const sleptHours = ({ bed, wake }: Health) =>
  bed && wake ? ((minutes(wake) - minutes(bed) + 1440) % 1440) / 60 : undefined;

export const sleepDuration = (health: Health) => health.sleepHours ?? sleptHours(health);

export const formatSleepHours = (hours: number) => {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
};

export const burnedKcal = (docs: Doc<Data>[], day: string) => {
  const { steps } = healthOn(docs, day);
  return steps ? Math.round(steps * (latestWeight(docs, day)?.kg ?? 70) * 0.0005) : 0;
};

export type SleepPattern =
  | "lateCaffeine"
  | "lateHeavyMeal"
  | "highTrainingLoad"
  | "weekendShift"
  | "shortSleep"
  | "irregularBedtime";

export type SleepSummary = {
  nights: number;
  avgHours?: number | undefined;
  minHours?: number | undefined;
  maxHours?: number | undefined;
  shortNights: number;
  avgRested?: number | undefined;
  lastNightHours?: number | undefined;
  lastNightRested?: number | undefined;
  poorLastNight: boolean;
  weekdayAvgHours?: number | undefined;
  weekendAvgHours?: number | undefined;
  bedtimeSpreadMin?: number | undefined;
  patterns: SleepPattern[];
};

export type SleepTip =
  | { kind: "caffeineCutoff"; cutoff: string; slept?: number | undefined }
  | { kind: "lighterTraining"; slept?: number | undefined }
  | { kind: "lighterDinner"; slept?: number | undefined }
  | { kind: "shortNightRecovery"; slept?: number | undefined }
  | { kind: "lateCaffeinePattern"; cutoff: string }
  | { kind: "weekendShift"; diffHours: number }
  | { kind: "regularBedtime"; spreadMin: number }
  | { kind: "shortWeek"; avgHours: number }
  | { kind: "steadySleep"; avgHours: number };

const shortHours = 6.5;
const lateCaffeineMin = 14 * 60;
const heavyDinnerKcal = 900;
const heavyWorkoutSec = 75 * 60;

const round1 = (value: number) => Math.round(value * 10) / 10;
const avg = (values: number[]) =>
  values.length ? round1(values.reduce((sum, v) => sum + v, 0) / values.length) : undefined;

const isWeekend = (day: string) => {
  const wd = new Date(`${day}T12:00Z`).getUTCDay();
  return wd === 0 || wd === 6;
};

const eveningKcalOn = (docs: Doc<Data>[], day: string) => {
  const foods = onDay(docs, day, "food").filter(
    ({ data }) => data.meal === "dinner" || data.meal === "snacks",
  );
  return total(foods).kcal;
};

const hardWorkoutOn = (docs: Doc<Data>[], day: string) =>
  docs.some(
    ({ data }) =>
      data.kind === "workout" &&
      data.day === day &&
      ((data.durationSec ?? 0) >= heavyWorkoutSec || (data.check?.effort ?? 0) >= 8),
  );

const hadLateCaffeineOn = (docs: Doc<Data>[], day: string, afterMin = lateCaffeineMin) =>
  (healthOn(docs, day).caffeine ?? []).some((clock) => minutes(clock) >= afterMin);

const bedOffsetMin = (clock: string) => {
  const m = minutes(clock);
  return m < 12 * 60 ? m + 1440 : m;
};

const isPoorNight = (hours: number | undefined, rested: number | undefined) =>
  (hours !== undefined && hours < shortHours) || (rested !== undefined && rested <= 4);

export const sleepSummary = (docs: Doc<Data>[], day: string, windowDays = 14): SleepSummary => {
  const healthAt = healthByDay(docs);
  const days = Array.from({ length: windowDays }, (_, i) => shiftDay(day, -(windowDays - 1 - i)));
  const entries = days.map((d) => {
    const h = healthAt(d);
    return { day: d, health: h, hours: sleepDuration(h) };
  });

  const withHours = entries.filter(
    (entry): entry is typeof entry & { hours: number } => entry.hours !== undefined,
  );
  const hoursList = withHours.map((e) => e.hours);
  const restedList = entries.flatMap((e) =>
    e.health.rested !== undefined ? [e.health.rested] : [],
  );
  const weekdayHours = withHours.filter((e) => !isWeekend(e.day)).map((e) => e.hours);
  const weekendHours = withHours.filter((e) => isWeekend(e.day)).map((e) => e.hours);

  const avgHours = avg(hoursList);
  const weekdayAvgHours = weekdayHours.length >= 2 ? avg(weekdayHours) : undefined;
  const weekendAvgHours = weekendHours.length >= 1 ? avg(weekendHours) : undefined;

  const bedMins = entries.flatMap((e) => (e.health.bed ? [bedOffsetMin(e.health.bed)] : []));
  const bedtimeSpreadMin =
    bedMins.length >= 3 ? Math.max(...bedMins) - Math.min(...bedMins) : undefined;

  const today = healthAt(day);
  const lastNightHours = sleepDuration(today);
  const lastNightRested = today.rested;
  const poorLastNight = isPoorNight(lastNightHours, lastNightRested);

  const patterns: SleepPattern[] = [];

  let lateCaffeineHits = 0;
  let lateMealHits = 0;
  let hardTrainingHits = 0;
  for (const e of entries) {
    const poorOrShort =
      (e.hours !== undefined && e.hours < 7) ||
      (e.health.rested !== undefined && e.health.rested <= 5);
    if (!poorOrShort) continue;
    const prev = shiftDay(e.day, -1);
    if (hadLateCaffeineOn(docs, prev)) lateCaffeineHits++;
    if (eveningKcalOn(docs, prev) >= heavyDinnerKcal) lateMealHits++;
    if (hardWorkoutOn(docs, prev)) hardTrainingHits++;
  }

  const prevDay = shiftDay(day, -1);
  if (lateCaffeineHits >= 2 || (poorLastNight && hadLateCaffeineOn(docs, prevDay))) {
    patterns.push("lateCaffeine");
  }
  if (lateMealHits >= 2 || (poorLastNight && eveningKcalOn(docs, prevDay) >= heavyDinnerKcal)) {
    patterns.push("lateHeavyMeal");
  }
  if (hardTrainingHits >= 2 || (poorLastNight && hardWorkoutOn(docs, prevDay))) {
    patterns.push("highTrainingLoad");
  }
  if (
    weekdayAvgHours !== undefined &&
    weekendAvgHours !== undefined &&
    Math.abs(weekendAvgHours - weekdayAvgHours) >= 1
  ) {
    patterns.push("weekendShift");
  }
  const shortNights = hoursList.filter((h) => h < shortHours).length;
  if ((hoursList.length >= 3 && (avgHours ?? 8) < 7) || shortNights >= 3) {
    patterns.push("shortSleep");
  }
  if (bedtimeSpreadMin !== undefined && bedtimeSpreadMin >= 90) {
    patterns.push("irregularBedtime");
  }

  return {
    nights: withHours.length,
    ...(avgHours !== undefined && { avgHours }),
    ...(hoursList.length > 0 && {
      minHours: round1(Math.min(...hoursList)),
      maxHours: round1(Math.max(...hoursList)),
    }),
    shortNights,
    ...(restedList.length > 0 && { avgRested: avg(restedList) }),
    ...(lastNightHours !== undefined && { lastNightHours }),
    ...(lastNightRested !== undefined && { lastNightRested }),
    poorLastNight,
    ...(weekdayAvgHours !== undefined && { weekdayAvgHours }),
    ...(weekendAvgHours !== undefined && { weekendAvgHours }),
    ...(bedtimeSpreadMin !== undefined && { bedtimeSpreadMin }),
    patterns,
  };
};

export const sleepTip = (
  docs: Doc<Data>[],
  day: string,
  s14 = sleepSummary(docs, day, 14),
  s7 = sleepSummary(docs, day, 7),
): SleepTip | undefined => {
  if (s14.nights === 0 && s14.lastNightRested === undefined) return undefined;

  const prev = shiftDay(day, -1);
  const weekHasCaffeine = Array.from(
    { length: 7 },
    (_, i) => healthOn(docs, shiftDay(day, -i)).caffeine?.length ?? 0,
  ).some((n) => n > 0);

  if (s14.poorLastNight) {
    if (hadLateCaffeineOn(docs, prev) || weekHasCaffeine) {
      return { kind: "caffeineCutoff", cutoff: "14:00", slept: s14.lastNightHours };
    }
    if (hardWorkoutOn(docs, prev)) {
      return { kind: "lighterTraining", slept: s14.lastNightHours };
    }
    if (eveningKcalOn(docs, prev) >= heavyDinnerKcal) {
      return { kind: "lighterDinner", slept: s14.lastNightHours };
    }
    return { kind: "shortNightRecovery", slept: s14.lastNightHours };
  }

  if (s14.patterns.includes("lateCaffeine")) {
    return { kind: "lateCaffeinePattern", cutoff: "14:00" };
  }
  if (
    s14.patterns.includes("weekendShift") &&
    s14.weekdayAvgHours !== undefined &&
    s14.weekendAvgHours !== undefined
  ) {
    return {
      kind: "weekendShift",
      diffHours: round1(Math.abs(s14.weekendAvgHours - s14.weekdayAvgHours)),
    };
  }
  if (s14.patterns.includes("irregularBedtime") && s14.bedtimeSpreadMin !== undefined) {
    return { kind: "regularBedtime", spreadMin: s14.bedtimeSpreadMin };
  }
  if (s7.nights >= 3 && s7.avgHours !== undefined && s7.avgHours < 7) {
    return { kind: "shortWeek", avgHours: s7.avgHours };
  }
  if (s7.nights >= 3 && s7.avgHours !== undefined) {
    return { kind: "steadySleep", avgHours: s7.avgHours };
  }
  return undefined;
};

export const sleepTipText = (t: Translate, tip: SleepTip): string => {
  switch (tip.kind) {
    case "caffeineCutoff":
      return tip.slept !== undefined
        ? t("sleep.tip.caffeineCutoff", {
            cutoff: tip.cutoff,
            slept: formatSleepHours(tip.slept),
          })
        : t("sleep.tip.caffeineCutoffNoHours", { cutoff: tip.cutoff });
    case "lighterTraining":
      return tip.slept !== undefined
        ? t("sleep.tip.lighterTraining", { slept: formatSleepHours(tip.slept) })
        : t("sleep.tip.lighterTrainingNoHours");
    case "lighterDinner":
      return tip.slept !== undefined
        ? t("sleep.tip.lighterDinner", { slept: formatSleepHours(tip.slept) })
        : t("sleep.tip.lighterDinnerNoHours");
    case "shortNightRecovery":
      return tip.slept !== undefined
        ? t("sleep.tip.shortNightRecovery", { slept: formatSleepHours(tip.slept) })
        : t("sleep.tip.shortNightRecoveryNoHours");
    case "lateCaffeinePattern":
      return t("sleep.tip.lateCaffeinePattern", { cutoff: tip.cutoff });
    case "weekendShift":
      return t("sleep.tip.weekendShift", { diff: formatSleepHours(tip.diffHours) });
    case "regularBedtime":
      return t("sleep.tip.regularBedtime", { diff: formatSleepHours(tip.spreadMin / 60) });
    case "shortWeek":
      return t("sleep.tip.shortWeek", { avg: formatSleepHours(tip.avgHours) });
    default:
      return t("sleep.tip.steadySleep", { avg: formatSleepHours(tip.avgHours) });
  }
};

export type IllnessPhase = "none" | "sick" | "recovery";

export type IllnessState = {
  phase: IllnessPhase;
  episodeDays: number;
  hadFever: boolean;
  fluidLoss: boolean;
  feverC?: number | undefined;
  vomitingCount: number;
  diarrheaCount: number;
  doctorVisit: boolean;
  lastSickDay?: string | undefined;
  recoveryDaysTotal: number;
  recoveryDaysLeft: number;
};

const hasFever = (h: Health) => h.feverC !== undefined && h.feverC >= 38;

export const isSickDay = (h: Health): boolean =>
  h.status === "cold" ||
  h.status === "unwell" ||
  hasFever(h) ||
  (h.vomiting?.length ?? 0) > 0 ||
  (h.diarrhea ?? 0) > 0;

const longRecoveryDays = 7;
const shortRecoveryDays = 3;
const maxEpisodeDays = 60;

export const illnessState = (docs: Doc<Data>[], day: string): IllnessState => {
  const healthAt = healthByDay(docs);
  const today = healthAt(day);
  const doctorVisit = !!today.doctorVisit || !!today.doctorNote?.trim();
  const sinceSick = Array.from({ length: longRecoveryDays + 1 }, (_, i) => i).find((i) =>
    isSickDay(healthAt(shiftDay(day, -i))),
  );
  const none = {
    phase: "none",
    episodeDays: 0,
    hadFever: false,
    fluidLoss: false,
    vomitingCount: 0,
    diarrheaCount: 0,
    doctorVisit,
    recoveryDaysTotal: 0,
    recoveryDaysLeft: 0,
  } as const;
  const recovering =
    today.status === "recovering"
      ? {
          ...none,
          phase: "recovery" as const,
          recoveryDaysTotal: shortRecoveryDays,
          recoveryDaysLeft: shortRecoveryDays,
        }
      : none;
  if (sinceSick === undefined) return recovering;

  const lastSickDay = shiftDay(day, -sinceSick);
  let episodeDays = 0;
  let hadFever = false;
  for (; episodeDays < maxEpisodeDays; episodeDays++) {
    const h = healthAt(shiftDay(lastSickDay, -episodeDays));
    if (!isSickDay(h)) break;
    hadFever ||= hasFever(h);
  }
  const recoveryDaysTotal = hadFever || episodeDays >= 3 ? longRecoveryDays : shortRecoveryDays;

  if (sinceSick === 0) {
    const vomitingCount = today.vomiting?.length ?? 0;
    const diarrheaCount = today.diarrhea ?? 0;
    return {
      ...none,
      phase: "sick",
      episodeDays,
      hadFever,
      fluidLoss: vomitingCount > 0 || diarrheaCount > 0,
      feverC: today.feverC,
      vomitingCount,
      diarrheaCount,
      lastSickDay,
      recoveryDaysTotal,
      recoveryDaysLeft: recoveryDaysTotal,
    };
  }
  if (sinceSick <= recoveryDaysTotal) {
    return {
      ...none,
      phase: "recovery",
      episodeDays,
      hadFever,
      lastSickDay,
      recoveryDaysTotal,
      recoveryDaysLeft: recoveryDaysTotal - sinceSick + 1,
    };
  }
  return recovering;
};

export const sickDayGoals = <G extends { waterMl: number }>(goals: G, illness: IllnessState): G =>
  illness.phase === "sick"
    ? { ...goals, waterMl: goals.waterMl + (illness.fluidLoss ? 1000 : 500) }
    : goals;

export const energyRing = (budget: number, eaten: number, illness: IllnessState) =>
  illness.phase === "sick"
    ? { value: Math.min(1, eaten / budget), kcal: eaten, label: "sick.ringLabel" as const }
    : {
        value: eaten / budget,
        kcal: Math.abs(budget - eaten),
        label: eaten > budget ? ("home.over" as const) : ("home.left" as const),
      };

export const dayHealth = (() => {
  let last: { docs: Doc<Data>[]; day: string; illness: IllnessState; tip?: SleepTip } | undefined;
  return (docs: Doc<Data>[], day: string) => {
    if (last?.docs !== docs || last.day !== day) {
      const tip = sleepTip(docs, day);
      last = { docs, day, illness: illnessState(docs, day), ...(tip && { tip }) };
    }
    return last;
  };
})();

export const illnessAdviceText = (t: Translate, state: IllnessState): string | undefined => {
  if (state.phase === "sick") {
    return state.fluidLoss ? t("sick.advice.fluidLoss") : t("sick.advice.sick");
  }
  if (state.phase === "recovery") {
    return t(state.hadFever ? "sick.advice.recoveryFever" : "sick.advice.recoveryMild", {
      left: state.recoveryDaysLeft,
      total: state.recoveryDaysTotal,
    });
  }
  return undefined;
};
