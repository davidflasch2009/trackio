import { createAccount, type Session } from "@trackio/core/account";
import { parseAiConfig, type AiConfig } from "@trackio/core/ai";
import type { Data } from "@trackio/core/diary";
import { createStore } from "@trackio/core/store";
import { createUndo } from "@trackio/core/undo";
import { isWorkoutDraft, type WorkoutDraft } from "@trackio/core/workouts";
import { isWeatherSnapshot, type WeatherSnapshot } from "@trackio/core/weather";

const draftKey = "workoutDraft";
const loadDraft = (): WorkoutDraft | null => {
  try {
    const raw = localStorage.getItem(draftKey);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isWorkoutDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
let activeDraft: WorkoutDraft | null = loadDraft();
const draftListeners = new Set<() => void>();

export const workoutDraft = {
  get: () => activeDraft,
  subscribe: (listener: () => void) => {
    draftListeners.add(listener);
    return () => void draftListeners.delete(listener);
  },
  set: (next: WorkoutDraft | null) => {
    activeDraft = next;
    try {
      if (next) localStorage.setItem(draftKey, JSON.stringify(next));
      else localStorage.removeItem(draftKey);
    } catch {}
    for (const listener of draftListeners) listener();
  },
  update: (fn: (current: WorkoutDraft) => WorkoutDraft) => {
    if (activeDraft) workoutDraft.set(fn(activeDraft));
  },
};

const aiConfigKey = "aiConfig";
const loadAiConfig = (): AiConfig => {
  try {
    const raw = localStorage.getItem(aiConfigKey);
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
    try {
      if (next.target === "server" && !next.custom) localStorage.removeItem(aiConfigKey);
      else localStorage.setItem(aiConfigKey, JSON.stringify(next));
    } catch {}
    for (const listener of aiConfigListeners) listener();
  },
};

const weatherKey = "weatherCache";
const loadWeather = (): WeatherSnapshot | null => {
  try {
    const raw = localStorage.getItem(weatherKey);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isWeatherSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
let currentWeather: WeatherSnapshot | null = loadWeather();
const weatherListeners = new Set<() => void>();

export const weatherCache = {
  get: () => currentWeather,
  subscribe: (listener: () => void) => {
    weatherListeners.add(listener);
    return () => void weatherListeners.delete(listener);
  },
  set: (next: WeatherSnapshot | null) => {
    currentWeather = next;
    try {
      if (next) localStorage.setItem(weatherKey, JSON.stringify(next));
      else localStorage.removeItem(weatherKey);
    } catch {}
    for (const listener of weatherListeners) listener();
  },
};

const db = new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open("trackio", 2);
  open.addEventListener("upgradeneeded", () => {
    if (!open.result.objectStoreNames.contains("docs"))
      open.result.createObjectStore("docs", { keyPath: "id" });
    if (!open.result.objectStoreNames.contains("photos")) open.result.createObjectStore("photos");
  });
  open.addEventListener("success", () => resolve(open.result));
  open.addEventListener("error", () => reject(open.error));
});

const photoRequest = async <R>(
  mode: IDBTransactionMode,
  run: (photos: IDBObjectStore) => IDBRequest<R>,
) => {
  const photos = (await db).transaction("photos", mode).objectStore("photos");
  return new Promise<R>((resolve, reject) => {
    const req = run(photos);
    req.addEventListener("success", () => resolve(req.result));
    req.addEventListener("error", () => reject(req.error));
  });
};

export const photoStore = {
  get: (id: string) => photoRequest<string | undefined>("readonly", (s) => s.get(id)),
  put: async (id: string, dataUrl: string) =>
    void (await photoRequest("readwrite", (s) => s.put(dataUrl, id))),
  remove: async (id: string) => await photoRequest("readwrite", (s) => s.delete(id)),
};

const request = async <R>(
  mode: IDBTransactionMode,
  run: (docs: IDBObjectStore) => IDBRequest<R>,
) => {
  const docs = (await db).transaction("docs", mode).objectStore("docs");
  return new Promise<R>((resolve, reject) => {
    const req = run(docs);
    req.addEventListener("success", () => resolve(req.result));
    req.addEventListener("error", () => reject(req.error));
  });
};

export const store = createStore<Data>({
  load: () => request<unknown[]>("readonly", (docs) => docs.getAll()),
  save: async (doc) => void (await request("readwrite", (docs) => docs.put(doc))),
  clear: async () => await request("readwrite", (docs) => docs.clear()),
});

export const undo = createUndo(store);

const url: unknown = import.meta.env.VITE_SERVER_URL;
export const server = typeof url === "string" && url ? url : undefined;

export const account = createAccount(store, server, {
  load: async (): Promise<Session | null> => JSON.parse(localStorage.getItem("session") ?? "null"),
  save: async (session) =>
    session
      ? localStorage.setItem("session", JSON.stringify(session))
      : localStorage.removeItem("session"),
  loadKey: async () => localStorage.getItem("vault"),
  saveKey: async (key) =>
    key ? localStorage.setItem("vault", key) : localStorage.removeItem("vault"),
  loadServer: async () => localStorage.getItem("server"),
  saveServer: async (next) =>
    next === null ? localStorage.removeItem("server") : localStorage.setItem("server", next),
});

addEventListener("online", () => void account.sync());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void account.sync();
});
