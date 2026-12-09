import { AccountError, type Chat } from "./account.ts";

export type CustomAi = {
  url: string;
  model: string;
  key?: string | undefined;
};

export type AiTarget = "server" | "custom";

export type AiConfig = {
  target: AiTarget;
  custom?: CustomAi | undefined;
};

export const chatLimit = { text: 100_000, size: 5_000_000 };

export class CustomAiError extends AccountError {}

export type ServerAiInfo = {
  available: boolean;
  model?: string | undefined;
  host?: string | undefined;
};

export const hostOf = (url: string): string | undefined => {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.host : undefined;
  } catch {
    return undefined;
  }
};

export const normalizeCustomAi = (input: {
  url?: string | undefined;
  model?: string | undefined;
  key?: string | undefined;
}): CustomAi | undefined => {
  const url = input.url?.trim().replace(/\/+$/, "") ?? "";
  const model = input.model?.trim() ?? "";
  const key = input.key?.trim() ?? "";
  if (!hostOf(url) || !model) return undefined;
  return { url, model, ...(key && { key }) };
};

export const parseAiConfig = (raw: unknown): AiConfig => {
  if (typeof raw !== "object" || raw === null) return { target: "server" };
  const record: Record<string, unknown> = { ...raw };
  const rawCustom: Record<string, unknown> | undefined =
    typeof record.custom === "object" && record.custom !== null ? { ...record.custom } : undefined;
  const custom = rawCustom
    ? normalizeCustomAi({
        url: typeof rawCustom.url === "string" ? rawCustom.url : undefined,
        model: typeof rawCustom.model === "string" ? rawCustom.model : undefined,
        key: typeof rawCustom.key === "string" ? rawCustom.key : undefined,
      })
    : undefined;
  const target: AiTarget = record.target === "custom" ? "custom" : "server";
  return { target, ...(custom && { custom }) };
};

export const activeAi = (config: AiConfig, server: ServerAiInfo) => {
  if (config.target === "custom" && config.custom) {
    return {
      kind: "custom" as const,
      ready: true as const,
      model: config.custom.model,
      host: hostOf(config.custom.url) ?? config.custom.url,
      custom: config.custom,
    };
  }
  if (server.available) {
    return {
      kind: "server" as const,
      ready: true as const,
      model: server.model,
      host: server.host,
    };
  }
  return { kind: "none" as const, ready: false as const };
};

export const askOpenAi = async (
  custom: CustomAi,
  messages: Chat,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<string> => {
  const endpoint = `${custom.url.replace(/\/+$/, "")}/chat/completions`;
  const res = await request(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(custom.key && { authorization: `Bearer ${custom.key}` }),
    },
    body: JSON.stringify({ model: custom.model, messages }),
  }).catch(() => {
    throw new CustomAiError(0);
  });
  if (!res.ok) throw new CustomAiError(res.status);
  const body: unknown = await res.json().catch(() => null);
  const content =
    typeof body === "object" &&
    body !== null &&
    "choices" in body &&
    Array.isArray(body.choices) &&
    body.choices[0]?.message?.content;
  if (typeof content !== "string") throw new CustomAiError(502);
  return content;
};

export const askWith =
  (config: () => AiConfig, account?: { ask: (messages: Chat) => Promise<string> }) =>
  (messages: Chat) => {
    const { target, custom } = config();
    if (target === "custom" && custom) return askOpenAi(custom, messages);
    if (account) return account.ask(messages);
    return Promise.reject(new AccountError(404));
  };
