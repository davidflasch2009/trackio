import { existsSync, readFileSync } from "node:fs";
import { request as http } from "node:http";
import { request as https } from "node:https";

import type { Chat } from "@trackio/core/account";
import { hostOf } from "@trackio/core/ai";

export type { Chat };
export type Model = (messages: Chat) => Promise<string>;
export type AiInfo = { model?: string | undefined; host?: string | undefined };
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
        headers: {
          "content-type": "application/json",
          ...(key && { authorization: `Bearer ${key}` }),
        },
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

export const openAi = (
  url: string,
  options: string | { key?: string | undefined; model?: string | undefined } = {},
  send: Post = post,
): Model => {
  const { key = "", model } = typeof options === "string" ? { key: options } : options;
  const endpoint = `${url.replace(/\/+$/, "")}/chat/completions`;
  return async (messages) => {
    const { status, body } = await send(endpoint, key, { ...(model && { model }), messages });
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
};

export const aiConfigFromEnv = (
  env: Record<string, string | undefined>,
  read: (path: string) => string = (path) => readFileSync(path, "utf8"),
  exists: (path: string) => boolean = existsSync,
) => {
  const url = env.AI_URL?.trim();
  if (!url) return undefined;
  const model = env.AI_MODEL?.trim() || undefined;
  const keyFile =
    env.AI_KEY_FILE?.trim() ||
    (env.CREDENTIALS_DIRECTORY && exists(`${env.CREDENTIALS_DIRECTORY}/ki-api-key`)
      ? `${env.CREDENTIALS_DIRECTORY}/ki-api-key`
      : undefined);
  const key = env.AI_KEY?.trim() || (keyFile ? read(keyFile).trim() : "");
  const host = hostOf(url);
  return { url, key, ...(model && { model }), ...(host && { host }) };
};
