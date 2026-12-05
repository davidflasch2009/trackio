import { createAccount, type Session } from "@trackio/core/account";
import type { Data } from "@trackio/core/diary";
import { createStore } from "@trackio/core/store";
import { createUndo } from "@trackio/core/undo";

const db = new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open("trackio", 1);
  open.addEventListener("upgradeneeded", () =>
    open.result.createObjectStore("docs", { keyPath: "id" }),
  );
  open.addEventListener("success", () => resolve(open.result));
  open.addEventListener("error", () => reject(open.error));
});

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

export const account = server
  ? createAccount(store, server, {
      load: async (): Promise<Session | null> =>
        JSON.parse(localStorage.getItem("session") ?? "null"),
      save: async (session) =>
        session
          ? localStorage.setItem("session", JSON.stringify(session))
          : localStorage.removeItem("session"),
    })
  : undefined;

if (account) {
  addEventListener("online", () => void account.sync());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void account.sync();
  });
}
