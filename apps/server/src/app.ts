import { chatLimit } from "@trackio/core/ai";
import { shiftDay, type Data, type Food } from "@trackio/core/diary";
import { barcodeOf } from "@trackio/core/food";
import {
  isEncryptedCategory,
  isFriendName,
  isPlainCategory,
  isSealedFriendDoc,
  kindsOf,
  maxFriends,
  maxRequests,
  maxSealedDocs,
  noteBody,
  notesPerDay,
  sharedWith,
  sharingId,
  sharingOf,
  type Cheer,
  type Friend,
  type FriendNote,
  type InboxNote,
} from "@trackio/core/friends";
import { languages, translator } from "@trackio/core/i18n";
import { all, main, type Nutrients } from "@trackio/core/nutrients";
import { isStored, maxDocLength, type Stored } from "@trackio/core/store";
import { batch, page, type SyncRequest } from "@trackio/core/sync";
import { isPublicKey } from "@trackio/core/vault";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { bearer } from "better-auth/plugins";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import type { Mailer } from "./mail.ts";
import { sql, type Kysely } from "kysely";
import { randomBytes } from "node:crypto";
import { isChat, type AiInfo, type Model } from "./ai.ts";
import type { OffWriter } from "./off.ts";
import {
  isSubscription,
  newVapid,
  sendPush,
  type Send,
  type Subscription,
  type Vapid,
} from "./push.ts";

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

const validFood = (body: unknown): Food | undefined => {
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
  const kept: Nutrients = {
    kcal: Number(values.get("kcal")),
    protein: Number(values.get("protein")),
    carbs: Number(values.get("carbs")),
    fat: Number(values.get("fat")),
  };
  for (const n of all) if (valid(n)) kept[n] = Number(values.get(n));
  return { name: name.trim(), per100g: kept };
};

const sharedFood = (body: unknown, id: string) => {
  const food = validFood(body);
  return food ? { ...food, source: `trackio:${id}` } : undefined;
};

const newInvite = () => randomBytes(16).toString("hex");

const text = (
  body: unknown,
  key: "name" | "invite" | "id" | "endpoint" | "language" | "publicKey" | "friend" | "code",
) => {
  const value: unknown =
    typeof body === "object" && body !== null ? new Map(Object.entries(body)).get(key) : undefined;
  return typeof value === "string" ? value : undefined;
};

const friendsOf = async (tx: Kysely<unknown>, me: string) => {
  const own = await sql<{
    name: string | null;
    invite: string;
    publicKey: string | null;
    unread: number;
  }>`
    insert into friend_names (user_id, invite) values (${me}, ${newInvite()})
    on conflict (user_id) do update set user_id = excluded.user_id
    returning name, invite, public_key as "publicKey",
      (select count(*)::int from friend_notes where to_id = ${me} and at > friend_names.seen_at)
        as unread
  `.execute(tx);
  const rows = await sql<Friend & { kind: "friends" | "incoming" | "outgoing" }>`
    select n.user_id as id, n.name, n.public_key as "publicKey",
      case when f.accepted then 'friends' when f.from_id = ${me} then 'outgoing' else 'incoming' end
        as kind
    from friends f
    join friend_names n on n.user_id = case when f.from_id = ${me} then f.to_id else f.from_id end
    where f.from_id = ${me} or f.to_id = ${me}
    order by n.name
  `.execute(tx);
  const of = (kind: string) =>
    rows.rows
      .filter((row) => row.kind === kind)
      .map(({ id, name, publicKey }) => ({ id, name, publicKey: publicKey ?? null }));
  return {
    ...own.rows[0]!,
    friends: of("friends"),
    incoming: of("incoming"),
    outgoing: of("outgoing"),
  };
};

const friendCount = async (tx: Kysely<unknown>, user: string) =>
  (
    await sql<{ n: number }>`
      select count(*)::int as n from friends
      where accepted and (from_id = ${user} or to_id = ${user})
    `.execute(tx)
  ).rows[0]!.n;

const befriend = async (tx: Kysely<unknown>, me: string, other: string, agreed: boolean) => {
  if (other === me) return 404;
  const pair = await sql<{ from_id: string; accepted: boolean }>`
    select from_id, accepted from friends
    where (from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me})
  `.execute(tx);
  if (pair.rows.some((row) => row.accepted)) return undefined;
  if (agreed || pair.rows.some((row) => row.from_id === other)) {
    if ((await friendCount(tx, me)) >= maxFriends || (await friendCount(tx, other)) >= maxFriends)
      return 429;
    await sql`delete from friends where from_id = ${other} and to_id = ${me}`.execute(tx);
    await sql`
      insert into friends (from_id, to_id, accepted) values (${me}, ${other}, true)
      on conflict (from_id, to_id) do update set accepted = true
    `.execute(tx);
    return undefined;
  }
  if (pair.rows.length > 0) return undefined;
  const open = await sql<{ n: number }>`
    select count(*)::int as n from friends where from_id = ${me} and not accepted
  `.execute(tx);
  if (open.rows[0]!.n >= maxRequests) return 429;
  await sql`insert into friends (from_id, to_id) values (${me}, ${other})`.execute(tx);
  return undefined;
};

const areFriends = async (db: Kysely<unknown>, me: string, other: string) =>
  (
    await sql`
      select 1 from friends
      where accepted
        and ((from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me}))
    `.execute(db)
  ).rows.length > 0;

const noteColumns = sql`id::text as id, from_id as "from", to_id as "to", day, text, cheer, at::float8 as at`;

const conversation = (db: Kysely<unknown>, me: string, other: string, day: string) =>
  sql<FriendNote>`
    select ${noteColumns} from friend_notes
    where day = ${day}
      and ((from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me}))
    order by at, id
  `
    .execute(db)
    .then(({ rows }) => rows);

const sharedDays = async (
  db: Kysely<unknown>,
  me: string,
  users: string[],
  day: string,
  from = day,
) => {
  const rules = await sql<{ user: string; data: unknown }>`
    select user_id as "user", doc -> 'data' as data from docs
    where id = ${sharingId} and not doc ? 'deleted'
      and user_id in (select jsonb_array_elements_text(${JSON.stringify(users)}::jsonb))
  `.execute(db);
  const shared = new Map(
    users.map((user) => [
      user,
      sharedWith(sharingOf(rules.rows.find((row) => row.user === user)?.data), me),
    ]),
  );
  const allowed = JSON.stringify(
    [...shared].map(([user, categories]) => ({
      user,
      kinds: categories.filter(isPlainCategory).map((c) => kindsOf[c]),
    })),
  );
  const allowedEncrypted = JSON.stringify(
    [...shared].map(([user, categories]) => ({
      user,
      categories: categories.filter(isEncryptedCategory),
    })),
  );
  const docs = await sql<{ user: string; id: string; updatedAt: string | number; data: Data }>`
    select d.user_id as "user", d.id, d.updated_at as "updatedAt", d.doc -> 'data' as data
    from docs d
    join jsonb_to_recordset(${allowed}::jsonb) as r ("user" text, kinds jsonb) on d.user_id = r."user"
    where not d.doc ? 'deleted'
      and d.doc -> 'data' ->> 'day' between ${from} and ${day}
      and r.kinds ? (d.doc -> 'data' ->> 'kind')
  `.execute(db);
  const taken = JSON.stringify(
    docs.rows.flatMap(({ user, data }) =>
      data.kind === "intake" ? [{ user, id: data.supplement }] : [],
    ),
  );
  const supplements = await sql<{ user: string; id: string; name: unknown }>`
    select d.user_id as "user", d.id, d.doc -> 'data' ->> 'name' as name
    from docs d
    join jsonb_to_recordset(${taken}::jsonb) as t ("user" text, id text)
      on d.user_id = t."user" and d.id = t.id
    where not d.doc ? 'deleted' and d.doc -> 'data' ->> 'kind' = 'supplement'
  `.execute(db);
  const sealed = await sql<{ user: string; id: string; updatedAt: string | number; box: string }>`
    select f.owner_id as "user", f.doc_id as id, f.updated_at as "updatedAt", f.box
    from friend_docs f
    join jsonb_to_recordset(${allowedEncrypted}::jsonb) as r ("user" text, categories jsonb)
      on f.owner_id = r."user"
    where f.friend_id = ${me}
      and r.categories ? f.category
      and (f.day is null or f.day between ${from} and ${day})
  `.execute(db);
  const keys = await sql<{ user: string; publicKey: string | null }>`
    select user_id as "user", public_key as "publicKey" from friend_names
    where user_id in (select jsonb_array_elements_text(${JSON.stringify(users)}::jsonb))
  `.execute(db);
  return new Map(
    [...shared].map(([user, categories]) => [
      user,
      {
        categories,
        publicKey: keys.rows.find((row) => row.user === user)?.publicKey ?? null,
        docs: [
          ...docs.rows.flatMap((doc) =>
            doc.user === user
              ? [{ id: doc.id, updatedAt: Number(doc.updatedAt), data: doc.data }]
              : [],
          ),
          ...supplements.rows.flatMap((doc) =>
            doc.user === user
              ? [{ id: doc.id, updatedAt: 0, data: { kind: "supplement", name: String(doc.name) } }]
              : [],
          ),
        ],
        sealed: sealed.rows.flatMap((doc) =>
          doc.user === user ? [{ id: doc.id, updatedAt: Number(doc.updatedAt), box: doc.box }] : [],
        ),
      },
    ]),
  );
};

const pairOf = async (tx: Kysely<unknown>, me: string, other: string) =>
  (
    await sql<{ accepted: boolean }>`
      select accepted from friends
      where (from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me})
    `.execute(tx)
  ).rows[0]?.accepted;

const aiPerDay = 50;
const aiAtOnce = 3;
const offPerDay = 20;
const quotaBytes = 100_000_000;

export async function createApp(
  db: Kysely<unknown>,
  model?: Model,
  aiInfo?: AiInfo,
  mail?: Mailer,
  push: { subject: string; send?: Send } = { subject: "mailto:push@trackio.invalid" },
  off?: OffWriter,
) {
  const options = {
    database: { db, type: "postgres" },
    emailAndPassword: {
      enabled: true,
      ...(mail && {
        sendResetPassword: async ({ user, url, token }) => {
          await mail({
            to: user.email,
            subject: "Reset your Trackio password",
            text: `Open this link to reset your password:\n${url}\n\nOr paste this reset code in the app:\n${token}`,
          });
        },
      }),
    },
    ...(mail && {
      emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: async ({ user, url }) => {
          await mail({
            to: user.email,
            subject: "Confirm your Trackio email",
            text: `Confirm your email address by opening this link:\n${url}`,
          });
        },
      },
    }),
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
  await sql`
    create table if not exists friend_names (
      user_id text primary key references "user" (id) on delete cascade,
      name text unique,
      invite text not null unique
    )
  `.execute(db);
  await sql`
    create table if not exists friends (
      from_id text not null references "user" (id) on delete cascade,
      to_id text not null references "user" (id) on delete cascade,
      accepted boolean not null default false,
      primary key (from_id, to_id)
    )
  `.execute(db);
  await sql`create index if not exists friends_to on friends (to_id)`.execute(db);
  await sql`
    create table if not exists friend_notes (
      id bigserial primary key,
      from_id text not null references "user" (id) on delete cascade,
      to_id text not null references "user" (id) on delete cascade,
      day text not null,
      text text,
      cheer text,
      at bigint not null
    )
  `.execute(db);
  await sql`create index if not exists friend_notes_to on friend_notes (to_id, at)`.execute(db);
  await sql`
    create table if not exists push_keys (id int primary key, public text not null, private text not null)
  `.execute(db);
  const fresh = newVapid();
  await sql`
    insert into push_keys values (1, ${fresh.publicKey}, ${fresh.privateKey}) on conflict do nothing
  `.execute(db);
  const vapid = (
    await sql<Vapid>`
      select public as "publicKey", private as "privateKey" from push_keys where id = 1
    `.execute(db)
  ).rows[0]!;
  await sql`
    create table if not exists push_subs (
      endpoint text primary key,
      user_id text not null references "user" (id) on delete cascade,
      p256dh text not null,
      auth text not null,
      language text not null
    )
  `.execute(db);
  await sql`alter table friend_names add column if not exists seen_at bigint not null default 0`.execute(
    db,
  );
  await sql`alter table friend_names add column if not exists public_key text`.execute(db);
  await sql`
    create table if not exists friend_docs (
      owner_id text not null references "user" (id) on delete cascade,
      friend_id text not null references "user" (id) on delete cascade,
      doc_id text not null,
      category text not null,
      day text,
      updated_at bigint not null,
      box text not null,
      primary key (owner_id, friend_id, doc_id)
    )
  `.execute(db);
  await sql`
    create index if not exists friend_docs_friend_day on friend_docs (friend_id, owner_id, day)
  `.execute(db);
  await sql`
    create index if not exists friend_notes_pair on friend_notes (from_id, to_id, day)
  `.execute(db);
  await sql`
    create index if not exists docs_day on docs (user_id, (doc -> 'data' ->> 'day'))
  `.execute(db);
  const auth = betterAuth(options);
  const sessionOf = (req: Request) => auth.api.getSession({ headers: withoutCookie(req.headers) });
  const asked = new Map<string, number>();
  let askedOn = "";
  const busy = new Set<string>();
  const offWrites = new Map<string, number>();
  let offWritesOn = "";
  const notify = (
    to: string,
    from: string,
    what:
      | { kind: "request" | "accepted" }
      | { kind: "note"; text: string | null; cheer: Cheer | null },
  ) =>
    void (async () => {
      const sender = await sql<{ name: string }>`
        select name from friend_names where user_id = ${from}
      `.execute(db);
      const name = sender.rows[0]?.name ?? "";
      const subs = await sql<Subscription & { language: string }>`
        select endpoint, p256dh, auth, language from push_subs where user_id = ${to}
      `.execute(db);
      await Promise.all(
        subs.rows.map(async (sub) => {
          const t = translator(languages.find((l) => l === sub.language) ?? "en");
          const message =
            what.kind === "note"
              ? { title: name, body: what.cheer ? t(`cheer.${what.cheer}`) : (what.text ?? "") }
              : { title: t("friends.title"), body: t(`push.${what.kind}`, { name }) };
          const status = await sendPush(
            sub,
            { ...message, url: "/?friends" },
            vapid,
            push.subject,
            push.send ?? fetch,
          ).catch(() => 0);
          if (status === 404 || status === 410)
            await sql`delete from push_subs where endpoint = ${sub.endpoint}`.execute(db);
        }),
      );
    })().catch(() => {});
  const befriendAndTell = async (
    tx: Kysely<unknown>,
    me: string,
    other: string,
    agreed: boolean,
  ) => {
    const before = await pairOf(tx, me, other);
    const status = await befriend(tx, me, other, agreed);
    const after = await pairOf(tx, me, other);
    if (!status && after === true && before !== true) notify(other, me, { kind: "accepted" });
    if (!status && after === false && before === undefined) notify(other, me, { kind: "request" });
    return status;
  };
  const friendRoute =
    (
      change: (
        tx: Kysely<unknown>,
        me: string,
        body: unknown,
      ) => Promise<400 | 403 | 404 | 422 | 429 | undefined>,
    ) =>
    async (c: Context) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      const me = session.user.id;
      const result = await db.transaction().execute(async (tx) => {
        await lock(tx, "friends");
        await friendsOf(tx, me);
        return (await change(tx, me, body)) ?? friendsOf(tx, me);
      });
      return typeof result === "number" ? c.body(null, result) : c.json(result);
    };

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
    .get(
      "/api/friends",
      friendRoute(async () => undefined),
    )
    .get("/api/push/key", (c) => c.json({ key: vapid.publicKey }))
    .post("/api/push/subscribe", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const me = session.user.id;
      const body: unknown = await c.req.json().catch(() => null);
      if (!isSubscription(body)) return c.body(null, 400);
      const language = languages.find((l) => l === text(body, "language")) ?? "en";
      const others = await sql<{ n: number }>`
        select count(*)::int as n from push_subs where user_id = ${me} and endpoint <> ${body.endpoint}
      `.execute(db);
      if (others.rows[0]!.n >= 10) return c.body(null, 429);
      await sql`
        insert into push_subs (endpoint, user_id, p256dh, auth, language)
        values (${body.endpoint}, ${me}, ${body.p256dh}, ${body.auth}, ${language})
        on conflict (endpoint) do update set
          user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
          language = excluded.language
      `.execute(db);
      return c.body(null, 204);
    })
    .post("/api/push/unsubscribe", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const endpoint = text(await c.req.json().catch(() => null), "endpoint") ?? "";
      await sql`
        delete from push_subs where endpoint = ${endpoint} and user_id = ${session.user.id}
      `.execute(db);
      return c.body(null, 204);
    })
    .get("/api/friends/notes", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const notes = await sql<InboxNote>`
        select ${noteColumns}, n.name from friend_notes
        join friend_names n on n.user_id = friend_notes.from_id
        where to_id = ${session.user.id}
        order by at desc, friend_notes.id desc
        limit 50
      `.execute(db);
      return c.json(notes.rows);
    })
    .get("/api/friends/:id/notes/:day", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const { id: other, day } = c.req.param();
      if (!(await areFriends(db, session.user.id, other))) return c.body(null, 404);
      return c.json(await conversation(db, session.user.id, other, day));
    })
    .post("/api/friends/:id/notes", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const me = session.user.id;
      const other = c.req.param("id");
      const note = noteBody(await c.req.json().catch(() => null));
      if (!note) return c.body(null, 400);
      if (!(await areFriends(db, me, other))) return c.body(null, 404);
      const now = Date.now();
      const added = await db.transaction().execute(async (tx) => {
        await lock(tx, `notes:${me}`);
        const sent = await sql<{ n: number }>`
          select count(*)::int as n from friend_notes
          where from_id = ${me} and at > ${now - 24 * 60 * 60 * 1000}
        `.execute(tx);
        if (sent.rows[0]!.n >= notesPerDay) return false;
        await sql`
          insert into friend_notes (from_id, to_id, day, text, cheer, at)
          values (${me}, ${other}, ${note.day}, ${note.text}, ${note.cheer}, ${now})
        `.execute(tx);
        return true;
      });
      if (!added) return c.body(null, 429);
      notify(other, me, { kind: "note", text: note.text, cheer: note.cheer });
      return c.json(await conversation(db, me, other, note.day));
    })
    .post("/api/friends/notes/:note/delete", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const note = c.req.param("note");
      if (!/^\d{1,18}$/.test(note)) return c.body(null, 400);
      const removed = await sql`
        delete from friend_notes where id = ${note}::bigint and from_id = ${session.user.id}
        returning 1
      `.execute(db);
      return c.body(null, removed.rows.length > 0 ? 204 : 404);
    })
    .get("/api/friends/:id/day/:day", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const me = session.user.id;
      const { id: other, day } = c.req.param();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return c.body(null, 400);
      if (!(await areFriends(db, me, other))) return c.body(null, 404);
      return c.json((await sharedDays(db, me, [other], day)).get(other));
    })
    .get("/api/friends/feed/:day", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const me = session.user.id;
      const { day } = c.req.param();
      const span = Number(c.req.query("days") ?? 1);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(span) || span < 1 || span > 14)
        return c.body(null, 400);
      const { friends } = await friendsOf(db, me);
      const days = await sharedDays(
        db,
        me,
        friends.map(({ id }) => id),
        day,
        shiftDay(day, 1 - span),
      );
      return c.json(friends.map((friend) => Object.assign(friend, days.get(friend.id))));
    })
    .post(
      "/api/friends/name",
      friendRoute(async (tx, me, body) => {
        const name = text(body, "name") ?? "";
        if (!isFriendName(name)) return 400;
        const taken = await sql`
          select 1 from friend_names where name = ${name} and user_id <> ${me}
        `.execute(tx);
        if (taken.rows.length > 0) return 422;
        await sql`update friend_names set name = ${name} where user_id = ${me}`.execute(tx);
        return undefined;
      }),
    )
    .post(
      "/api/friends/seen",
      friendRoute(async (tx, me) => {
        await sql`update friend_names set seen_at = ${Date.now()} where user_id = ${me}`.execute(
          tx,
        );
        return undefined;
      }),
    )
    .post(
      "/api/friends/invite",
      friendRoute(async (tx, me) => {
        await sql`update friend_names set invite = ${newInvite()} where user_id = ${me}`.execute(
          tx,
        );
        return undefined;
      }),
    )
    .post(
      "/api/friends/add",
      friendRoute(async (tx, me, body) => {
        const name = text(body, "name");
        const invite = text(body, "invite");
        const mine = await sql`
          select 1 from friend_names where user_id = ${me} and name is not null
        `.execute(tx);
        if (mine.rows.length === 0) return 403;
        const found = await sql<{ user_id: string }>`
          select user_id from friend_names
          where name is not null and (name = ${name ?? null} or invite = ${invite ?? null})
        `.execute(tx);
        const other = found.rows[0]?.user_id;
        return other ? befriendAndTell(tx, me, other, invite !== undefined) : 404;
      }),
    )
    .post(
      "/api/friends/accept",
      friendRoute(async (tx, me, body) => {
        const other = text(body, "id") ?? "";
        const request = await sql`
          select 1 from friends where from_id = ${other} and to_id = ${me}
        `.execute(tx);
        return request.rows.length > 0 ? befriendAndTell(tx, me, other, true) : 404;
      }),
    )
    .post(
      "/api/friends/key",
      friendRoute(async (tx, me, body) => {
        const publicKey = text(body, "publicKey") ?? "";
        if (!isPublicKey(publicKey)) return 400;
        await sql`update friend_names set public_key = ${publicKey} where user_id = ${me}`.execute(
          tx,
        );
        return undefined;
      }),
    )
    .post("/api/friends/sealed", async (c) => {
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const me = session.user.id;
      const body: unknown = await c.req.json().catch(() => null);
      const friend = text(body, "friend");
      const rawDocs =
        typeof body === "object" && body !== null && "docs" in body ? body.docs : undefined;
      if (
        !friend ||
        !Array.isArray(rawDocs) ||
        rawDocs.length > maxSealedDocs ||
        !rawDocs.every(isSealedFriendDoc)
      )
        return c.body(null, 400);
      if (rawDocs.length > 0 && !(await areFriends(db, me, friend))) return c.body(null, 404);
      await db.transaction().execute(async (tx) => {
        await lock(tx, `sealed:${me}`);
        await sql`
          delete from friend_docs where owner_id = ${me} and friend_id = ${friend}
        `.execute(tx);
        if (rawDocs.length > 0) {
          await sql`
            insert into friend_docs (owner_id, friend_id, doc_id, category, day, updated_at, box)
            select ${me}, ${friend}, e ->> 'id', e ->> 'category', e ->> 'day',
              (e ->> 'updatedAt')::bigint, e ->> 'box'
            from jsonb_array_elements(${JSON.stringify(rawDocs)}::jsonb) e
            on conflict (owner_id, friend_id, doc_id) do update set
              category = excluded.category, day = excluded.day,
              updated_at = excluded.updated_at, box = excluded.box
          `.execute(tx);
        }
      });
      return c.body(null, 204);
    })
    .post(
      "/api/friends/remove",
      friendRoute(async (tx, me, body) => {
        const other = text(body, "id") ?? "";
        await sql`
          delete from friends
          where (from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me})
        `.execute(tx);
        await sql`
          delete from friend_notes
          where (from_id = ${me} and to_id = ${other}) or (from_id = ${other} and to_id = ${me})
        `.execute(tx);
        await sql`
          delete from friend_docs
          where (owner_id = ${me} and friend_id = ${other})
             or (owner_id = ${other} and friend_id = ${me})
        `.execute(tx);
        return undefined;
      }),
    )
    .post("/api/off/products", async (c) => {
      if (!off) return c.body(null, 404);
      const session = await sessionOf(c.req.raw);
      if (!session) return c.body(null, 401);
      const body: unknown = await c.req.json().catch(() => null);
      const code = barcodeOf(text(body, "code") ?? "");
      const food = validFood(body);
      if (!code || !food) return c.body(null, 400);
      const user = session.user.id;
      const today = new Date().toISOString().slice(0, 10);
      if (today !== offWritesOn) {
        offWrites.clear();
        offWritesOn = today;
      }
      const count = offWrites.get(user) ?? 0;
      if (count >= offPerDay) return c.body(null, 429);
      offWrites.set(user, count + 1);
      try {
        await off(code, food);
      } catch {
        offWrites.set(user, Math.max(0, (offWrites.get(user) ?? 1) - 1));
        return c.body(null, 502);
      }
      return c.body(null, 204);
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
