import { request as http } from "node:http";
import { request as https } from "node:https";

import type { Chat } from "@trackio/core/account";

export type { Chat };
export type Model = (messages: Chat) => Promise<string>;
type Post = (url: string, key: string, body: object) => Promise<{ status: number; body: unknown }>;

const timeoutMs = 15 * 60_000;

export const isChat = (body: unknown): body is Chat =>
  Array.isArray(body) &&
  body.length > 0 &&
  body.length <= 100 &&
  body.every(
    (m: unknown) =>
      typeof m === "object" &&
      m !== null &&
      "role" in m &&
      (m.role === "system" || m.role === "user" || m.role === "assistant") &&
      "content" in m &&
      typeof m.content === "string",
  ) &&
  body.reduce((sum: number, m: { content: string }) => sum + m.content.length, 0) <= 100_000;

const post: Post = (url, key, body) =>
  new Promise((resolve, reject) => {
    const req = (url.startsWith("https:") ? https : http)(
      url,
      {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        timeout: timeoutMs,
      },
      (res) => {
        let text = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => (text += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode ?? 0, body: JSON.parse(text) });
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("the model did not answer in time")));
    req.on("error", reject);
    req.end(JSON.stringify(body));
  });

export const openAi =
  (url: string, key: string, send: Post = post): Model =>
  async (messages) => {
    const { status, body } = await send(`${url}/chat/completions`, key, { messages });
    const content =
      typeof body === "object" &&
      body !== null &&
      "choices" in body &&
      Array.isArray(body.choices) &&
      body.choices[0]?.message?.content;
    if (status !== 200 || typeof content !== "string")
      throw new Error(`the model answered ${status}`);
    return content;
  };
