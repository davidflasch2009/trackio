import { expect, test } from "vite-plus/test";
import { friendTarget, inviteLink } from "./friends.ts";

test("friendTarget reads an invite link, a pasted name or nothing usable", () => {
  const invite = "0123456789abcdef0123456789abcdef";
  expect(friendTarget(inviteLink("https://trackio.anien.me/", invite))).toEqual({ invite });
  expect(friendTarget(` Join me: https://x.example/?a=1&friend=${invite} `)).toEqual({ invite });
  expect(friendTarget(" @Luca.M ")).toEqual({ name: "luca.m" });
  expect(friendTarget("lu")).toBeUndefined();
  expect(friendTarget("luca m")).toBeUndefined();
  expect(friendTarget("https://x.example/?friend=short")).toBeUndefined();
});
