import { expect, test } from "vite-plus/test";
import { chatLimit } from "@trackio/core/ai";
import { aiConfigFromEnv, isChat, openAi } from "./ai.ts";

test("openAi posts the chat with optional key and model and returns the first answer", async () => {
  const sent: unknown[] = [];
  const model = (status: number, body: unknown, opts: string | { key?: string; model?: string }) =>
    openAi("https://ki.example/v1/", opts, async (...args) => {
      sent.push(args);
      return { status, body };
    });
  const messages = [{ role: "user", content: "Hi" }] as const;
  const answer = { choices: [{ message: { role: "assistant", content: "Hello" } }] };
  expect(await model(200, answer, "secret")([...messages])).toBe("Hello");
  expect(await model(200, answer, { model: "llama3.2" })([...messages])).toBe("Hello");
  expect(sent).toEqual([
    ["https://ki.example/v1/chat/completions", "secret", { messages }],
    ["https://ki.example/v1/chat/completions", "", { model: "llama3.2", messages }],
  ]);
  await expect(model(503, { error: "busy" }, "secret")([...messages])).rejects.toThrow("503");
  await expect(model(200, { choices: [] }, "secret")([...messages])).rejects.toThrow("200");
});

test("aiConfigFromEnv reads AI_URL, optional AI_MODEL, and key from env, file, or credentials", () => {
  expect(aiConfigFromEnv({})).toBeUndefined();
  expect(aiConfigFromEnv({ AI_URL: "http://localhost:11434/v1", AI_MODEL: "llama3.2" })).toEqual({
    url: "http://localhost:11434/v1",
    key: "",
    model: "llama3.2",
    host: "localhost:11434",
  });
  expect(
    aiConfigFromEnv({
      AI_URL: "https://api.openai.com/v1",
      AI_MODEL: "gpt-4o-mini",
      AI_KEY: "sk-env",
    }),
  ).toEqual({
    url: "https://api.openai.com/v1",
    key: "sk-env",
    model: "gpt-4o-mini",
    host: "api.openai.com",
  });
  expect(
    aiConfigFromEnv(
      { AI_URL: "https://ki.anien.me:8443/v1", CREDENTIALS_DIRECTORY: "/run/creds" },
      (path) => (path === "/run/creds/ki-api-key" ? "from-cred\n" : ""),
      (path) => path === "/run/creds/ki-api-key",
    ),
  ).toEqual({
    url: "https://ki.anien.me:8443/v1",
    key: "from-cred",
    host: "ki.anien.me:8443",
  });
});

test("isChat accepts text and multimodal data-image parts, rejecting remote image URLs", () => {
  expect(isChat([{ role: "user", content: "hi" }])).toBe(true);
  expect(
    isChat([
      {
        role: "user",
        content: [
          { type: "text", text: "read report" },
          { type: "image_url", image_url: { url: "data:image/jpeg;base64,AAA=" } },
        ],
      },
    ]),
  ).toBe(true);
  expect(
    isChat([
      {
        role: "user",
        content: [{ type: "image_url", image_url: { url: "https://example.com/a.jpg" } }],
      },
    ]),
  ).toBe(false);
  const photo = (size: number) => ({
    type: "image_url",
    image_url: { url: `data:image/jpeg;base64,${"A".repeat(size)}` },
  });
  expect(isChat([{ role: "user", content: [photo(chatLimit.size - 100)] }])).toBe(true);
  expect(isChat([{ role: "user", content: [photo(chatLimit.size)] }])).toBe(false);
});
