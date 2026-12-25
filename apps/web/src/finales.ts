import type { WorkoutFinale } from "@trackio/core/settings";

const load = {
  off: null,
  wave: () => import("./wave.ts"),
  fight: () => import("./finale/finale.ts"),
};

export const motionFull = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

export const finaleOf = async (finale: WorkoutFinale) =>
  (motionFull() && (await load[finale]?.().catch(() => null))) || null;
