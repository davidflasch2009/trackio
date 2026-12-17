import type { ServerAiInfo } from "./ai.ts";
import { withoutSeq } from "./backup.ts";
import { dayOf, type Food } from "./diary.ts";
import { barcodeOf } from "./food.ts";
import {
  isEncryptedCategory,
  openFriendDay,
  sealFriendDocs,
  sharedWith,
  sharingId,
  sharingOf,
  type Cheer,
  type FeedEntry,
  type Friend,
  type FriendDay,
  type FriendNote,
  type Friends,
  type InboxNote,
} from "./friends.ts";
import type { Key } from "./i18n.ts";
import type { Store, Stored } from "./store.ts";
import { page, startSync } from "./sync.ts";
import {
  friendPublicKey,
  isPublicKey,
  isSealed,
  isSensitive,
  seal,
  unseal,
  vaultKey,
} from "./vault.ts";

export type Session = { email: string; token: string };
export type Keep = {
  load: () => Promise<Session | null>;
  save: (session: Session | null) => Promise<void>;
  loadKey?: () => Promise<string | null>;
  saveKey?: (key: string | null) => Promise<void>;
  loadServer?: () => Promise<string | null>;
  saveServer?: (url: string | null) => Promise<void>;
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
  423: "vault.wrong",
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

export const errorKey = (error: unknown, own: Record<number, Key> = {}): Key =>
  (error instanceof AccountError && (own[error.status] ?? keys[error.status])) || "account.failed";

export const normalizeServerUrl = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const path = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${path}`;
  } catch {
    return null;
  }
};

export function createAccount<T>(
  store: Store<T>,
  defaultServer: string | undefined,
  keep: Keep,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
) {
  const fallbackServer = defaultServer
    ? (normalizeServerUrl(defaultServer) ?? undefined)
    : undefined;
  let currentServer: string | undefined = fallbackServer;
  let state: AccountState = { session: null };
  let sync: ReturnType<typeof startSync<T>> | undefined;
  let ending: Promise<void> | undefined;
  let key: string | undefined;
  let publishedKey: string | undefined;
  const sealedFingerprints = new Map<string, string>();
  const syncable = (doc: Stored<T>) => !isSensitive(doc) || !!key;
  const opened = (docs: Stored<T>[], using = key): Stored<T>[] =>
    docs.flatMap((doc) => (!isSealed(doc) ? [doc] : using ? [unseal<T>(doc, using)] : []));
  const pull = async (token: string, using = key) => {
    const all: Stored<T>[] = [];
    /* eslint-disable no-await-in-loop */
    for (let since = 0; ;) {
      const got: Stored<T>[] = await (await post("sync", { since, docs: [] }, token)).json();
      all.push(...opened(got, using));
      if (got.length < page) break;
      since = Math.max(...got.map((doc) => doc.seq ?? 0));
    }
    /* eslint-enable no-await-in-loop */
    return all;
  };
  const listeners = new Set<() => void>();
  const set = (next: AccountState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const post = async (path: string, body: object, token?: string) => {
    if (!currentServer) throw new AccountError(0);
    const res = await request(`${currentServer}/api/${path}`, {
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

  const get = async (path: string) => {
    if (!currentServer) throw new AccountError(0);
    const res = await request(`${currentServer}/api/${path}`, {
      headers: { authorization: `Bearer ${state.session?.token}` },
    }).catch(() => {
      throw new AccountError(0);
    });
    if (!res.ok) throw new AccountError(res.status);
    return res;
  };

  const publishKey = async (token: string, using: string) => {
    const publicKey = friendPublicKey(using);
    if (publishedKey === `${token}:${publicKey}`) return;
    await post("friends/key", { publicKey }, token);
    publishedKey = `${token}:${publicKey}`;
  };

  const loadFriends = async (): Promise<Friends | null> => {
    try {
      return await (await get("friends")).json();
    } catch {
      return null;
    }
  };

  const syncFriendShares = async (force = false, knownFriends?: Friend[]) => {
    const session = state.session;
    const using = key;
    if (!session || !using) return;
    await publishKey(session.token, using).catch(() => {});
    const sharing = sharingOf(store.docs().find((doc) => doc.id === sharingId)?.data);
    const hasEncryptedRule =
      sharing.all.some(isEncryptedCategory) ||
      Object.values(sharing.friends).some((list) => list.some(isEncryptedCategory));
    if (!hasEncryptedRule && !force && sealedFingerprints.size === 0) return;
    const list = knownFriends ?? (await loadFriends())?.friends;
    if (!list) return;
    const today = dayOf(new Date());
    const allDocs = store.docs();
    await Promise.all(
      list.map(async (friend) => {
        const allowed = sharedWith(sharing, friend.id).filter(isEncryptedCategory);
        if (allowed.length === 0 || !friend.publicKey || !isPublicKey(friend.publicKey)) {
          if (
            sealedFingerprints.get(friend.id) !== "" &&
            (force || sealedFingerprints.has(friend.id))
          ) {
            await post("friends/sealed", { friend: friend.id, docs: [] }, session.token).catch(
              () => {},
            );
            sealedFingerprints.set(friend.id, "");
          }
          return;
        }
        const sealed = sealFriendDocs(allDocs, allowed, using, friend.publicKey, today);
        const fp = `${friend.publicKey}|${allowed.join(",")}|${sealed.map((d) => `${d.id}:${d.updatedAt}:${d.category}`).join(",")}`;
        if (!force && sealedFingerprints.get(friend.id) === fp) return;
        await post("friends/sealed", { friend: friend.id, docs: sealed }, session.token).catch(
          () => {},
        );
        sealedFingerprints.set(friend.id, fp);
      }),
    );
  };

  const end = async () => {
    await sync?.stop();
    sync = undefined;
    set({ session: null });
    await keep.save(null);
    key = undefined;
    publishedKey = undefined;
    sealedFingerprints.clear();
    await keep.saveKey?.(null);
    await store.clear();
  };

  const begin = async (session: Session) => {
    await sync?.stop();
    await keep.save(session);
    set({ session });
    if (key) void publishKey(session.token, key).catch(() => {});
    sync = startSync(
      store,
      async (body) => {
        const hadSharing = body.docs.some((doc) => doc.id === sharingId);
        const hadSensitive = body.docs.some((doc) => isSensitive(doc) || doc.deleted);
        const got = opened(
          await (
            await post(
              "sync",
              { ...body, docs: body.docs.map((doc) => (key ? seal(doc, key) : doc)) },
              session.token,
            )
          ).json(),
        );
        if (key && (hadSharing || hadSensitive)) void syncFriendShares(hadSharing);
        return got;
      },
      (error) => {
        if (error instanceof AccountError && error.status === 401) ending = end();
        else set(error ? { session, error: errorKey(error) } : { session, syncedAt: Date.now() });
      },
      syncable,
    );
  };

  const enter = (path: string) => async (email: string, password: string) => {
    const res = await post(`auth/${path}`, { email, password, name: "" });
    const session = { email, token: res.headers.get("set-auth-token") ?? "" };
    if (path === "sign-in/email") await store.merge(await pull(session.token), true);
    await begin(session);
  };

  return {
    ready: Promise.all([keep.load(), keep.loadKey?.(), keep.loadServer?.()]).then(
      ([session, saved, savedServer]) => {
        if (savedServer === "") currentServer = undefined;
        else if (savedServer) currentServer = normalizeServerUrl(savedServer) ?? fallbackServer;
        key = saved ?? undefined;
        if (session && currentServer) return begin(session);
        set({ session: null });
        return undefined;
      },
    ),
    defaultServer: fallbackServer,
    server: () => currentServer,
    setServer: async (next: string | null) => {
      const target =
        next === null ? fallbackServer : next === "" ? undefined : normalizeServerUrl(next);
      if (next !== null && next !== "" && !target) throw new AccountError(400);
      const token = state.session?.token;
      await sync?.stop();
      sync = undefined;
      if (token && currentServer) await post("auth/sign-out", {}, token).catch(() => {});
      await keep.save(null);
      key = undefined;
      publishedKey = undefined;
      sealedFingerprints.clear();
      await keep.saveKey?.(null);
      const savedValue = next === null ? null : next === "" ? "" : target!;
      await keep.saveServer?.(savedValue);
      currentServer = target ?? undefined;
      const localDocs = store.all();
      if (localDocs.some((doc) => doc.seq !== undefined)) {
        await store.merge(localDocs.map(withoutSeq), true);
      }
      set({ session: null });
    },
    encrypted: () => !!key,
    unlock: async (passphrase: string) => {
      const session = state.session;
      if (!session) return;
      const candidate = vaultKey(passphrase, session.email);
      const docs = await pull(session.token, candidate).catch((error: unknown) => {
        throw error instanceof AccountError ? error : new AccountError(423);
      });
      key = candidate;
      await keep.saveKey?.(candidate);
      await store.merge(docs);
      await Promise.all(
        store
          .docs()
          .filter(isSensitive)
          .map((doc) => store.put(doc.data, doc.id)),
      );
      set({ ...state });
      await sync?.run();
      await syncFriendShares(true);
    },
    lock: async () => {
      key = undefined;
      publishedKey = undefined;
      sealedFingerprints.clear();
      await keep.saveKey?.(null);
      set({ ...state });
    },
    syncFriendShares,
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    signUp: enter("sign-up/email"),
    logIn: enter("sign-in/email"),
    requestPasswordReset: async (email: string, redirectTo?: string) => {
      await post("auth/request-password-reset", {
        email: email.trim(),
        ...(redirectTo && { redirectTo }),
      });
    },
    resetPassword: async (token: string, newPassword: string) => {
      await post("auth/reset-password", { token: token.trim(), newPassword });
    },
    sendVerificationEmail: async (email?: string, callbackURL?: string) => {
      const target = (email ?? state.session?.email ?? "").trim();
      if (!target) throw new AccountError(400);
      await post(
        "auth/send-verification-email",
        { email: target, ...(callbackURL && { callbackURL }) },
        state.session?.token,
      );
    },
    emailVerified: async (): Promise<boolean | undefined> => {
      if (!state.session) return undefined;
      try {
        const body: unknown = await (await get("auth/get-session")).json();
        if (
          typeof body === "object" &&
          body !== null &&
          "user" in body &&
          typeof body.user === "object" &&
          body.user !== null &&
          "emailVerified" in body.user &&
          typeof body.user.emailVerified === "boolean"
        ) {
          return body.user.emailVerified;
        }
      } catch {}
      return undefined;
    },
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
      if (!currentServer) return { available: false };
      const token = state.session?.token;
      const res = await request(`${currentServer}/api/ai`, {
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
    friends: async (
      change?: "name" | "invite" | "add" | "accept" | "remove" | "seen",
      body: object = {},
    ): Promise<Friends> => {
      const result: Friends = change
        ? await (await post(`friends/${change}`, body, state.session?.token)).json()
        : await (await get("friends")).json();
      if (change === "remove" && "id" in body && typeof body.id === "string") {
        sealedFingerprints.delete(body.id);
      } else if (key) {
        void syncFriendShares(false, result.friends);
      }
      return result;
    },
    friendDay: async (id: string, day: string): Promise<FriendDay> => {
      const got: FriendDay = await (
        await get(`friends/${encodeURIComponent(id)}/day/${day}`)
      ).json();
      return openFriendDay(got, key);
    },
    feed: async (day: string, days = 1): Promise<FeedEntry[]> => {
      const entries: FeedEntry[] = await (await get(`friends/feed/${day}?days=${days}`)).json();
      return entries.map((entry) => openFriendDay(entry, key));
    },
    inbox: async (): Promise<InboxNote[]> => (await get("friends/notes")).json(),
    notes: async (
      friend: string,
      day: string,
      add?: { text: string } | { cheer: Cheer },
    ): Promise<FriendNote[]> => {
      const path = `friends/${encodeURIComponent(friend)}/notes`;
      if (add) return (await post(path, { day, ...add }, state.session?.token)).json();
      return (await get(`${path}/${day}`)).json();
    },
    deleteNote: async (id: string) => {
      await post(`friends/notes/${id}/delete`, {}, state.session?.token);
    },
    pushKey: async (): Promise<string> => {
      const body: unknown = await (await get("push/key")).json();
      return typeof body === "object" &&
        body !== null &&
        "key" in body &&
        typeof body.key === "string"
        ? body.key
        : "";
    },
    push: async (
      change: "subscribe" | "unsubscribe",
      subscription: { endpoint: string; p256dh?: string; auth?: string; language?: string },
    ) => {
      await post(`push/${change}`, subscription, state.session?.token);
    },
    editProduct: async ({ name, per100g, source = "" }: Food) => {
      await post(
        `products/${encodeURIComponent(source.replace(/^trackio:/, ""))}`,
        { name, per100g },
        state.session?.token,
      );
    },
    publishOffProduct: async ({ name, per100g, source = "" }: Food) => {
      const code = source.startsWith("barcode:") ? barcodeOf(source.slice(8)) : undefined;
      if (!code || !state.session) return false;
      await post("off/products", { code, name, per100g }, state.session.token);
      return true;
    },
    deleteAccount: async (password: string) => {
      await post("auth/delete-user", { password }, state.session?.token);
      await end();
    },
  };
}
