import { expect, test } from "vite-plus/test";
import { createAccount, normalizeServerUrl } from "./account.ts";
import { importJson, mimeOf, toJson } from "./backup.ts";
import { createStore } from "./store.ts";

const memory = (initial: unknown[]) =>
  createStore<object>({ load: async () => initial, save: async () => {}, clear: async () => {} });

test("an export imports on another device, tombstones without content, newest wins", async () => {
  const from = memory([
    { id: "a", updatedAt: 3, seq: 4, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true, data: { kind: "weight", kg: 70 } },
    { id: "c", updatedAt: 1, data: { kind: "water", ml: 500 } },
  ]);
  const to = memory([{ id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } }]);
  await Promise.all([from.ready, to.ready]);

  expect((await importJson(to, toJson(from.all()))).count).toBe(2);
  expect((await importJson(to, toJson(from.all()))).count).toBe(0);

  expect(to.all()).toEqual([
    { id: "c", updatedAt: 9, seq: 2, data: { kind: "water", ml: 100 } },
    { id: "a", updatedAt: 3, data: { kind: "water", ml: 250 } },
    { id: "b", updatedAt: 2, deleted: true },
  ]);
  expect(to.pending().map((doc) => doc.id)).toEqual(["a", "b"]);
});

test("importJson rejects files that are not a trackio export", async () => {
  const store = memory([]);
  await store.ready;
  const bad = [
    "nope",
    "[]",
    '{"docs":[]}',
    '{"format":"trackio","docs":[{"id":1,"updatedAt":1,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1,"deleted":false,"data":{}}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1}]}',
    '{"format":"trackio","docs":[{"id":"a","updatedAt":1.5,"data":{}}]}',
  ];
  await Promise.all(bad.map((text) => expect(importJson(store, text), text).rejects.toThrow()));
  expect(await importJson(store, '{"format":"trackio","docs":[]}')).toEqual({
    count: 0,
    files: {},
  });
});

test("local files travel with an export, anything that is not a data URL stays behind", async () => {
  const from = memory([{ id: "journal:2026-12-13", updatedAt: 1, data: { kind: "journal" } }]);
  const to = memory([]);
  await Promise.all([from.ready, to.ready]);
  const photo = "data:image/jpeg;base64,/9j/4AAQ";
  const voice = "data:audio/webm;codecs=opus;base64,GkXfo59ChoEB";
  expect(JSON.parse(toJson(from.all()))).not.toHaveProperty("files");
  const text = toJson(from.all(), { "media:a": photo, "media:b": voice });
  expect(await importJson(to, text)).toEqual({
    count: 1,
    files: { "media:a": photo, "media:b": voice },
  });
  const tampered = JSON.stringify({
    ...JSON.parse(text),
    files: { "media:a": photo, "media:c": "https://evil.example/x", "media:d": 4 },
  });
  expect((await importJson(to, tampered)).files).toEqual({ "media:a": photo });
  expect(mimeOf(voice)).toBe("audio/webm");
});

test("normalizeServerUrl accepts http(s) URLs and strips trailing slashes", () => {
  expect(normalizeServerUrl(" https://trackio.example.com/// ")).toBe(
    "https://trackio.example.com",
  );
  expect(normalizeServerUrl("http://localhost:3000/sub/")).toBe("http://localhost:3000/sub");
  expect(normalizeServerUrl("ftp://example.com")).toBeNull();
  expect(normalizeServerUrl("not a url")).toBeNull();
  expect(normalizeServerUrl("")).toBeNull();
});

test("setServer switches, leaves, and resets server while keeping local docs ready to sync", async () => {
  const store = memory([
    { id: "h1", updatedAt: 5, seq: 10, data: { kind: "habit", name: "Read" } },
    { id: "s1", updatedAt: 6, seq: 11, data: { kind: "screentime", day: "2026-12-13" } },
  ]);
  await store.ready;
  let savedServer: string | null = null;
  const account = createAccount(
    store,
    "https://default.example.com",
    {
      load: async () => null,
      save: async () => {},
      loadServer: async () => savedServer,
      saveServer: async (url) => {
        savedServer = url;
      },
    },
    async () => new Response(JSON.stringify([]), { status: 200 }),
  );
  await account.ready;
  expect(account.server()).toBe("https://default.example.com");

  await account.setServer("https://self.example.com/");
  expect(account.server()).toBe("https://self.example.com");
  expect(savedServer).toBe("https://self.example.com");
  // Local docs are preserved and their seq is stripped so they push to the new server
  expect(store.pending().map((d) => d.id)).toEqual(["h1", "s1"]);

  await account.setServer("");
  expect(account.server()).toBeUndefined();
  expect(savedServer).toBe("");

  await account.setServer(null);
  expect(account.server()).toBe("https://default.example.com");
  expect(savedServer).toBeNull();

  await expect(account.setServer("ftp://bad")).rejects.toThrow();
});

test("account calls password reset and email verification endpoints", async () => {
  const store = memory([]);
  await store.ready;
  const calls: { url: string; body: string }[] = [];
  const account = createAccount(
    store,
    "https://trackio.example.com",
    { load: async () => null, save: async () => {} },
    async (url, init) => {
      calls.push({ url, body: typeof init.body === "string" ? init.body : "" });
      return new Response("{}", { status: 200 });
    },
  );
  await account.ready;
  await account.requestPasswordReset("me@example.com", "https://trackio.example.com");
  await account.resetPassword("tok-123", "new-password-123");
  await account.sendVerificationEmail("me@example.com");

  expect(calls.map((c) => c.url)).toEqual([
    "https://trackio.example.com/api/auth/request-password-reset",
    "https://trackio.example.com/api/auth/reset-password",
    "https://trackio.example.com/api/auth/send-verification-email",
  ]);
  expect(JSON.parse(calls[1]?.body ?? "")).toEqual({
    token: "tok-123",
    newPassword: "new-password-123",
  });
});
