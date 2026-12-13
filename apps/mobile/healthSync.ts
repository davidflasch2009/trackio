import type { Data } from "@trackio/core/diary";
import { healthId, healthOn } from "@trackio/core/health";
import {
  importedWorkoutsToPut,
  mergeImportedHealth,
  sleepClockRange,
  sleepWindowMs,
  type HealthSource,
  type ImportedWorkout,
} from "@trackio/core/healthImport";
import { dayWindowMs } from "@trackio/core/screentime";
import type { Doc, Store } from "@trackio/core/store";
import type { Sport } from "@trackio/core/workouts";
import * as SecureStore from "expo-secure-store";
import { NativeModules, Platform } from "react-native";

type RawDayPayload = {
  steps?: number;
  sleepIntervals?: { startMs: number; endMs: number }[];
  workouts?: ImportedWorkout[];
};

type HealthNative = {
  isAvailable: () => Promise<boolean>;
  hasPermission?: () => Promise<boolean>;
  requestPermission: () => Promise<boolean>;
  readDay: (
    startMs: number,
    endMs: number,
    sleepStartMs: number,
    sleepEndMs: number,
  ) => Promise<RawDayPayload | null>;
};

const isHealthNative = (value: unknown): value is HealthNative =>
  typeof value === "object" &&
  value !== null &&
  "isAvailable" in value &&
  typeof value.isAvailable === "function" &&
  "requestPermission" in value &&
  typeof value.requestPermission === "function" &&
  "readDay" in value &&
  typeof value.readDay === "function";

const raw: unknown =
  Platform.OS === "ios"
    ? NativeModules.TrackioHealthKit
    : Platform.OS === "android"
      ? NativeModules.TrackioHealthConnect
      : null;

const native = isHealthNative(raw) ? raw : null;

export const healthSyncSource: HealthSource | null =
  native === null
    ? null
    : Platform.OS === "ios"
      ? "apple_health"
      : Platform.OS === "android"
        ? "health_connect"
        : null;

const connectedKey = "healthSyncConnected";

export const isHealthSyncAvailable = async () => {
  if (!native) return false;
  try {
    return await native.isAvailable();
  } catch {
    return false;
  }
};

export const isHealthSyncConnected = async () => {
  if (!native) return false;
  if (native.hasPermission) {
    try {
      return await native.hasPermission();
    } catch {
      return false;
    }
  }
  try {
    return SecureStore.getItem(connectedKey) === "1";
  } catch {
    return false;
  }
};

export const connectHealthSync = async () => {
  if (!native) return false;
  try {
    const ok = await native.requestPermission();
    if (ok && Platform.OS === "ios") SecureStore.setItem(connectedKey, "1");
    return ok;
  } catch {
    return false;
  }
};

export const syncHealthDay = async (
  store: Store<Data>,
  day: string,
  sportLabel: (sport: Sport) => string,
  nowMs = Date.now(),
) => {
  if (!native || !healthSyncSource) return false;
  const dayWindow = dayWindowMs(day, nowMs);
  const sleepWindow = sleepWindowMs(day, nowMs);
  if (!dayWindow || !sleepWindow) return false;

  try {
    const rawDay = await native.readDay(
      dayWindow.startMs,
      dayWindow.endMs,
      sleepWindow.startMs,
      sleepWindow.endMs,
    );
    if (!rawDay) return false;

    const docs: Doc<Data>[] = store.docs();
    const sleep = sleepClockRange(rawDay.sleepIntervals ?? []) ?? undefined;
    const nextHealth = mergeImportedHealth(healthOn(docs, day), {
      steps: rawDay.steps,
      sleep,
    });
    if (nextHealth) void store.put(nextHealth, healthId(day));

    const workouts = importedWorkoutsToPut(
      docs,
      healthSyncSource,
      rawDay.workouts ?? [],
      sportLabel,
    );
    for (const item of workouts) void store.put(item.data, item.id);
    return true;
  } catch {
    return false;
  }
};
