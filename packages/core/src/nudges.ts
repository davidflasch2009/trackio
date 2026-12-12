import type { Chat } from "./account.ts";
import { challengesOn } from "./challenges.ts";
import { onDay, shiftDay, waterMl, type Data } from "./diary.ts";
import { eatenOn, goalsOf } from "./goals.ts";
import { habitsOn } from "./habits.ts";
import type { Language, translator } from "./i18n.ts";
import type { Scheduled } from "./notify.ts";
import type { Doc } from "./store.ts";
import { activePlanOf, weekdayMon, workoutsOn } from "./workouts.ts";

export const nudgeTriggers = ["nothing", "water", "protein", "workout", "streak"] as const;
export type NudgeTrigger = (typeof nudgeTriggers)[number];
export const nudgeTones = ["friendly", "direct", "harsh"] as const;
export type NudgeTone = (typeof nudgeTones)[number];

export type Nudges = {
  off?: true | undefined;
  tone?: NudgeTone | undefined;
  quietFrom?: string | undefined;
  quietTo?: string | undefined;
  cap?: number | undefined;
  muted?: NudgeTrigger[] | undefined;
};
export type NudgeTexts = { [T in NudgeTrigger]?: string };

export const nudgeDefaults: { tone: NudgeTone; quietFrom: string; quietTo: string; cap: number } = {
  tone: "friendly",
  quietFrom: "22:00",
  quietTo: "08:00",
  cap: 3,
};
export const nudgeAt: Record<NudgeTrigger, string> = {
  nothing: "13:00",
  water: "16:00",
  protein: "19:00",
  workout: "20:00",
  streak: "21:00",
};

export const dueNudges = (docs: Doc<Data>[], day: string) => {
  const { goals } = goalsOf(docs, day);
  const plan = activePlanOf(docs);
  const due: Record<NudgeTrigger, boolean> = {
    nothing: !docs.some(({ data }) => "day" in data && data.day === day),
    water: waterMl(onDay(docs, day, "water")) < goals.waterMl * 0.5,
    protein: eatenOn(docs, day).protein < goals.protein * 0.6,
    workout: !!plan?.data.schedule[weekdayMon(day)] && workoutsOn(docs, day).length === 0,
    streak:
      habitsOn(docs, day).some(
        ({ habit, done, streak, unit }) =>
          habit.goal === "build" && unit === "days" && !done && streak > 0,
      ) ||
      challengesOn(docs, day).some(
        (c) => c.status === "joined" && c.day > 0 && !c.keptToday && c.streak > 0,
      ),
  };
  return nudgeTriggers.filter((trigger) => due[trigger]);
};

const quiet = (clock: string, from: string, to: string) =>
  from <= to ? clock >= from && clock < to : clock >= from || clock < to;

const dayIndex = (day: string) => Math.round(Date.parse(`${day}T12:00Z`) / 864e5);

export const nudgeNotices = (
  docs: Doc<Data>[],
  today: string,
  now: number,
  nudges: Nudges,
  t: ReturnType<typeof translator>,
  written: NudgeTexts,
  days = 3,
): Scheduled[] => {
  if (nudges.off) return [];
  const tone = nudges.tone ?? nudgeDefaults.tone;
  const quietFrom = nudges.quietFrom ?? nudgeDefaults.quietFrom;
  const quietTo = nudges.quietTo ?? nudgeDefaults.quietTo;
  const cap = nudges.cap ?? nudgeDefaults.cap;
  return Array.from({ length: days }, (_, i) => shiftDay(today, i)).flatMap((day) =>
    dueNudges(docs, day)
      .filter((trigger) => !nudges.muted?.includes(trigger))
      .filter((trigger) => !quiet(nudgeAt[trigger], quietFrom, quietTo))
      .map((trigger) => ({
        id: `trackio-nudge-${trigger}:${day}`,
        at: new Date(`${day}T${nudgeAt[trigger]}`).getTime(),
        title: t(`nudge.title.${trigger}`),
        body:
          (day === today && written[trigger]) ||
          t(`nudge.${trigger}.${tone}.${dayIndex(day) % 2 ? 1 : 0}`),
      }))
      .filter((notice) => notice.at > now)
      .slice(0, cap),
  );
};

const toneHint: Record<NudgeTone, string> = {
  friendly: "warm and encouraging",
  direct: "short and matter-of-fact",
  harsh: "tough love: blunt, a bit cheeky, never insulting or shaming about body or weight",
};
const triggerHint: Record<NudgeTrigger, string> = {
  nothing: "nothing has been logged today yet",
  water: "the user drank less than half of today's water goal",
  protein: "protein is far below today's goal in the evening",
  workout: "a planned workout has not been logged yet",
  streak: "a habit or challenge streak breaks unless it is kept today",
};

export const nudgePrompt = (
  triggers: readonly NudgeTrigger[],
  tone: NudgeTone,
  language: Language,
): Chat => [
  {
    role: "user",
    content: `Write one push notification text for each of these reminders of a food and health tracking app: ${triggers
      .map((trigger) => `"${trigger}" (${triggerHint[trigger]})`)
      .join(
        ", ",
      )}. Tone: ${toneHint[tone]}. Siri may read them aloud on AirPods or in CarPlay, so each must be one complete sentence that works spoken. At most 100 characters each, no numbers, no emoji, in ${language === "de" ? "German, addressing the user with du" : "English"}. Answer only with a JSON object that maps each reminder id to its text.`,
  },
];

export const parseNudges = (reply: string, triggers: readonly NudgeTrigger[]): NudgeTexts => {
  const json = /\{[\s\S]*\}/.exec(reply)?.[0];
  let parsed: unknown;
  try {
    parsed = json ? JSON.parse(json) : undefined;
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null) return {};
  const texts: NudgeTexts = {};
  for (const trigger of triggers) {
    const text: unknown = Object.entries(parsed).find(([key]) => key === trigger)?.[1];
    if (typeof text === "string" && text.trim() && text.length <= 140) texts[trigger] = text.trim();
  }
  return texts;
};

export type NudgeCache = { day: string; tone: NudgeTone; texts: NudgeTexts };

export const isNudgeCache = (value: unknown): value is NudgeCache =>
  typeof value === "object" &&
  value !== null &&
  "day" in value &&
  typeof value.day === "string" &&
  "tone" in value &&
  nudgeTones.some((tone) => tone === value.tone) &&
  "texts" in value &&
  typeof value.texts === "object" &&
  value.texts !== null &&
  Object.entries(value.texts).every(
    ([key, text]) => nudgeTriggers.some((trigger) => trigger === key) && typeof text === "string",
  );
