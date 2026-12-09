import { existsSync, readFileSync } from "node:fs";
import { request as http } from "node:http";
import { request as https } from "node:https";

import type { Chat } from "@trackio/core/account";
import { chatLimit, hostOf } from "@trackio/core/ai";

export type { Chat };
export type Model = (messages: Chat) => Promise<string>;
export type AiInfo = { model?: string | undefined; host?: string | undefined };
type Post = (url: string, key: string, body: object) => Promise<{ status: number; body: unknown }>;

const timeoutMs = 15 * 60_000;

const isPart = (
  part: unknown,
): part is { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } } =>
  typeof part === "object" &&
  part !== null &&
  "type" in part &&
  ((part.type === "text" && "text" in part && typeof part.text === "string") ||
    (part.type === "image_url" &&
      "image_url" in part &&
      typeof part.image_url === "object" &&
      part.image_url !== null &&
      "url" in part.image_url &&
      typeof part.image_url.url === "string" &&
      part.image_url.url.startsWith("data:image/")));

const contentSize = (
  content:
    | string
    | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[],
) =>
  typeof content === "string"
    ? { text: content.length, total: content.length }
    : content.reduce(
        (acc, part) =>
          part.type === "text"
            ? { text: acc.text + part.text.length, total: acc.total + part.text.length }
            : { text: acc.text, total: acc.total + part.image_url.url.length },
        { text: 0, total: 0 },
      );

export const isChat = (body: unknown): body is Chat => {
  if (!Array.isArray(body) || body.length === 0 || body.length > 100) return false;
  let textLen = 0;
  let totalLen = 0;
  for (const m of body) {
    if (typeof m !== "object" || m === null || !("role" in m) || !("content" in m)) return false;
    if (m.role !== "system" && m.role !== "user" && m.role !== "assistant") return false;
    if (typeof m.content === "string") {
      const size = contentSize(m.content);
      textLen += size.text;
      totalLen += size.total;
    } else if (
      Array.isArray(m.content) &&
      m.content.length > 0 &&
      m.content.length <= 10 &&
      m.content.every(isPart)
    ) {
      const size = contentSize(m.content);
      textLen += size.text;
      totalLen += size.total;
    } else {
      return false;
    }
  }
  return textLen <= chatLimit.text && totalLen <= chatLimit.size;
};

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
