import { chatLimit } from "@trackio/core/ai";
import { all, main } from "@trackio/core/nutrients";
import { isStored, maxDocLength, type Stored } from "@trackio/core/store";
import { batch, page, type SyncRequest } from "@trackio/core/sync";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { bearer } from "better-auth/plugins";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { sql, type Kysely } from "kysely";
import { isChat, type AiInfo, type Model } from "./ai.ts";

const isRequest = (body: unknown): body is SyncRequest<unknown> =>
  typeof body === "object" &&
  body !== null &&
  "since" in body &&
  Number.isSafeInteger(body.since) &&
  "docs" in body &&
  Array.isArray(body.docs) &&
  body.docs.length <= batch &&
  body.docs.every(isStored);

const withoutCookie = (headers: Headers) => {
  const kept = new Headers(headers);
  kept.delete("cookie");
  return kept;
};

const lock = (tx: Kysely<unknown>, user: string) =>
  sql`select pg_advisory_xact_lock(hashtext(${user}))`.execute(tx);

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
const quotaBytes = 100_000_000;

export async function createApp(db: Kysely<unknown>, model?: Model, aiInfo?: AiInfo) {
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
  await sql`update docs set doc = doc - 'data' where doc ? 'deleted' and doc ? 'data'`.execute(db);
  const auth = betterAuth(options);
  const sessionOf = (req: Request) => auth.api.getSession({ headers: withoutCookie(req.headers) });
  const asked = new Map<string, number>();
  let askedOn = "";
  const busy = new Set<string>();

  return new Hono()
    .use(
      "/api/*",
      cors({ origin: "*", exposeHeaders: ["set-auth-token", "x-ai-model", "x-ai-host"] }),
    )
    .use("/api/*", bodyLimit({ maxSize: Math.max(batch * maxDocLength, chatLimit.size) + 100_000 }))
    .on(["GET", "POST"], "/api/auth/*", async (c) => {
      const res = await auth.handler(
        new Request(c.req.raw, { headers: withoutCookie(c.req.raw.headers) }),
      );
      res.headers.delete("set-cookie");
      return res;
    })
    .get("/api/health", (c) =>
      sql`select 1`.execute(db).then(
        () => c.body(null, 200),
        () => c.body(null, 503),
      ),
    )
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
    .get("/api/ai", async (c) => {
      if (!model) return c.body(null, 404);
      if (!(await sessionOf(c.req.raw))) return c.body(null, 401);
      if (aiInfo?.model) c.header("x-ai-model", aiInfo.model);
      if (aiInfo?.host) c.header("x-ai-host", aiInfo.host);
      return c.body(null, 204);
    })
    .post("/api/ai", async (c) => {
      if (!model) return c.body(null, 404);
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      const messages =
        typeof body === "object" && body !== null && "messages" in body && body.messages;
      if (!isChat(messages)) return c.body(null, 400);
      const user = session.user.id;
      const today = new Date().toISOString().slice(0, 10);
      if (today !== askedOn) {
        asked.clear();
        askedOn = today;
      }
      if (busy.has(user) || busy.size >= aiAtOnce || (asked.get(user) ?? 0) >= aiPerDay)
        return c.body(null, 429);
      busy.add(user);
      const answer = await model(messages.map((m) => ({ role: m.role, content: m.content })))
        .catch(() => undefined)
        .finally(() => busy.delete(user));
      if (answer === undefined) return c.body(null, 502);
      asked.set(user, (asked.get(user) ?? 0) + 1);
      return c.json({ content: answer });
    })
    .post("/api/products/:id", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const id = c.req.param("id");
      const food = sharedFood(await c.req.json().catch(() => null), id);
      if (!food) return c.body(null, 400);
      const now = Date.now();
      const updated = await db.transaction().execute(async (tx) => {
        await sql`
          select pg_advisory_xact_lock(hashtext(user_id)) from (
            select user_id from docs
            where id = ${id} and doc -> 'data' ->> 'kind' = 'product' and not doc ? 'deleted'
            order by user_id
          ) owners
        `.execute(tx);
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
        `.execute(tx);
        return rows.rows.length > 0;
      });
      return c.body(null, updated ? 204 : 404);
    })
    .post("/api/sync", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      if (!isRequest(body)) return c.body(null, 400);
      const user = session.user.id;
      const docs = body.docs.map(({ id, updatedAt, deleted, data }) =>
        deleted ? { id, updatedAt, deleted } : { id, updatedAt, data },
      );
      const full = Symbol("full");
      const rows = await db
        .transaction()
        .execute(async (tx) => {
          await lock(tx, user);
          await sql`
            insert into docs (user_id, id, updated_at, seq, doc)
            select ${user}, e ->> 'id', (e ->> 'updatedAt')::bigint, nextval('docs_seq'), e
            from jsonb_array_elements(${JSON.stringify(docs)}::jsonb) e
            on conflict (user_id, id) do update
            set updated_at = excluded.updated_at, seq = excluded.seq, doc = excluded.doc
            where excluded.updated_at >= docs.updated_at
          `.execute(tx);
          if (docs.length > 0) {
            const used = await sql<{ bytes: string | number | null }>`
              select sum(pg_column_size(doc)) as bytes from docs where user_id = ${user}
            `.execute(tx);
            if (Number(used.rows[0]?.bytes ?? 0) > quotaBytes) throw full;
          }
          return sql<{ doc: Stored<unknown>; seq: string | number | bigint }>`
            select doc, seq from docs where user_id = ${user} and seq > ${body.since}
            order by seq limit ${page}
          `.execute(tx);
        })
        .catch((error: unknown) => {
          if (error === full) return undefined;
          throw error;
        });
      if (!rows) return c.body(null, 413);
      return c.json(rows.rows.map(({ doc, seq }) => Object.assign(doc, { seq: Number(seq) })));
    });
}
