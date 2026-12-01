import { PGlite } from "@electric-sql/pglite";
import { Kysely, PGliteDialect } from "kysely";
import { expect, test } from "vite-plus/test";
import { createApp } from "./app.ts";

const app = await createApp(new Kysely({ dialect: new PGliteDialect({ pglite: new PGlite() }) }));

const post = (path: string, body: object, token?: string) =>
  app.request(`http://localhost/api/auth/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });

const login = { email: "a@example.com", password: "correct horse" };

test("sign up, log in, delete the account", async () => {
  const signUp = await post("sign-up/email", { ...login, name: "" });
  expect(signUp.status).toBe(200);
  expect((await signUp.json()).user.name).toBe(login.email);

  expect((await post("sign-in/email", { ...login, password: "wrong one" })).status).toBe(401);
  const signIn = await post("sign-in/email", login);
  const token = signIn.headers.get("set-auth-token");
  expect(token).toBeTruthy();

  expect((await post("delete-user", { password: "wrong one" }, token!)).status).toBe(400);
  expect((await post("delete-user", { password: login.password }, token!)).status).toBe(200);
  expect((await post("sign-in/email", login)).status).toBe(401);
});
