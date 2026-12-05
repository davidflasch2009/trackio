import { createAccount, type Session } from "@trackio/core/account";
import type { Data } from "@trackio/core/diary";
import { createStore } from "@trackio/core/store";
import { createUndo } from "@trackio/core/undo";
import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync } from "expo-sqlite";
import { AppState } from "react-native";

const db = openDatabaseAsync("trackio.db").then(async (conn) => {
  await conn.execAsync("CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, json TEXT NOT NULL)");
  return conn;
});

export const store = createStore<Data>({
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

export const undo = createUndo(store);

export const server = process.env.EXPO_PUBLIC_SERVER_URL || undefined;

export const account = server
  ? createAccount(store, server, {
      load: async (): Promise<Session | null> =>
        JSON.parse((await SecureStore.getItemAsync("session")) ?? "null"),
      save: (session) =>
        session
          ? SecureStore.setItemAsync("session", JSON.stringify(session))
          : SecureStore.deleteItemAsync("session"),
    })
  : undefined;

if (account)
  AppState.addEventListener("change", (state) => {
    if (state === "active") void account.sync();
  });
