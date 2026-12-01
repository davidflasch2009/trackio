import { PGlite } from "@electric-sql/pglite";
import { serve } from "@hono/node-server";
import { Kysely, PGliteDialect, PostgresDialect } from "kysely";
import pg from "pg";
import { createApp } from "./app.ts";

const url = process.env.DATABASE_URL;
const dialect = url
  ? new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) })
  : new PGliteDialect({ pglite: new PGlite(".pglite") });

const app = await createApp(new Kysely({ dialect }));
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
