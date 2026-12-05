import { expect, test } from "vite-plus/test";
import { openAi } from "./ai.ts";

test("openAi posts the chat with the key and returns the first answer, failing on errors", async () => {
  const sent: unknown[] = [];
  const model = (status: number, body: unknown) =>
    openAi("https://ki.example/v1", "secret", async (...args) => {
      sent.push(args);
      return { status, body };
    });
  const messages = [{ role: "user", content: "Hi" }] as const;
  const answer = { choices: [{ message: { role: "assistant", content: "Hello" } }] };
  expect(await model(200, answer)([...messages])).toBe("Hello");
  expect(sent).toEqual([["https://ki.example/v1/chat/completions", "secret", { messages }]]);
  await expect(model(503, { error: "busy" })([...messages])).rejects.toThrow("503");
  await expect(model(200, { choices: [] })([...messages])).rejects.toThrow("200");
});
