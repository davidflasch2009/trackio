import { shiftDay, type Data } from "./diary.ts";
import type { translator } from "./i18n.ts";
import type { Doc } from "./store.ts";

export const events = {
  veganuary: { from: "01-01", to: "01-31" },
  nnn: { from: "11-01", to: "11-30" },
  winterArc: { from: "10-01", to: "12-31" },
} as const;
export type EventId = keyof typeof events;
const eventIds = Object.keys(events).filter((id): id is EventId => id in events);

export type Challenge = {
  kind: "challenge";
  event: EventId;
  year: number;
  status: "joined" | "left" | "hidden";
  kept?: string[] | undefined;
};

export const challengeId = (event: EventId, year: number) => `challenge:${event}:${year}`;

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00Z`) - Date.parse(`${from}T12:00Z`)) / 86_400_000);

const windowOf = (event: EventId, year: number) => ({
  start: `${year}-${events[event].from}`,
  end: `${year}-${events[event].to}`,
});

const streakOf = (kept: Set<string>, day: string) => {
  let from = kept.has(day) ? day : shiftDay(day, -1);
  let streak = 0;
  while (kept.has(from)) {
    streak += 1;
    from = shiftDay(from, -1);
  }
  return streak;
};

export const challengesOn = (docs: Doc<Data>[], day: string) => {
  const year = Number(day.slice(0, 4));
  const saved = new Map(
    docs.flatMap(({ data }) =>
      data.kind === "challenge" ? [[challengeId(data.event, data.year), data] as const] : [],
    ),
  );
  return eventIds.flatMap((event) => {
    const { start, end } = windowOf(event, year);
    const startsIn = daysBetween(day, start);
    if (day > end || startsIn > 30) return [];
    const doc = saved.get(challengeId(event, year));
    const kept = new Set(doc?.kept ?? []);
    return [
      {
        event,
        year,
        status: doc?.status,
        kept: doc?.kept ?? [],
        startsIn: Math.max(0, startsIn),
        day: startsIn > 0 ? 0 : daysBetween(start, day) + 1,
        total: daysBetween(start, end) + 1,
        left: Math.min(daysBetween(day, end), daysBetween(start, end)),
        done: [...kept].filter((d) => d >= start && d <= day).length,
        keptToday: kept.has(day),
        streak: streakOf(kept, day),
      },
    ];
  });
};

export const toggledDay = (days: string[], day: string) =>
  days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort();

export const challengeLine = (
  t: ReturnType<typeof translator>,
  list: ReturnType<typeof challengesOn>,
) => {
  const joined = list.filter((c) => c.status === "joined");
  if (joined.length)
    return joined
      .map((c) =>
        c.day
          ? t("challenge.tileJoined", { event: t(`challenge.event.${c.event}`), streak: c.streak })
          : t("challenge.startsIn", { days: c.startsIn }),
      )
      .join(" · ");
  const open = list.filter((c) => c.status !== "hidden").length;
  return open ? t("challenge.open", { count: open }) : t("challenge.none");
};
