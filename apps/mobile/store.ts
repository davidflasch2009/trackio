import { createAccount, type Session } from "@trackio/core/account";
import { parseAiConfig, type AiConfig } from "@trackio/core/ai";
import type { Data } from "@trackio/core/diary";
import { createStore } from "@trackio/core/store";
import { createUndo } from "@trackio/core/undo";
import { isWorkoutDraft, type WorkoutDraft } from "@trackio/core/workouts";
import { isNudgeCache, type NudgeCache } from "@trackio/core/nudges";
import { isWeatherSnapshot, type WeatherSnapshot } from "@trackio/core/weather";
import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync } from "expo-sqlite";
import { AppState, LayoutAnimation } from "react-native";

const db = openDatabaseAsync("trackio.db").then(async (conn) => {
  await conn.execAsync(
    "CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, json TEXT NOT NULL)",
  );
  return conn;
});

let activeDraft: WorkoutDraft | null = null;
let draftTouched = false;
const draftListeners = new Set<() => void>();
const notifyDraft = () => {
  for (const listener of draftListeners) listener();
};

void db.then(async (conn) => {
  try {
    const row = await conn.getFirstAsync<{ json: string }>(
      "SELECT json FROM meta WHERE key = ?",
      "workoutDraft",
    );
    const parsed: unknown = row ? JSON.parse(row.json) : null;
    if (!draftTouched && isWorkoutDraft(parsed)) {
      activeDraft = parsed;
      notifyDraft();
    }
  } catch {}
});

export const workoutDraft = {
  get: () => activeDraft,
  subscribe: (listener: () => void) => {
    draftListeners.add(listener);
    return () => void draftListeners.delete(listener);
  },
  set: (next: WorkoutDraft | null) => {
    draftTouched = true;
    activeDraft = next;
    notifyDraft();
    void db.then((conn) =>
      next
        ? conn.runAsync(
            "INSERT OR REPLACE INTO meta (key, json) VALUES (?, ?)",
            "workoutDraft",
            JSON.stringify(next),
          )
        : conn.runAsync("DELETE FROM meta WHERE key = ?", "workoutDraft"),
    );
  },
  update: (fn: (current: WorkoutDraft) => WorkoutDraft) => {
    if (activeDraft) workoutDraft.set(fn(activeDraft));
  },
};

const aiConfigKey = "aiConfig";
const loadAiConfig = (): AiConfig => {
  try {
    const raw = SecureStore.getItem(aiConfigKey);
    return parseAiConfig(raw ? JSON.parse(raw) : null);
  } catch {
    return { target: "server" };
  }
};
let currentAiConfig: AiConfig = loadAiConfig();
const aiConfigListeners = new Set<() => void>();

export const aiConfig = {
  get: () => currentAiConfig,
  subscribe: (listener: () => void) => {
    aiConfigListeners.add(listener);
    return () => void aiConfigListeners.delete(listener);
  },
  set: (next: AiConfig) => {
    currentAiConfig = next;
    if (next.target === "server" && !next.custom)
      void SecureStore.deleteItemAsync(aiConfigKey).catch(() => {});
    else void SecureStore.setItemAsync(aiConfigKey, JSON.stringify(next)).catch(() => {});
    for (const listener of aiConfigListeners) listener();
  },
};

const metaCache = <T>(key: string, valid: (value: unknown) => value is T) => {
  let current: T | null = null;
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };
  const ready = db.then(async (conn) => {
    try {
      const row = await conn.getFirstAsync<{ json: string }>(
        "SELECT json FROM meta WHERE key = ?",
        key,
      );
      const parsed: unknown = row ? JSON.parse(row.json) : null;
      if (valid(parsed)) {
        current = parsed;
        notify();
      }
    } catch {}
  });
  return {
    ready,
    get: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    set: (next: T | null) => {
      current = next;
      notify();
      void db.then((conn) =>
        next
          ? conn.runAsync(
              "INSERT OR REPLACE INTO meta (key, json) VALUES (?, ?)",
              key,
              JSON.stringify(next),
            )
          : conn.runAsync("DELETE FROM meta WHERE key = ?", key),
      );
    },
  };
};

export const weatherCache = metaCache<WeatherSnapshot>("weatherCache", isWeatherSnapshot);
export const nudgeCache = metaCache<NudgeCache>("nudgeTexts", isNudgeCache);

const local = createStore<Data>({
  load: async () => {
    const rows = await (await db).getAllAsync<{ json: string }>("SELECT json FROM docs");
    return rows.map((row): unknown => JSON.parse(row.json));
  },
  save: async (doc) =>
    void (await (
      await db
    ).runAsync(
      "INSERT OR REPLACE INTO docs (id, json) VALUES (?, ?)",
      doc.id,
      JSON.stringify(doc),
    )),
  clear: async () => void (await (await db).runAsync("DELETE FROM docs")),
});

const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

export const store = {
  ...local,
  put: (data: Data, id?: string) => {
    if (!local.docs().some((doc) => doc.id === id)) animate();
    return local.put(data, id);
  },
  remove: (doc: { id: string }) => {
    animate();
    return local.remove(doc);
  },
};

export const undo = createUndo(store);

export const server = process.env.EXPO_PUBLIC_SERVER_URL || undefined;

export const account = createAccount(store, server, {
  load: async (): Promise<Session | null> =>
    JSON.parse((await SecureStore.getItemAsync("session")) ?? "null"),
  save: (session) =>
    session
      ? SecureStore.setItemAsync("session", JSON.stringify(session))
      : SecureStore.deleteItemAsync("session"),
  loadKey: () => SecureStore.getItemAsync("vault"),
  saveKey: (key) =>
    key ? SecureStore.setItemAsync("vault", key) : SecureStore.deleteItemAsync("vault"),
  loadServer: () => SecureStore.getItemAsync("server"),
  saveServer: (next) =>
    next === null
      ? SecureStore.deleteItemAsync("server")
      : SecureStore.setItemAsync("server", next),
});

AppState.addEventListener("change", (state) => {
  if (state === "active") void account.sync();
});
