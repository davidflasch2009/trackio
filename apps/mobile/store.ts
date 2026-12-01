import type { Data } from "@trackio/core/diary";
import { createStore, type Doc } from "@trackio/core/store";
import { openDatabaseAsync } from "expo-sqlite";

const db = openDatabaseAsync("trackio.db").then(async (conn) => {
  await conn.execAsync("CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, json TEXT NOT NULL)");
  return conn;
});

export const store = createStore<Data>({
  load: async () => {
    const rows = await (await db).getAllAsync<{ json: string }>("SELECT json FROM docs");
    return rows.map((row): Doc<Data> => JSON.parse(row.json));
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
