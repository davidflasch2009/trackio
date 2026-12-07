import { expect, test } from "vite-plus/test";
import { activeAi, askOpenAi, hostOf, normalizeCustomAi, parseAiConfig } from "./ai.ts";

test("hostOf extracts host from http(s) URLs and rejects other schemes", () => {
  expect(hostOf("https://api.openai.com/v1")).toBe("api.openai.com");
  expect(hostOf("http://localhost:11434/v1/")).toBe("localhost:11434");
  expect(hostOf("ftp://example.com")).toBeUndefined();
  expect(hostOf("not a url")).toBeUndefined();
});

test("normalizeCustomAi strips trailing slashes, requires url and model, allows empty key", () => {
  expect(
    normalizeCustomAi({ url: " http://localhost:11434/v1/// ", model: " llama3.2 ", key: "  " }),
  ).toEqual({ url: "http://localhost:11434/v1", model: "llama3.2" });
  expect(
    normalizeCustomAi({ url: "https://api.openai.com/v1", model: "gpt-4o-mini", key: " sk-123 " }),
  ).toEqual({ url: "https://api.openai.com/v1", model: "gpt-4o-mini", key: "sk-123" });
  expect(normalizeCustomAi({ url: "https://api.openai.com/v1", model: " " })).toBeUndefined();
  expect(normalizeCustomAi({ url: "bad", model: "gpt-4o-mini" })).toBeUndefined();
});

test("parseAiConfig safely restores persisted device config", () => {
  expect(parseAiConfig(null)).toEqual({ target: "server" });
  expect(parseAiConfig({ target: "custom", custom: { url: "bad", model: "x" } })).toEqual({
    target: "custom",
  });
  expect(
    parseAiConfig({
      target: "custom",
      custom: { url: "https://api.openai.com/v1/", model: "gpt-4o-mini", key: "sk-1" },
    }),
  ).toEqual({
    target: "custom",
    custom: { url: "https://api.openai.com/v1", model: "gpt-4o-mini", key: "sk-1" },
  });
});

test("activeAi prefers configured custom model, falls back to server info, else none", () => {
  const custom = { url: "https://api.openai.com/v1", model: "gpt-4o-mini", key: "sk-1" };
  const server = { available: true, model: "gemma-4-e4b", host: "ki.anien.me:8443" };

  expect(activeAi({ target: "custom", custom }, server)).toEqual({
    kind: "custom",
    ready: true,
    model: "gpt-4o-mini",
    host: "api.openai.com",
    custom,
  });
  expect(activeAi({ target: "server", custom }, server)).toEqual({
    kind: "server",
    ready: true,
    model: "gemma-4-e4b",
    host: "ki.anien.me:8443",
  });
  expect(activeAi({ target: "custom" }, server)).toEqual({
    kind: "server",
    ready: true,
    model: "gemma-4-e4b",
    host: "ki.anien.me:8443",
  });
  expect(activeAi({ target: "server" }, { available: false })).toEqual({
    kind: "none",
    ready: false,
  });
});

test("askOpenAi posts to /chat/completions with model and optional key, mapping errors", async () => {
  const calls: [string, RequestInit][] = [];
  const reply = await askOpenAi(
    { url: "https://api.openai.com/v1/", model: "gpt-4o-mini", key: "sk-test" },
    [{ role: "user", content: "Hi" }],
    async (url, init) => {
      calls.push([url, init]);
      return new Response(
        JSON.stringify({ choices: [{ message: { role: "assistant", content: "Hello" } }] }),
        { status: 200 },
      );
    },
  );
  expect(reply).toBe("Hello");
  expect(calls[0]?.[0]).toBe("https://api.openai.com/v1/chat/completions");
  expect(calls[0]?.[1].headers).toEqual({
    "content-type": "application/json",
    authorization: "Bearer sk-test",
  });
  const sentBody = calls[0]?.[1].body;
  expect(typeof sentBody === "string" ? JSON.parse(sentBody) : undefined).toEqual({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  });

  // Keyless local endpoint omits Authorization header
  let localHeaders: HeadersInit | undefined;
  await askOpenAi(
    { url: "http://localhost:11434/v1", model: "llama3.2" },
    [{ role: "user", content: "Hi" }],
    async (_url, init) => {
      localHeaders = init.headers;
      return new Response(JSON.stringify({ choices: [{ message: { content: "Ok" } }] }), {
        status: 200,
      });
    },
  );
  expect(localHeaders).toEqual({ "content-type": "application/json" });

  await expect(
    askOpenAi(
      { url: "https://api.openai.com/v1", model: "gpt-4o-mini" },
      [{ role: "user", content: "Hi" }],
      async () => new Response("bad key", { status: 401 }),
    ),
  ).rejects.toMatchObject({ status: 401 });

  await expect(
    askOpenAi(
      { url: "https://api.openai.com/v1", model: "gpt-4o-mini" },
      [{ role: "user", content: "Hi" }],
      async () => {
        throw new Error("offline");
      },
    ),
  ).rejects.toMatchObject({ status: 0 });
});
