import { PGlite } from "@electric-sql/pglite";
import { createStore } from "@trackio/core/store";
import { startSync } from "@trackio/core/sync";
import { Kysely, PGliteDialect, sql } from "kysely";
import { expect, test } from "vite-plus/test";
import { createApp } from "./app.ts";

const db = new Kysely<unknown>({ dialect: new PGliteDialect({ pglite: new PGlite() }) });
const app = await createApp(db);

const post = (path: string, body: object, token?: string | null) =>
  app.request(`http://localhost/api/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });

const signUp = async (email: string) => {
  const login = { email, password: "correct horse" };
  const res = await post("auth/sign-up/email", { ...login, name: "" });
  expect(res.status).toBe(200);
  return { login, token: res.headers.get("set-auth-token") };
};

const device = async (token: string | null, now?: () => number) => {
  const store = createStore<{ ml: number }>({ load: async () => [], save: async () => {} }, now);
  const sync = startSync(store, async (request) => (await post("sync", request, token)).json());
  await store.ready;
  return { store, run: sync.run, stop: sync.stop };
};

const byId = (docs: { id: string }[]) => docs.toSorted((x, y) => x.id.localeCompare(y.id));

test("sign up, log in, delete the account", async () => {
  const { login } = await signUp("a@example.com");

  expect((await post("auth/sign-in/email", { ...login, password: "wrong one" })).status).toBe(401);
  const token = (await post("auth/sign-in/email", login)).headers.get("set-auth-token");
  expect(token).toBeTruthy();

  const me = await device(token);
  await me.store.put({ ml: 250 });
  await me.run();
  me.stop();

  expect((await post("auth/delete-user", { password: "wrong one" }, token)).status).toBe(400);
  expect((await post("auth/delete-user", { password: login.password }, token)).status).toBe(200);
  expect((await post("auth/sign-in/email", login)).status).toBe(401);
  const left = await sql<{ n: number }>`select count(*)::int as n from docs`.execute(db);
  expect(left.rows[0]?.n).toBe(0);
});

test("2 devices converge on the newest change per doc, deletes included", async () => {
  const { token } = await signUp("b@example.com");
  let clockA = 100;
  let clockB = 200;
  const a = await device(token, () => clockA++);
  const b = await device(token, () => clockB++);

  await a.store.put({ ml: 250 }, "water");
  await a.store.put({ ml: 500 }, "older");
  await b.store.put({ ml: 750 }, "older");
  await a.run();
  await b.run();
  await a.run();
  expect(byId(a.store.docs())).toEqual(byId(b.store.docs()));
  expect(b.store.docs().find((doc) => doc.id === "older")?.data.ml).toBe(750);

  await b.store.remove(b.store.docs().find((doc) => doc.id === "water")!);
  await b.run();
  await a.run();
  expect(a.store.docs().map((doc) => doc.id)).toEqual(["older"]);
  expect(a.store.pending()).toEqual([]);
  a.stop();
  b.stop();

  const other = await device((await signUp("c@example.com")).token);
  await other.run();
  other.stop();
  expect(other.store.docs()).toEqual([]);
});

test("sync refuses requests without a session or with a bad body", async () => {
  const { token } = await signUp("d@example.com");
  expect((await post("sync", { since: 0, docs: [] })).status).toBe(401);
  expect((await post("sync", { since: 0, docs: [{ id: 1 }] }, token)).status).toBe(400);
});
