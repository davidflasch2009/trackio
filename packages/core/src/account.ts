import type { ServerAiInfo } from "./ai.ts";
import type { Food } from "./diary.ts";
import type { Key } from "./i18n.ts";
import type { Store, Stored } from "./store.ts";
import { page, startSync } from "./sync.ts";

export type Session = { email: string; token: string };
export type Keep = {
  load: () => Promise<Session | null>;
  save: (session: Session | null) => Promise<void>;
};
export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };
export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
};
export type Chat = ChatMessage[];
export type AccountState = { session: Session | null; syncedAt?: number; error?: Key };

const keys: Record<number, Key> = {
  0: "account.offline",
  400: "account.invalid",
  401: "account.wrong",
  409: "account.unsynced",
  413: "account.full",
  422: "account.taken",
};

export class AccountError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`account request failed with ${status}`);
    this.status = status;
  }
}

export const errorKey = (error: unknown): Key =>
  (error instanceof AccountError && keys[error.status]) || "account.failed";

export function createAccount<T>(
  store: Store<T>,
  server: string,
  keep: Keep,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  let state: AccountState = { session: null };
  let sync: ReturnType<typeof startSync<T>> | undefined;
  let ending: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const set = (next: AccountState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const post = async (path: string, body: object, token?: string) => {
    const res = await request(`${server}/api/${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    }).catch(() => {
      throw new AccountError(0);
    });
    if (!res.ok) throw new AccountError(res.status);
    return res;
  };

  const end = async () => {
    await sync?.stop();
    sync = undefined;
    set({ session: null });
    await keep.save(null);
    await store.clear();
  };

  const begin = async (session: Session) => {
    await sync?.stop();
    await keep.save(session);
    set({ session });
    sync = startSync(
      store,
      async (body) => (await post("sync", body, session.token)).json(),
      (error) => {
        if (error instanceof AccountError && error.status === 401) ending = end();
        else set(error ? { session, error: errorKey(error) } : { session, syncedAt: Date.now() });
      },
    );
  };

  const enter = (path: string) => async (email: string, password: string) => {
    const res = await post(`auth/${path}`, { email, password, name: "" });
    const session = { email, token: res.headers.get("set-auth-token") ?? "" };
    if (path === "sign-in/email")
      /* eslint-disable no-await-in-loop */
      for (let since = 0; ;) {
        const got: Stored<T>[] = await (
          await post("sync", { since, docs: [] }, session.token)
        ).json();
        await store.merge(got, true);
        if (got.length < page) break;
        since = Math.max(...got.map((doc) => doc.seq ?? 0));
      }
    /* eslint-enable no-await-in-loop */
    await begin(session);
  };

  return {
    ready: keep.load().then((session) => session && begin(session)),
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    signUp: enter("sign-up/email"),
    logIn: enter("sign-in/email"),
    sync: async () => {
      await sync?.run();
      await ending;
    },
    logOut: async () => {
      const token = state.session?.token;
      await sync?.run();
      if (store.pending().length > 0) throw new AccountError(409);
      await post("auth/sign-out", {}, token).catch(() => {});
      await end();
    },
    aiInfo: async (): Promise<ServerAiInfo> => {
      const token = state.session?.token;
      const res = await request(`${server}/api/ai`, {
        headers: { ...(token && { authorization: `Bearer ${token}` }) },
      }).catch(() => undefined);
      if (res?.status !== 204) return { available: false };
      const model = res.headers.get("x-ai-model")?.trim() || undefined;
      const host = res.headers.get("x-ai-host")?.trim() || undefined;
      return { available: true, ...(model && { model }), ...(host && { host }) };
    },
    ask: async (messages: Chat) => {
      const body: unknown = await (await post("ai", { messages }, state.session?.token)).json();
      if (typeof body !== "object" || body === null || !("content" in body)) return "";
      return typeof body.content === "string" ? body.content : "";
    },
    editProduct: async ({ name, per100g, source = "" }: Food) => {
      await post(
        `products/${encodeURIComponent(source.replace(/^trackio:/, ""))}`,
        { name, per100g },
        state.session?.token,
      );
    },
    deleteAccount: async (password: string) => {
      await post("auth/delete-user", { password }, state.session?.token);
      await end();
    },
  };
}
