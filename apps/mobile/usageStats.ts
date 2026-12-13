import { dayWindowMs } from "@trackio/core/screentime";
import { NativeModules, Platform } from "react-native";

type UsageStatsNative = {
  hasPermission: () => Promise<boolean>;
  openSettings: () => void;
  getDailyMinutes: (startMs: number, endMs: number) => Promise<number | null>;
};

const isUsageStatsNative = (value: unknown): value is UsageStatsNative =>
  typeof value === "object" &&
  value !== null &&
  "hasPermission" in value &&
  typeof value.hasPermission === "function" &&
  "openSettings" in value &&
  typeof value.openSettings === "function" &&
  "getDailyMinutes" in value &&
  typeof value.getDailyMinutes === "function";

const raw: unknown = NativeModules.TrackioUsageStats;
const native = Platform.OS === "android" && isUsageStatsNative(raw) ? raw : null;

export const usageStatsAvailable = native !== null;

export const hasUsageAccess = async () => {
  if (!native) return false;
  try {
    return await native.hasPermission();
  } catch {
    return false;
  }
};

export const openUsageAccessSettings = () => {
  try {
    native?.openSettings();
  } catch {}
};

export const readDayScreenMinutes = async (day: string, nowMs = Date.now()) => {
  if (!native) return null;
  const window = dayWindowMs(day, nowMs);
  if (!window) return null;
  try {
    const minutes = await native.getDailyMinutes(window.startMs, window.endMs);
    return typeof minutes === "number" && Number.isFinite(minutes) ? minutes : null;
  } catch {
    return null;
  }
};
