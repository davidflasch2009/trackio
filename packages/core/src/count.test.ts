import { expect, test } from "vite-plus/test";
import { step } from "./count.ts";

test("step counts up and down but never below 0", () => {
  expect(step(0, 1)).toBe(1);
  expect(step(2, -1)).toBe(1);
  expect(step(0, -1)).toBe(0);
});
