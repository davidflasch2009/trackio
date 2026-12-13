import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  randomBytes,
  sign,
} from "node:crypto";

export type Vapid = { publicKey: string; privateKey: string };
export type Subscription = { endpoint: string; p256dh: string; auth: string };
export type Send = (url: string, init: RequestInit) => Promise<{ status: number }>;

const pushHosts = [
  ".googleapis.com",
  ".google.com",
  "updates.push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
];

const key64 = /^[A-Za-z0-9_-]{16,200}$/;

export const isSubscription = (value: unknown): value is Subscription => {
  if (typeof value !== "object" || value === null) return false;
  const fields = new Map(Object.entries(value));
  const [endpoint, p256dh, auth]: unknown[] = ["endpoint", "p256dh", "auth"].map((k) =>
    fields.get(k),
  );
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  if (typeof p256dh !== "string" || !key64.test(p256dh)) return false;
  if (typeof auth !== "string" || !key64.test(auth)) return false;
  const url = URL.parse(endpoint);
  return (
    url?.protocol === "https:" &&
    pushHosts.some((host) =>
      host.startsWith(".") ? url.hostname.endsWith(host) : url.hostname === host,
    )
  );
};

export const newVapid = (): Vapid => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    publicKey: ecdh.getPublicKey().toString("base64url"),
    privateKey: ecdh.getPrivateKey().toString("base64url"),
  };
};

const hkdf = (salt: Buffer, ikm: Buffer, info: Buffer, length: number) => {
  const prk = createHmac("sha256", salt).update(ikm).digest();
  return createHmac("sha256", prk)
    .update(Buffer.concat([info, Buffer.from([1])]))
    .digest()
    .subarray(0, length);
};

export const encrypt = (
  payload: Buffer,
  { p256dh, auth }: Subscription,
  salt = randomBytes(16),
) => {
  const local = createECDH("prime256v1");
  local.generateKeys();
  const them = Buffer.from(p256dh, "base64url");
  const us = local.getPublicKey();
  const ikm = hkdf(
    Buffer.from(auth, "base64url"),
    local.computeSecret(them),
    Buffer.concat([Buffer.from("WebPush: info\0"), them, us]),
    32,
  );
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const sealed = Buffer.concat([
    cipher.update(Buffer.concat([payload, Buffer.from([2])])),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  const header = Buffer.alloc(21);
  salt.copy(header);
  header.writeUInt32BE(4096, 16);
  header.writeUInt8(us.length, 20);
  return Buffer.concat([header, us, sealed]);
};

const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

export const vapidAuth = (endpoint: string, vapid: Vapid, subject: string, now = Date.now()) => {
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 60 * 60,
    sub: subject,
  })}`;
  const point = Buffer.from(vapid.publicKey, "base64url");
  const key = createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      d: vapid.privateKey,
      x: point.subarray(1, 33).toString("base64url"),
      y: point.subarray(33, 65).toString("base64url"),
    },
    format: "jwk",
  });
  const signature = sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${signature.toString("base64url")}, k=${vapid.publicKey}`;
};

export const sendPush = async (
  subscription: Subscription,
  message: { title: string; body: string; url: string },
  vapid: Vapid,
  subject: string,
  send: Send,
) =>
  (
    await send(subscription.endpoint, {
      method: "POST",
      headers: {
        TTL: "86400",
        Urgency: "normal",
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        Authorization: vapidAuth(subscription.endpoint, vapid, subject),
      },
      body: encrypt(Buffer.from(JSON.stringify(message)), subscription),
    })
  ).status;
