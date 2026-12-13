import { expect, test } from "vite-plus/test";
import {
  friendPublicKey,
  isPublicKey,
  isSealed,
  isSensitive,
  seal,
  sealForFriend,
  unseal,
  unsealFromFriend,
  vaultKey,
} from "./vault.ts";

const key = vaultKey("correct horse", "Me@Example.com");
const blood = {
  id: "blood:1",
  updatedAt: 5,
  data: { kind: "blood", day: "2026-12-01", results: [] },
};

test("sensitive docs are sealed per version and only the right key opens them", () => {
  expect(vaultKey("correct horse", "me@example.com ")).toBe(key);
  expect(vaultKey("correct horse", "you@example.com")).not.toBe(key);
  const sealed = seal(blood, key);
  expect(isSealed(sealed)).toBe(true);
  expect(JSON.stringify(sealed)).not.toContain("2026-12-01");
  expect(seal({ ...blood, updatedAt: 6 }, key).data).not.toEqual(sealed.data);
  expect(unseal(sealed, key)).toEqual(blood);
  expect(() => unseal(sealed, vaultKey("wrong", "me@example.com"))).toThrow();
  expect(() => unseal({ ...sealed, updatedAt: 6 }, key)).toThrow();
});

test("other docs and tombstones pass through untouched", () => {
  const water = { id: "w", updatedAt: 1, data: { kind: "water", ml: 300 } };
  expect(seal(water, key)).toBe(water);
  const tomb = { id: "blood:1", updatedAt: 9, deleted: true as const };
  expect(isSensitive(tomb)).toBe(false);
  expect(seal(tomb, key)).toBe(tomb);
});

test("per-friend sealing only opens for the intended friend and never leaks plaintext", () => {
  const alice = vaultKey("alice secret", "alice@example.com");
  const bob = vaultKey("bob secret", "bob@example.com");
  const eve = vaultKey("eve secret", "eve@example.com");
  const alicePub = friendPublicKey(alice);
  const bobPub = friendPublicKey(bob);
  expect(isPublicKey(alicePub)).toBe(true);
  expect(isPublicKey(bobPub)).toBe(true);
  expect(alicePub).not.toBe(bobPub);

  const sealed = sealForFriend(blood, alice, bobPub);
  expect(sealed.box).not.toContain("2026-12-01");
  expect(unsealFromFriend(sealed, bob, alicePub)).toEqual(blood);
  expect(() => unsealFromFriend(sealed, eve, alicePub)).toThrow();
  expect(() => unsealFromFriend(sealed, alice, bobPub)).toThrow();
  expect(() => unsealFromFriend({ ...sealed, updatedAt: 6 }, bob, alicePub)).toThrow();
});
