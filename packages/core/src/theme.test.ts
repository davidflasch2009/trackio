import { expect, test } from "vite-plus/test";
import { fit, mix } from "./theme.ts";

test("mix blends 2 hex colors per channel", () => {
  expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  expect(mix("#1f9d55", "#ffffff", 0)).toBe("#1f9d55");
  expect(mix("#1f9d55", "#000000", 1)).toBe("#000000");
});

test("fit shrinks text beyond its character budget", () => {
  expect(fit("1,234", 6)).toBe(1);
  expect(fit("-12,345", 6)).toBeCloseTo(6 / 7);
});
