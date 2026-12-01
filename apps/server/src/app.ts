import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { bearer } from "better-auth/plugins";
import { Hono } from "hono";
import type { Kysely } from "kysely";

export async function createApp(db: Kysely<unknown>) {
  const options = {
    database: { db, type: "postgres" },
    emailAndPassword: { enabled: true },
    user: { deleteUser: { enabled: true } },
    databaseHooks: {
      user: { create: { before: async (user) => ({ data: { ...user, name: user.email } }) } },
    },
    plugins: [bearer()],
  } satisfies BetterAuthOptions;
  await (await getMigrations(options)).runMigrations();
  const auth = betterAuth(options);
  return new Hono().on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
}
