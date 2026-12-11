import type { Health } from "./health.ts";

export const soundSourceIds = ["traffic", "headphones", "tools", "concert"] as const;
export type SoundSource = (typeof soundSourceIds)[number];
const decibels: Record<SoundSource, number> = {
  traffic: 85,
  headphones: 90,
  tools: 95,
  concert: 100,
};
export type Sound = { source: SoundSource; minutes: number };

const safeMinutes = (db: number) => 480 / 2 ** ((db - 85) / 3);

export const earDose = ({ sound = [] }: Pick<Health, "sound">) =>
  sound.reduce((dose, { source, minutes }) => dose + minutes / safeMinutes(decibels[source]), 0);

export const minutesLeft = (health: Pick<Health, "sound">, source: SoundSource = "headphones") =>
  Math.max(0, Math.floor((1 - earDose(health)) * safeMinutes(decibels[source])));
