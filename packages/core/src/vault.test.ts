import { expect, test } from "vite-plus/test";
import { isSealed, isSensitive, seal, unseal, vaultKey } from "./vault.ts";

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
