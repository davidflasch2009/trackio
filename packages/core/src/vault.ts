import { gcmsiv } from "@noble/ciphers/aes.js";
import { x25519 } from "@noble/curves/ed25519.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import type { Doc, Stored } from "./store.ts";

export const sensitiveKinds = [
  "blood",
  "health",
  "bowel",
  "urine",
  "habit",
  "habitDay",
  "screentime",
  "photo",
  "todo",
] as const;

const kindOf = (data: unknown) =>
  typeof data === "object" && data !== null && "kind" in data ? data.kind : undefined;

export const isSensitive = (doc: { deleted?: true | undefined; data?: unknown }) =>
  !doc.deleted && sensitiveKinds.some((kind) => kind === kindOf(doc.data));

export const vaultKey = (passphrase: string, email: string) =>
  bytesToHex(
    pbkdf2(sha256, passphrase, `trackio:${email.trim().toLowerCase()}`, { c: 100_000, dkLen: 32 }),
  );

const asciiJson = (data: unknown) =>
  Uint8Array.from(
    JSON.stringify(data).replace(
      /[\u0080-\uffff]/g,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
    ),
    (c) => c.charCodeAt(0),
  );

const cipher = (key: string, doc: { id: string; updatedAt: number }) =>
  gcmsiv(hexToBytes(key), sha256(utf8ToBytes(`${doc.id}:${doc.updatedAt}`)).slice(0, 12));

export const seal = <T>(doc: Stored<T>, key: string) =>
  isSensitive(doc)
    ? {
        ...doc,
        data: {
          kind: "sealed",
          box: bytesToHex(cipher(key, doc).encrypt(asciiJson(doc.data))),
        },
      }
    : doc;

export const isSealed = (doc: { data?: unknown }) => kindOf(doc.data) === "sealed";

export const unseal = <T>(
  doc: { id: string; updatedAt: number; seq?: number | undefined; data?: unknown },
  key: string,
): Doc<T> => {
  const box =
    typeof doc.data === "object" && doc.data !== null && "box" in doc.data ? doc.data.box : "";
  const plain = cipher(key, doc).decrypt(hexToBytes(typeof box === "string" ? box : ""));
  const data: T = JSON.parse(Array.from(plain, (b) => String.fromCharCode(b)).join(""));
  return {
    id: doc.id,
    updatedAt: doc.updatedAt,
    ...(doc.seq !== undefined && { seq: doc.seq }),
    data,
  };
};

export const isPublicKey = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

const friendSecret = (key: string) => sha256(utf8ToBytes(`trackio:friend-x25519:${key}`));

export const friendPublicKey = (key: string) => bytesToHex(x25519.getPublicKey(friendSecret(key)));

const friendPairKey = (key: string, theirPublicKey: string, senderPublicKey: string) =>
  bytesToHex(
    hkdf(
      sha256,
      x25519.getSharedSecret(friendSecret(key), hexToBytes(theirPublicKey)),
      undefined,
      utf8ToBytes(`trackio:friend:${senderPublicKey}`),
      32,
    ),
  );

export type SealedCopy = { id: string; updatedAt: number; box: string };

export const sealForFriend = <T>(doc: Doc<T>, key: string, friendKey: string): SealedCopy => ({
  id: doc.id,
  updatedAt: doc.updatedAt,
  box: bytesToHex(
    cipher(friendPairKey(key, friendKey, friendPublicKey(key)), doc).encrypt(asciiJson(doc.data)),
  ),
});

export const unsealFromFriend = <T>(doc: SealedCopy, key: string, ownerKey: string): Doc<T> => {
  const plain = cipher(friendPairKey(key, ownerKey, ownerKey), doc).decrypt(hexToBytes(doc.box));
  const data: T = JSON.parse(Array.from(plain, (b) => String.fromCharCode(b)).join(""));
  return { id: doc.id, updatedAt: doc.updatedAt, data };
};
