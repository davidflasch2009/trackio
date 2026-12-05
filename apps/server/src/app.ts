import { all, main } from "@trackio/core/nutrients";
import type { Doc } from "@trackio/core/store";
import type { SyncRequest } from "@trackio/core/sync";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { bearer } from "better-auth/plugins";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql, type Kysely } from "kysely";
import { isChat, type Model } from "./ai.ts";

const isDoc = (doc: unknown): doc is Doc<unknown> =>
  typeof doc === "object" &&
  doc !== null &&
  "id" in doc &&
  typeof doc.id === "string" &&
  "updatedAt" in doc &&
  Number.isSafeInteger(doc.updatedAt) &&
  (!("deleted" in doc) || doc.deleted === true) &&
  "data" in doc &&
  typeof doc.data === "object" &&
  doc.data !== null;

const isRequest = (body: unknown): body is SyncRequest<unknown> =>
  typeof body === "object" &&
  body !== null &&
  "since" in body &&
  Number.isSafeInteger(body.since) &&
  "docs" in body &&
  Array.isArray(body.docs) &&
  body.docs.every(isDoc);

const sharedFood = (body: unknown, id: string) => {
  if (typeof body !== "object" || body === null || !("name" in body) || !("per100g" in body))
    return undefined;
  const { name, per100g } = body;
  if (typeof name !== "string" || !name.trim() || name.length > 200) return undefined;
  if (typeof per100g !== "object" || per100g === null) return undefined;
  const values = new Map(Object.entries(per100g));
  const valid = (n: string) => {
    const value: unknown = values.get(n);
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
  };
  if (!main.every(valid)) return undefined;
  const kept = Object.fromEntries(all.filter(valid).map((n) => [n, values.get(n)]));
  return { name: name.trim(), per100g: kept, source: `trackio:${id}` };
};

const aiPerDay = 50;
const aiAtOnce = 3;

export async function createApp(db: Kysely<unknown>, model?: Model) {
  const options = {
    database: { db, type: "postgres" },
    emailAndPassword: { enabled: true },
    user: { deleteUser: { enabled: true } },
    session: { expiresIn: 365 * 24 * 60 * 60 },
    advanced: { disableOriginCheck: true, disableCSRFCheck: true },
    databaseHooks: {
      user: { create: { before: async (user) => ({ data: { ...user, name: user.email } }) } },
    },
    plugins: [bearer()],
  } satisfies BetterAuthOptions;
  await (await getMigrations(options)).runMigrations();
  await sql`create sequence if not exists docs_seq`.execute(db);
  await sql`
    create table if not exists docs (
      user_id text not null references "user" (id) on delete cascade,
      id text not null,
      updated_at bigint not null,
      seq bigint not null,
      doc jsonb not null,
      primary key (user_id, id)
    )
  `.execute(db);
  await sql`create index if not exists docs_user_seq on docs (user_id, seq)`.execute(db);
  await sql`
    create index if not exists docs_products on docs (updated_at)
    where doc -> 'data' ->> 'kind' = 'product' and not doc ? 'deleted'
  `.execute(db);
  const auth = betterAuth(options);
  const asked = new Map<string, number[]>();
  const busy = new Set<string>();

  return new Hono()
    .use("/api/*", cors({ origin: "*", exposeHeaders: ["set-auth-token"] }))
    .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))
    .get("/api/products", async (c) => {
      const words = (c.req.query("q") ?? "").split(/\s+/).filter(Boolean);
      if (words.length === 0) return c.json([]);
      const patterns = words.map((word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`);
      const rows = await sql<{ food: unknown }>`
        select jsonb_build_object(
          'name', doc -> 'data' -> 'food' -> 'name',
          'per100g', doc -> 'data' -> 'food' -> 'per100g',
          'source', 'trackio:' || id
        ) as food
        from docs
        where doc -> 'data' ->> 'kind' = 'product' and not doc ? 'deleted'
          and doc -> 'data' -> 'food' ->> 'name' ilike all (
            select jsonb_array_elements_text(${JSON.stringify(patterns)}::jsonb)
          )
        order by updated_at desc
        limit 20
      `.execute(db);
      return c.json(rows.rows.map((row) => row.food));
    })
    .get("/api/ai", (c) => c.body(null, model ? 204 : 404))
    .post("/api/ai", async (c) => {
      if (!model) return c.body(null, 404);
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      const messages =
        typeof body === "object" && body !== null && "messages" in body && body.messages;
      if (!isChat(messages)) return c.body(null, 400);
      const user = session.user.id;
      const now = Date.now();
      const today = (asked.get(user) ?? []).filter((at) => at > now - 24 * 60 * 60_000);
      if (busy.has(user) || busy.size >= aiAtOnce || today.length >= aiPerDay)
        return c.body(null, 429);
      asked.set(user, [...today, now]);
      busy.add(user);
      const answer = await model(messages.map((m) => ({ role: m.role, content: m.content })))
        .catch(() => undefined)
        .finally(() => busy.delete(user));
      return answer === undefined ? c.body(null, 502) : c.json({ content: answer });
    })
    .post("/api/products/:id", async (c) => {
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      if (!session) return c.body(null, 401);
      const id = c.req.param("id");
      const food = sharedFood(await c.req.json().catch(() => null), id);
      if (!food) return c.body(null, 400);
      const now = Date.now();
      const rows = await sql`
        update docs set
          updated_at = greatest(updated_at + 1, ${now}),
          seq = nextval('docs_seq'),
          doc = jsonb_set(
            jsonb_set(doc, '{data,food}', ${JSON.stringify(food)}::jsonb),
            '{updatedAt}',
            to_jsonb(greatest(updated_at + 1, ${now}))
          )
        where id = ${id} and doc -> 'data' ->> 'kind' = 'product' and not doc ? 'deleted'
        returning id
      `.execute(db);
      return c.body(null, rows.rows.length > 0 ? 204 : 404);
    })
    .post("/api/sync", async (c) => {
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      if (!isRequest(body)) return c.body(null, 400);
      const user = session.user.id;
      const docs = body.docs.map(({ id, updatedAt, deleted, data }) => ({
        id,
        updatedAt,
        ...(deleted && { deleted }),
        data,
      }));
      const rows = await db.transaction().execute(async (tx) => {
        await sql`select pg_advisory_xact_lock(hashtext(${user}))`.execute(tx);
        await sql`
          insert into docs (user_id, id, updated_at, seq, doc)
          select ${user}, e ->> 'id', (e ->> 'updatedAt')::bigint, nextval('docs_seq'), e
          from jsonb_array_elements(${JSON.stringify(docs)}::jsonb) e
          on conflict (user_id, id) do update
          set updated_at = excluded.updated_at, seq = excluded.seq, doc = excluded.doc
          where excluded.updated_at >= docs.updated_at
        `.execute(tx);
        return sql<{ doc: Doc<unknown>; seq: string | number | bigint }>`
          select doc, seq from docs where user_id = ${user} and seq > ${body.since} order by seq
        `.execute(tx);
      });
      return c.json(rows.rows.map(({ doc, seq }) => Object.assign(doc, { seq: Number(seq) })));
    });
}
