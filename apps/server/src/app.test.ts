import { createECDH, randomBytes } from "node:crypto";
import { chatLimit } from "@trackio/core/ai";
import { PGlite } from "@electric-sql/pglite";
import { createAccount, type Session } from "@trackio/core/account";
import { createStore, type Stored } from "@trackio/core/store";
import { Kysely, PGliteDialect, sql } from "kysely";
import { expect, test } from "vite-plus/test";
import type { Chat } from "./ai.ts";
import { createApp } from "./app.ts";

const db = new Kysely<unknown>({ dialect: new PGliteDialect({ pglite: new PGlite() }) });
const app = await createApp(db);

const post = (path: string, body: object, token?: string | null) =>
  app.request(`http://localhost/api/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://elsewhere.example",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });

const signUp = async (email: string) => {
  const login = { email, password: "correct horse" };
  const res = await post("auth/sign-up/email", { ...login, name: "" });
  expect(res.status).toBe(200);
  return login;
};

const tokenOf = async (name: string) =>
  (
    await post("auth/sign-up/email", {
      email: `${name}@example.com`,
      password: "correct horse",
      name: "",
    })
  ).headers.get("set-auth-token");

const device = async (
  login?: { email: string; password: string },
  now?: () => number,
  server = app,
) => {
  let saved: Stored<{ ml?: number; kind?: string; day?: string }>[] = [];
  let session: Session | null = null;
  let key: string | null = null;
  let online = true;
  const store = createStore<{ ml?: number; kind?: string; day?: string }>(
    {
      load: async () => saved,
      save: async (doc) => void (saved = [...saved.filter((d) => d.id !== doc.id), doc]),
      clear: async () => void (saved = []),
    },
    now,
  );
  const account = createAccount(
    store,
    "http://localhost",
    {
      load: async () => session,
      save: async (next) => void (session = next),
      loadKey: async () => key,
      saveKey: async (next) => void (key = next),
    },
    async (url, init) => {
      if (!online) throw new TypeError("offline");
      return server.request(url, init);
    },
  );
  await store.ready;
  await account.ready;
  if (login) await account.logIn(login.email, login.password);
  return {
    store,
    account,
    saved: () => saved,
    session: () => session,
    online: (next: boolean) => void (online = next),
  };
};

const friend = async (name: string) =>
  (await device(await signUp(`${name}@friends.example`))).account;

const search = async (q: string) =>
  (await app.request(`http://localhost/api/products?${new URLSearchParams({ q })}`)).json();

const byId = <T extends { id: string }>(docs: T[]) =>
  docs.toSorted((x, y) => x.id.localeCompare(y.id));

test("signing up moves local docs into the account, deleting it empties server and device", async () => {
  const me = await device();
  await me.store.put({ ml: 250 }, "water");
  await me.account.signUp("a@example.com", "correct horse");
  await me.account.sync();
  expect(me.store.pending()).toEqual([]);
  expect(me.account.state()).toMatchObject({ session: { email: "a@example.com" } });

  const again = await device();
  await expect(again.account.signUp("a@example.com", "correct horse")).rejects.toMatchObject({
    status: 422,
  });
  await expect(again.account.logIn("a@example.com", "wrong one")).rejects.toMatchObject({
    status: 401,
  });
  await again.account.logIn("a@example.com", "correct horse");
  await again.account.sync();
  expect(again.store.docs().map((doc) => doc.id)).toEqual(["water"]);

  await expect(me.account.deleteAccount("wrong one")).rejects.toMatchObject({ status: 400 });
  await me.account.deleteAccount("correct horse");
  expect(me.store.docs()).toEqual([]);
  expect(me.saved()).toEqual([]);
  expect(me.session()).toBeNull();
  const left = await sql<{ n: number }>`select count(*)::int as n from docs`.execute(db);
  expect(left.rows[0]?.n).toBe(0);

  await again.account.sync();
  expect(again.account.state()).toEqual({ session: null });
  expect(again.store.docs()).toEqual([]);
});

test("2 devices converge on the newest change per doc, deletes included", async () => {
  const login = await signUp("b@example.com");
  let clockA = 100;
  let clockB = 200;
  const a = await device(login, () => clockA++);
  const b = await device(login, () => clockB++);

  await a.store.put({ ml: 250 }, "water");
  await a.store.put({ ml: 500 }, "older");
  await b.store.put({ ml: 750 }, "older");
  await a.account.sync();
  await b.account.sync();
  await a.account.sync();
  expect(byId(a.store.docs())).toEqual(byId(b.store.docs()));
  expect(b.store.docs().find((doc) => doc.id === "older")?.data.ml).toBe(750);

  await b.store.remove(b.store.docs().find((doc) => doc.id === "water")!);
  await b.account.sync();
  await a.account.sync();
  expect(a.store.docs().map((doc) => doc.id)).toEqual(["older"]);
  expect(a.store.pending()).toEqual([]);
  const tomb = await sql<{ doc: object }>`select doc from docs where id = 'water'`.execute(db);
  expect(tomb.rows[0]?.doc).not.toHaveProperty("data");

  await a.account.logOut();
  expect(a.store.docs()).toEqual([]);
  expect(a.session()).toBeNull();
  await b.account.logOut();

  const other = await device(await signUp("c@example.com"));
  await other.account.sync();
  expect(other.store.docs()).toEqual([]);
  await other.account.logOut();
});

test("logging in keeps the account's version of docs the device also has, pushes the rest", async () => {
  const login = await signUp("p@example.com");
  const old = await device(login, () => 100);
  await old.store.put({ ml: 1 }, "profile");
  await old.account.sync();

  const fresh = await device(undefined, () => 500);
  await fresh.store.put({ ml: 2 }, "profile");
  await fresh.store.put({ ml: 3 }, "mine");
  await fresh.account.logIn(login.email, login.password);
  await fresh.account.sync();
  await old.account.sync();
  for (const one of [old, fresh])
    expect(byId(one.store.docs()).map((doc) => [doc.id, doc.data.ml])).toEqual([
      ["mine", 3],
      ["profile", 1],
    ]);
});

test("sync moves more docs than fit in one request or answer", async () => {
  const login = await signUp("q@example.com");
  const a = await device(login);
  await Promise.all(Array.from({ length: 620 }, (_, i) => a.store.put({ ml: i }, `w${i}`)));
  await a.account.sync();
  expect(a.store.pending()).toEqual([]);
  const b = await device(login);
  expect(b.store.docs()).toHaveLength(620);
});

test("logging out offline keeps unsynced changes, a lost session ends it", async () => {
  const me = await device(await signUp("d@example.com"));
  await me.account.sync();
  me.online(false);
  await me.store.put({ ml: 250 });
  await expect(me.account.logOut()).rejects.toMatchObject({ status: 409 });
  expect(me.account.state().error).toBe("account.offline");
  expect(me.store.pending()).toHaveLength(1);

  me.online(true);
  await sql`delete from session`.execute(db);
  await me.account.sync();
  expect(me.session()).toBeNull();
  expect(me.store.docs()).toEqual([]);
});

test("auth sets no cookie and sync takes none", async () => {
  const res = await post("auth/sign-up/email", {
    email: "r@example.com",
    password: "correct horse",
    name: "",
  });
  expect(res.headers.get("set-cookie")).toBeNull();
  const token = res.headers.get("set-auth-token");
  expect(token).toBeTruthy();
  const withCookie = await app.request("http://localhost/api/sync", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `better-auth.session_token=${token}`,
    },
    body: JSON.stringify({ since: 0, docs: [] }),
  });
  expect(withCookie.status).toBe(401);
});

test("sync refuses requests without a session or with a bad body", async () => {
  const me = await device(await signUp("e@example.com"));
  const token = me.session()?.token;
  expect((await post("sync", { since: 0, docs: [] })).status).toBe(401);
  expect((await post("sync", { since: 0, docs: [{ id: 1 }] }, token)).status).toBe(400);
  const many = Array.from({ length: 51 }, (_, i) => ({ id: `${i}`, updatedAt: 1, data: {} }));
  expect((await post("sync", { since: 0, docs: many }, token)).status).toBe(400);
  const huge = [{ id: "x", updatedAt: 1, data: { note: "x".repeat(6_000_000) } }];
  expect((await post("sync", { since: 0, docs: huge }, token)).status).toBe(413);
  await me.account.logOut();
});

test("anyone finds products shared through sync by every word of their name, deleted ones not", async () => {
  const me = await device(await signUp("f@example.com"));
  const token = me.session()?.token;
  const per100g = { kcal: 46, protein: 1, carbs: 7, fat: 1.5 };
  const product = (id: string, name: string, deleted?: true) => ({
    id,
    updatedAt: 1,
    ...(deleted && { deleted }),
    data: { kind: "product", food: { name, per100g, source: "bls:fake" } },
  });
  const docs = [
    product("oat", "Haferdrink Barista"),
    product("gone", "Haferdrink alt", true),
    { id: "entry", updatedAt: 1, data: { kind: "food", food: { name: "Haferdrink", per100g } } },
  ];
  expect((await post("sync", { since: 0, docs }, token)).status).toBe(200);
  expect(await search("barista HAFER")).toEqual([
    { name: "Haferdrink Barista", per100g, source: "trackio:oat" },
  ]);
  expect(await search("  ")).toEqual([]);
  expect(await search("milch")).toEqual([]);
  await me.account.logOut();
});

test("the ai route passes signed-in chats to the model and tells clients whether it exists", async () => {
  const seen: Chat[] = [];
  const smart = await createApp(
    db,
    async (messages) => {
      seen.push(messages);
      if (messages[0]?.content === "fail") throw new Error("model down");
      return "Oats with berries.";
    },
    { model: "gemma-4-e4b", host: "ki.anien.me:8443" },
  );
  const me = await device(await signUp("g@example.com"), undefined, smart);
  const token = me.session()?.token;
  expect((await smart.request("http://localhost/api/ai")).status).toBe(401);
  expect(await me.account.aiInfo()).toEqual({
    available: true,
    model: "gemma-4-e4b",
    host: "ki.anien.me:8443",
  });
  const question = { role: "user", content: "Dinner?" } as const;
  expect(await me.account.ask([{ ...question, extra: 1 } as typeof question])).toBe(
    "Oats with berries.",
  );
  expect(seen).toEqual([[question]]);
  await expect(me.account.ask([{ role: "user", content: "fail" }])).rejects.toMatchObject({
    status: 502,
  });
  const ask = (body: object, auth?: string) =>
    smart.request("http://localhost/api/ai", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(auth && { authorization: `Bearer ${auth}` }),
      },
      body: JSON.stringify(body),
    });
  expect((await ask({ messages: [question] })).status).toBe(401);
  expect((await ask({ messages: [] }, token)).status).toBe(400);
  expect((await ask({ messages: [{ role: "tool", content: "x" }] }, token)).status).toBe(400);
  expect(
    (await ask({ messages: [{ role: "user", content: "x".repeat(100_001) }] }, token)).status,
  ).toBe(400);
  const photo = `data:image/jpeg;base64,${"A".repeat(chatLimit.size - 100)}`;
  const big = [{ role: "user", content: [{ type: "image_url", image_url: { url: photo } }] }];
  expect((await ask({ messages: big }, token)).status).toBe(200);
  expect(await (await device()).account.aiInfo()).toEqual({ available: false });
  expect((await post("ai", { messages: [question] }, token)).status).toBe(404);
  await me.account.logOut();
});

test("the ai route lets each user ask one question at a time, 50 answers a day, and 3 users at once", async () => {
  const gate = Promise.withResolvers<void>();
  const threeBusy = Promise.withResolvers<void>();
  let started = 0;
  const slow = await createApp(db, async (messages) => {
    if (messages[0]?.content === "fail") throw new Error("model down");
    if (++started === 3) threeBusy.resolve();
    await gate.promise;
    return "ok";
  });
  const ask = async (token?: string | null, content = "Lunch?") =>
    (
      await slow.request("http://localhost/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: [{ role: "user", content }] }),
      })
    ).status;
  const asks = async (token: string | null | undefined, n: number): Promise<number[]> =>
    n === 0 ? [] : [await ask(token), ...(await asks(token, n - 1))];
  const [a, b, c, d] = await Promise.all(["j", "k", "l", "m"].map(tokenOf));
  const first = Promise.all([ask(a), ask(b), ask(c)]);
  await threeBusy.promise;
  expect(await ask(a)).toBe(429);
  expect(await ask(d)).toBe(429);
  gate.resolve();
  expect(await first).toEqual([200, 200, 200]);
  expect(await ask(d, "fail")).toBe(502);
  expect(await asks(a, 50)).toEqual([...Array.from({ length: 49 }, () => 200), 429]);
  expect(await asks(d, 51)).toEqual([...Array.from({ length: 50 }, () => 200), 429]);
});

test("any signed-in user edits a shared product; the owner gets the change, the latest edit wins", async () => {
  const owner = await device(await signUp("h@example.com"));
  const other = await device(await signUp("i@example.com"));
  const per100g = { kcal: 46, protein: 1, carbs: 7, fat: 1.5 };
  const food = { name: "Dinkelmilch", per100g, source: "trackio:spelt" };
  const product = { id: "spelt", updatedAt: 1, data: { kind: "product", food } };
  const token = other.session()?.token;
  expect((await post("sync", { since: 0, docs: [product] }, owner.session()?.token)).status).toBe(
    200,
  );

  const edited = {
    ...food,
    name: "Dinkelmilch Barista",
    per100g: { ...per100g, kcal: 60, fiber: 0.8 },
  };
  const withJunk = { ...edited, per100g: { ...edited.per100g, bogus: 1 } };
  expect((await post("products/spelt", withJunk, token)).status).toBe(204);
  expect(await search("dinkelmilch")).toEqual([edited]);
  await owner.account.sync();
  expect(owner.store.docs().find((doc) => doc.id === "spelt")?.data).toEqual({
    kind: "product",
    food: edited,
  });

  await other.account.editProduct({ ...edited, name: "Dinkelmilch Light" });
  expect(await search("dinkelmilch")).toEqual([{ ...edited, name: "Dinkelmilch Light" }]);

  expect((await post("products/spelt", { name: " ", per100g }, token)).status).toBe(400);
  expect((await post("products/spelt", { name: "x", per100g: { kcal: 1 } }, token)).status).toBe(
    400,
  );
  expect((await post("products/missing", food, token)).status).toBe(404);
  expect((await post("products/spelt", food)).status).toBe(401);
  await owner.account.logOut();
  await other.account.logOut();
});

test("health answers 200 while Postgres answers, 503 once it is gone", async () => {
  const pglite = new PGlite();
  const own = await createApp(new Kysely<unknown>({ dialect: new PGliteDialect({ pglite }) }));
  expect((await own.request("http://localhost/api/health")).status).toBe(200);
  await pglite.close();
  expect((await own.request("http://localhost/api/health")).status).toBe(503);
});

test("sensitive docs sync only sealed and open on another device with the right passphrase", async () => {
  const login = await signUp("vault@example.com");
  const a = await device(login);
  await a.store.put({ kind: "health", day: "2026-12-01" }, "h1");
  await a.store.put({ ml: 300 }, "water");
  await a.account.sync();
  expect(a.store.pending().map((doc) => doc.id)).toEqual(["h1"]);
  await a.account.logOut().catch(() => {});
  expect(a.account.state().session).not.toBeNull();

  await a.account.unlock("correct battery");
  expect(a.account.encrypted()).toBe(true);
  expect(a.store.pending()).toEqual([]);
  const row = await sql<{ doc: object }>`select doc from docs where id = 'h1'`.execute(db);
  expect(JSON.stringify(row.rows[0]?.doc)).not.toContain("2026-12-01");

  const b = await device(login);
  expect(b.store.docs().map((doc) => doc.id)).toEqual(["water"]);
  await expect(b.account.unlock("wrong battery")).rejects.toMatchObject({ status: 423 });
  expect(b.account.encrypted()).toBe(false);
  await b.account.unlock("correct battery");
  expect(b.store.docs().find((doc) => doc.id === "h1")?.data).toEqual({
    kind: "health",
    day: "2026-12-01",
  });
  await b.account.logOut();
  expect(b.account.encrypted()).toBe(false);
  await a.account.logOut();
});

test("friends find each other by name or invite link, accept, remove and never see emails", async () => {
  const luca = await friend("luca");
  const luna = await friend("luna");
  const mia = await friend("mia");
  const fresh = await luca.friends();
  expect(fresh).toMatchObject({ name: null, friends: [], incoming: [], outgoing: [] });
  expect(fresh.invite).toMatch(/^[a-f0-9]{32}$/);
  await expect(luca.friends("add", { name: "luna" })).rejects.toMatchObject({ status: 403 });
  await expect(luca.friends("name", { name: "Luca" })).rejects.toMatchObject({ status: 400 });
  await luca.friends("name", { name: "luca" });
  await expect(luna.friends("name", { name: "luca" })).rejects.toMatchObject({ status: 422 });
  await luna.friends("name", { name: "luna" });
  await mia.friends("name", { name: "mia" });

  await expect(luca.friends("add", { name: "nobody" })).rejects.toMatchObject({ status: 404 });
  await expect(luca.friends("add", { name: "luca" })).rejects.toMatchObject({ status: 404 });
  const asked = await luca.friends("add", { name: "luna" });
  expect(asked.outgoing.map((f) => f.name)).toEqual(["luna"]);
  const lunaSees = await luna.friends();
  expect(lunaSees.incoming.map((f) => f.name)).toEqual(["luca"]);
  expect(JSON.stringify(lunaSees)).not.toContain("@");
  const accepted = await luna.friends("accept", { id: lunaSees.incoming[0]!.id });
  expect(accepted).toMatchObject({ friends: [{ name: "luca" }], incoming: [] });
  expect(await luca.friends()).toMatchObject({ friends: [{ name: "luna" }], outgoing: [] });

  const { invite } = await mia.friends();
  await mia.friends("invite");
  await expect(luca.friends("add", { invite })).rejects.toMatchObject({ status: 404 });
  const linked = await luca.friends("add", { invite: (await mia.friends()).invite });
  expect(linked.friends.map((f) => f.name)).toEqual(["luna", "mia"]);
  await expect(luca.friends("accept", { id: "nobody" })).rejects.toMatchObject({ status: 404 });

  await luna.friends("remove", { id: accepted.friends[0]!.id });
  expect((await luca.friends()).friends.map((f) => f.name)).toEqual(["mia"]);
  await luca.friends("add", { name: "luna" });
  await luca.friends("remove", { id: (await luca.friends()).outgoing[0]!.id });
  expect((await luna.friends()).incoming).toEqual([]);

  await mia.deleteAccount("correct horse");
  expect((await luca.friends()).friends).toEqual([]);
});

test("a friend sees only the categories shared with them, on the asked day", async () => {
  const noah = await friend("noah");
  const ella = await friend("ella");
  const stranger = await friend("stranger");
  await noah.friends("name", { name: "noah" });
  await ella.friends("name", { name: "ella" });
  await stranger.friends("name", { name: "stranger" });
  const { invite } = await ella.friends();
  const noahId = (await ella.friends("add", { name: "noah" })).outgoing[0]!.id;
  const ellaId = (await noah.friends("add", { invite })).friends[0]!.id;
  const day = "2026-12-13";
  const docs = [
    { kind: "water", day, ml: 250 },
    { kind: "water", day: "2026-12-12", ml: 500 },
    { kind: "weight", day, kg: 70 },
    { kind: "supplement", name: "Iron", stock: { count: 3, at: 1 } },
    { kind: "intake", day, supplement: "iron", doses: 1, at: 1 },
    { kind: "sealed", box: "00" },
    {
      kind: "sharing",
      all: ["water", "supplements"],
      friends: { [noahId]: ["water", "supplements", "weight"] },
    },
  ];
  const ids = ["w1", "w2", "kg", "iron", "take", "secret", "sharing"];
  await post(
    "sync",
    { since: 0, docs: docs.map((data, i) => ({ id: ids[i], updatedAt: 1, data })) },
    ella.state().session?.token,
  );
  await post(
    "sync",
    { since: 0, docs: [{ id: "w1", updatedAt: 2, deleted: true }] },
    ella.state().session?.token,
  );

  const seen = await noah.friendDay(ellaId, day);
  expect(seen.categories).toEqual(["water", "weight", "supplements"]);
  expect(seen.docs.map((doc) => doc.id).toSorted()).toEqual(["iron", "kg", "take"]);
  expect(seen.docs.find((doc) => doc.id === "iron")?.data).toEqual({
    kind: "supplement",
    name: "Iron",
  });

  await post(
    "sync",
    {
      since: 0,
      docs: [
        { id: "sharing", updatedAt: 3, data: { kind: "sharing", all: ["water"], friends: {} } },
      ],
    },
    ella.state().session?.token,
  );
  await post(
    "sync",
    { since: 0, docs: [{ id: "w3", updatedAt: 3, data: { kind: "water", day, ml: 300 } }] },
    ella.state().session?.token,
  );
  expect(await noah.friendDay(ellaId, day)).toMatchObject({
    categories: ["water"],
    docs: [{ id: "w3", data: { kind: "water", ml: 300 } }],
  });
  expect(await noah.feed(day)).toMatchObject([
    { id: ellaId, name: "ella", categories: ["water"], docs: [{ id: "w3" }] },
  ]);
  expect(await stranger.feed(day)).toEqual([]);
  expect((await noah.feed(day, 2))[0]?.docs.map((doc) => doc.id).toSorted()).toEqual(["w2", "w3"]);
  await expect(noah.feed(day, 15)).rejects.toMatchObject({ status: 400 });
  await expect(stranger.friendDay(ellaId, day)).rejects.toMatchObject({ status: 404 });
  await expect(noah.friendDay(ellaId, "today")).rejects.toMatchObject({ status: 400 });
  await noah.friends("remove", { id: ellaId });
  await expect(noah.friendDay(ellaId, day)).rejects.toMatchObject({ status: 404 });
});

test("friends comment on and cheer for a day, only with each other, and can take it back", async () => {
  const ava = await friend("ava");
  const ben = await friend("ben");
  const cy = await friend("cy");
  await ava.friends("name", { name: "ava" });
  await ben.friends("name", { name: "ben" });
  await cy.friends("name", { name: "cyd" });
  const { invite } = await ava.friends();
  const avaId = (await ben.friends("add", { invite })).friends[0]!.id;
  const benId = (await ava.friends()).friends[0]!.id;
  const day = "2026-12-13";

  await expect(ben.notes(avaId, day, { text: " " })).rejects.toMatchObject({ status: 400 });
  await expect(cy.notes(avaId, day, { text: "hi" })).rejects.toMatchObject({ status: 404 });
  await ben.notes(avaId, day, { text: "That pasta looks great!" });
  const talk = await ava.notes(benId, day, { cheer: "proud" });
  expect(
    talk.map(({ text, cheer, from }) => [from === benId ? "ben" : "ava", text ?? cheer]),
  ).toEqual([
    ["ben", "That pasta looks great!"],
    ["ava", "proud"],
  ]);
  expect(await ben.notes(avaId, "2026-12-12")).toEqual([]);
  expect(await ava.inbox()).toMatchObject([{ name: "ben", day, text: "That pasta looks great!" }]);
  expect(await cy.inbox()).toEqual([]);
  expect((await ava.friends()).unread).toBe(1);
  expect((await ava.friends("seen")).unread).toBe(0);
  expect((await ben.friends()).unread).toBe(1);

  await expect(ava.deleteNote(talk[0]!.id)).rejects.toMatchObject({ status: 404 });
  await ben.deleteNote(talk[0]!.id);
  expect((await ava.notes(benId, day)).map((note) => note.cheer)).toEqual(["proud"]);

  await ben.friends("remove", { id: avaId });
  expect(await ben.inbox()).toEqual([]);
  await expect(ben.notes(avaId, day)).rejects.toMatchObject({ status: 404 });
});

const keys = () => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: randomBytes(16).toString("base64url"),
  };
};

test("friends get a push for requests and notes, and gone subscriptions are dropped", async () => {
  const pushed: { url: string; auth: string }[] = [];
  const pushApp = await createApp(db, undefined, undefined, undefined, {
    subject: "mailto:push@example.com",
    send: async (url, init) => {
      pushed.push({ url, auth: new Headers(init.headers).get("authorization") ?? "" });
      return { status: url.endsWith("/gone") ? 410 : 201 };
    },
  });
  const pushPost = (path: string, body: object, token?: string | null) =>
    pushApp.request(`http://localhost/api/${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
  const dana = (await device(await signUp("dana@push.example"), undefined, pushApp)).account;
  const eli = (await device(await signUp("eli@push.example"), undefined, pushApp)).account;
  await dana.friends("name", { name: "dana" });
  await eli.friends("name", { name: "eli" });
  const token = eli.state().session?.token;
  expect(
    (await pushPost("push/subscribe", { endpoint: "https://evil.example/x", ...keys() }, token))
      .status,
  ).toBe(400);
  expect(
    (await pushPost("push/subscribe", { endpoint: "https://fcm.googleapis.com/x", ...keys() }))
      .status,
  ).toBe(401);
  const endpoint = "https://fcm.googleapis.com/fcm/send/eli";
  expect(
    (await pushPost("push/subscribe", { endpoint, ...keys(), language: "de" }, token)).status,
  ).toBe(204);
  const { key } = await (await pushApp.request("http://localhost/api/push/key")).json();
  expect(key).toMatch(/^[\w-]{87}$/);

  const { outgoing } = await dana.friends("add", { name: "eli" });
  await expect.poll(() => pushed.length).toBe(1);
  expect(pushed[0]).toMatchObject({ url: endpoint, auth: expect.stringContaining(`k=${key}`) });
  await eli.friends("accept", { id: (await eli.friends()).incoming[0]!.id });
  await dana.notes(outgoing[0]!.id, "2026-12-13", { cheer: "cheer" });
  await expect.poll(() => pushed.length).toBe(2);
  await dana.friends("add", { name: "eli" });

  await pushPost("push/unsubscribe", { endpoint }, token);
  await pushPost(
    "push/subscribe",
    { endpoint: "https://fcm.googleapis.com/gone", ...keys() },
    token,
  );
  await dana.notes(outgoing[0]!.id, "2026-12-13", { text: "Run tomorrow?" });
  await expect.poll(() => pushed.at(-1)?.url).toBe("https://fcm.googleapis.com/gone");
  await expect
    .poll(
      async () =>
        (await sql<{ n: number }>`select count(*)::int as n from push_subs`.execute(db)).rows[0]?.n,
    )
    .toBe(0);
  expect(pushed.map(({ url }) => url.split("/").at(-1))).toEqual(["eli", "eli", "gone"]);
});

test("barcode products write to Open Food Facts when configured, with auth, validation and a daily limit", async () => {
  const per100g = { kcal: 46, protein: 1, carbs: 7, fat: 1.5 };
  const food = { name: "Haferdrink", per100g, source: "barcode:40084107" };
  const unconfigured = await device(await signUp("off-none@example.com"));
  expect(
    (
      await post(
        "off/products",
        { code: "40084107", name: "Haferdrink", per100g },
        unconfigured.session()?.token,
      )
    ).status,
  ).toBe(404);
  await unconfigured.account.logOut();

  const written: { code: string; name: string; per100g: object }[] = [];
  let fail = false;
  const offApp = await createApp(
    db,
    undefined,
    undefined,
    undefined,
    undefined,
    async (code, item) => {
      if (fail) throw new Error("off down");
      written.push({ code, name: item.name, per100g: item.per100g });
    },
  );
  const offPost = (body: object, token?: string | null) =>
    offApp.request("http://localhost/api/off/products", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });

  const user = await device(await signUp("off-user@example.com"), undefined, offApp);
  const token = user.session()?.token;

  await user.account.publishOffProduct(food);
  await user.account.publishOffProduct({ name: "No barcode", per100g });
  expect(written).toEqual([{ code: "40084107", name: "Haferdrink", per100g }]);

  expect((await offPost({ code: "40084107", name: "Haferdrink", per100g })).status).toBe(401);
  expect((await offPost({ code: "123", name: "Haferdrink", per100g }, token)).status).toBe(400);
  expect((await offPost({ code: "40084107", name: " ", per100g }, token)).status).toBe(400);

  fail = true;
  expect((await offPost({ code: "40084107", name: "Haferdrink", per100g }, token)).status).toBe(
    502,
  );
  fail = false;

  const statuses = await Promise.all(
    Array.from(
      { length: 20 },
      async () => (await offPost({ code: "40084107", name: "Haferdrink", per100g }, token)).status,
    ),
  );
  expect(statuses.filter((status) => status === 204)).toHaveLength(19);
  expect(statuses.filter((status) => status === 429)).toHaveLength(1);
  await user.account.logOut();
});

const encryptedDevice = async (name: string) => {
  let saved: Stored<Record<string, unknown>>[] = [];
  let session: Session | null = null;
  let key: string | null = null;
  const store = createStore<Record<string, unknown>>({
    load: async () => saved,
    save: async (doc) => void (saved = [...saved.filter((d) => d.id !== doc.id), doc]),
    clear: async () => void (saved = []),
  });
  const account = createAccount(
    store,
    "http://localhost",
    {
      load: async () => session,
      save: async (next) => void (session = next),
      loadKey: async () => key,
      saveKey: async (next) => void (key = next),
    },
    async (url, init) => app.request(url, init),
  );
  await account.ready;
  await account.signUp(`${name}@example.com`, "correct horse");
  await account.friends("name", { name });
  return { store, account };
};

test("encrypted categories seal per friend, stay unreadable on the server, and drop on revoke", async () => {
  const alice = await encryptedDevice("alice.enc");
  const bob = await encryptedDevice("bob.enc");
  const carol = await encryptedDevice("carol.enc");

  await alice.account.unlock("alice vault");
  await bob.account.unlock("bob vault");
  await carol.account.unlock("carol vault");

  const { invite } = await alice.account.friends();
  const aliceId = (await bob.account.friends("add", { invite })).friends[0]!.id;
  await carol.account.friends("add", { invite });
  const aliceFriends = (await alice.account.friends()).friends;
  const bobId = aliceFriends.find((f) => f.name === "bob.enc")!.id;
  const carolId = aliceFriends.find((f) => f.name === "carol.enc")!.id;

  const day = "2026-12-13";
  await alice.store.put(
    {
      kind: "health",
      day,
      sleepHours: 7.5,
      steps: 9000,
      sex: ["22:00"],
      sexNote: "secret-intimate",
    },
    `health:${day}`,
  );
  await alice.store.put(
    { kind: "habit", name: "Meditate", goal: "build", perWeek: 7, from: "2026-12-01" },
    "habit:1",
  );
  await alice.store.put({ kind: "habitDay", habit: "habit:1", day, count: 1 }, "hd:1");
  await alice.store.put(
    { kind: "bowel", day, time: "08:30", consistency: "normal", bristol: 4 },
    "bowel:1",
  );
  await alice.store.put(
    { kind: "urine", day, time: "09:00", amount: "normal", color: "clear" },
    "urine:1",
  );
  await alice.store.put(
    {
      kind: "blood",
      day,
      lab: "Lab A",
      results: [{ marker: "ferritin", value: 65, unit: "ng/mL" }],
    },
    "blood:1",
  );
  await alice.store.put(
    {
      kind: "sharing",
      all: ["meals"],
      friends: { [bobId]: ["health", "habits", "digestion", "urine", "blood"] },
    },
    "sharing",
  );
  await alice.account.sync();
  await alice.account.syncFriendShares(true);

  const rawRows = await sql<{ friend_id: string; box: string }>`
    select friend_id, box from friend_docs where owner_id = ${aliceId}
  `.execute(db);
  expect(rawRows.rows).toHaveLength(6);
  expect(rawRows.rows.every((r) => r.friend_id === bobId)).toBe(true);
  expect(JSON.stringify(rawRows.rows)).not.toContain("Meditate");
  expect(JSON.stringify(rawRows.rows)).not.toContain("secret-intimate");
  expect(JSON.stringify(rawRows.rows)).not.toContain("Lab A");

  const bobSeen = await bob.account.friendDay(aliceId, day);
  expect(bobSeen.categories).toEqual(["health", "habits", "digestion", "urine", "blood"]);
  expect(bobSeen.docs.map((d) => d.data.kind).toSorted()).toEqual([
    "blood",
    "bowel",
    "habit",
    "habitDay",
    "health",
    "urine",
  ]);
  expect(bobSeen.docs.find((d) => d.data.kind === "health")?.data).not.toHaveProperty("sex");

  const bobFeed = await bob.account.feed(day);
  expect(bobFeed[0]?.docs.some((d) => d.data.kind === "habit")).toBe(true);

  const carolSeen = await carol.account.friendDay(aliceId, day);
  expect(carolSeen.categories).toEqual(["meals"]);
  expect(carolSeen.docs).toEqual([]);
  expect(carolSeen.sealed ?? []).toEqual([]);

  await alice.store.put(
    { kind: "sharing", all: ["meals"], friends: { [bobId]: ["habits"] } },
    "sharing",
  );
  await alice.account.sync();
  await alice.account.syncFriendShares(true);
  const afterUnshare = await bob.account.friendDay(aliceId, day);
  expect(afterUnshare.categories).toEqual(["habits"]);
  expect(afterUnshare.docs.map((d) => d.data.kind).toSorted()).toEqual(["habit", "habitDay"]);

  await alice.account.friends("remove", { id: bobId });
  const remaining = await sql<{ n: number }>`
    select count(*)::int as n from friend_docs where owner_id = ${aliceId} and friend_id = ${bobId}
  `.execute(db);
  expect(remaining.rows[0]?.n).toBe(0);

  await expect(bob.account.friendDay(aliceId, day)).rejects.toMatchObject({ status: 404 });
  expect(carolId).toBeTruthy();
});
