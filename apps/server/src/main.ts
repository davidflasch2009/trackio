import { PGlite } from "@electric-sql/pglite";
import { serve } from "@hono/node-server";
import { Kysely, PGliteDialect, PostgresDialect } from "kysely";
import pg from "pg";
import { aiConfigFromEnv, openAi } from "./ai.ts";
import { createApp } from "./app.ts";
import { createMailer, mailConfigFromEnv } from "./mail.ts";
import { createOffWriter, offConfigFromEnv } from "./off.ts";

const url = process.env.DATABASE_URL;
const dialect = url
  ? new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) })
  : new PGliteDialect({ pglite: new PGlite(".pglite") });

const ai = aiConfigFromEnv(process.env);
const model = ai ? openAi(ai.url, { key: ai.key, model: ai.model }) : undefined;
const mailCfg = mailConfigFromEnv(process.env);
const mail = mailCfg ? createMailer(mailCfg) : undefined;
const offCfg = offConfigFromEnv(process.env);
const off = offCfg ? createOffWriter(offCfg) : undefined;

const app = await createApp(
  new Kysely({ dialect }),
  model,
  ai && { model: ai.model, host: ai.host },
  mail,
  { subject: process.env.BETTER_AUTH_URL ?? "mailto:push@trackio.invalid" },
  off,
);
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
