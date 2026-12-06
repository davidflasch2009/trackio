import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { latestWeight } from "./weight.ts";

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
};

export const healthId = (day: string) => `health:${day}`;

export const healthOn = (docs: Doc<Data>[], day: string): Health =>
  docs
    .map((doc) => doc.data)
    .find((data): data is Health => data.kind === "health" && data.day === day) ?? {
    kind: "health",
    day,
  };

const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

export const sleptHours = ({ bed, wake }: Health) =>
  bed && wake ? ((minutes(wake) - minutes(bed) + 1440) % 1440) / 60 : undefined;

export const burnedKcal = (docs: Doc<Data>[], day: string) => {
  const { steps } = healthOn(docs, day);
  return steps ? Math.round(steps * (latestWeight(docs, day)?.kg ?? 70) * 0.0005) : 0;
};
