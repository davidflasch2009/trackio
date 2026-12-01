import { expect, test } from "vite-plus/test";
import { dayOf } from "./diary.ts";

test("dayOf uses the local calendar day, zero-padded", () => {
  expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  expect(dayOf(new Date(2026, 11, 31, 0, 0))).toBe("2026-12-31");
});
