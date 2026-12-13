import {
  createDecipheriv,
  createECDH,
  createHmac,
  createPublicKey,
  randomBytes,
  verify,
} from "node:crypto";
import { expect, test } from "vite-plus/test";
import { encrypt, isSubscription, newVapid, sendPush, vapidAuth } from "./push.ts";

const hkdf = (salt: Buffer, ikm: Buffer, info: Buffer, length: number) => {
  const prk = createHmac("sha256", salt).update(ikm).digest();
  return createHmac("sha256", prk)
    .update(Buffer.concat([info, Buffer.from([1])]))
    .digest()
    .subarray(0, length);
};

const browser = () => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const auth = randomBytes(16);
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc",
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: auth.toString("base64url"),
  };
  const decrypt = (message: Buffer) => {
    const salt = message.subarray(0, 16);
    const sender = message.subarray(21, 21 + message.readUInt8(20));
    const ikm = hkdf(
      auth,
      ecdh.computeSecret(sender),
      Buffer.concat([Buffer.from("WebPush: info\0"), ecdh.getPublicKey(), sender]),
      32,
    );
    const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
    const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
    const body = message.subarray(21 + sender.length);
    const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
    decipher.setAuthTag(body.subarray(-16));
    const plain = Buffer.concat([decipher.update(body.subarray(0, -16)), decipher.final()]);
    expect(plain.at(-1)).toBe(2);
    return plain.subarray(0, -1).toString();
  };
  return { subscription, decrypt };
};

test("a push message opens only with the browser's keys, signed by our VAPID key", async () => {
  const vapid = newVapid();
  const { subscription, decrypt } = browser();
  expect(decrypt(encrypt(Buffer.from("Hallo Freunde"), subscription))).toBe("Hallo Freunde");
  expect(() => browser().decrypt(encrypt(Buffer.from("x"), subscription))).toThrow();

  const sent: { url: string; init: RequestInit }[] = [];
  const status = await sendPush(
    subscription,
    { title: "luna", body: "Proud of you", url: "/?friends" },
    vapid,
    "https://trackio.anien.me",
    async (url, init) => {
      sent.push({ url, init });
      return { status: 201 };
    },
  );
  expect(status).toBe(201);
  const headers = new Headers(sent[0]?.init.headers);
  expect(headers.get("content-encoding")).toBe("aes128gcm");
  const body = sent[0]?.init.body;
  if (!(body instanceof Uint8Array)) throw new Error("no body");
  expect(JSON.parse(decrypt(Buffer.from(body)))).toEqual({
    title: "luna",
    body: "Proud of you",
    url: "/?friends",
  });

  const [, token, key] = /^vapid t=(\S+), k=(\S+)$/.exec(headers.get("authorization") ?? "") ?? [];
  expect(key).toBe(vapid.publicKey);
  const [head, claims, signature] = (token ?? "").split(".");
  expect(JSON.parse(Buffer.from(claims ?? "", "base64url").toString())).toMatchObject({
    aud: "https://fcm.googleapis.com",
    sub: "https://trackio.anien.me",
  });
  const point = Buffer.from(vapid.publicKey, "base64url");
  const publicKey = createPublicKey({
    key: {
      kty: "EC",
      crv: "P-256",
      x: point.subarray(1, 33).toString("base64url"),
      y: point.subarray(33, 65).toString("base64url"),
    },
    format: "jwk",
  });
  expect(
    verify(
      "sha256",
      Buffer.from(`${head}.${claims}`),
      { key: publicKey, dsaEncoding: "ieee-p1363" },
      Buffer.from(signature ?? "", "base64url"),
    ),
  ).toBe(true);
  expect(vapidAuth("https://web.push.apple.com/x", vapid, "mailto:a@b.c")).toMatch(/^vapid t=/);
});

test("only https endpoints of known push services are accepted", () => {
  const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
  expect(isSubscription({ endpoint: "https://fcm.googleapis.com/fcm/send/1", ...keys })).toBe(true);
  expect(isSubscription({ endpoint: "https://web.push.apple.com/QA", ...keys })).toBe(true);
  expect(isSubscription({ endpoint: "https://jmt17.google.com/fcm/send/e_o9", ...keys })).toBe(
    true,
  );
  expect(isSubscription({ endpoint: "https://evilgoogle.com/fcm/send/e_o9", ...keys })).toBe(false);
  expect(
    isSubscription({ endpoint: "https://updates.push.services.mozilla.com/wpush/v2/x", ...keys }),
  ).toBe(true);
  expect(isSubscription({ endpoint: "http://fcm.googleapis.com/x", ...keys })).toBe(false);
  expect(isSubscription({ endpoint: "https://localhost:3000/x", ...keys })).toBe(false);
  expect(isSubscription({ endpoint: "https://evil.example/fcm.googleapis.com", ...keys })).toBe(
    false,
  );
  expect(isSubscription({ endpoint: "https://fcm.googleapis.com/x", p256dh: "x", auth: "y" })).toBe(
    false,
  );
  expect(isSubscription(null)).toBe(false);
});
