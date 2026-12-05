import { PGlite } from "@electric-sql/pglite";
import { serve } from "@hono/node-server";
import { Kysely, PGliteDialect, PostgresDialect } from "kysely";
import { readFileSync } from "node:fs";
import pg from "pg";
import { openAi } from "./ai.ts";
import { createApp } from "./app.ts";

const url = process.env.DATABASE_URL;
const dialect = url
  ? new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) })
  : new PGliteDialect({ pglite: new PGlite(".pglite") });

const ai = process.env.AI_URL;
const keyFile = process.env.AI_KEY_FILE ?? `${process.env.CREDENTIALS_DIRECTORY}/ki-api-key`;
const model = ai ? openAi(ai, readFileSync(keyFile, "utf8").trim()) : undefined;

const app = await createApp(new Kysely({ dialect }), model);
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
