import { expect, test } from "vite-plus/test";
import { mix } from "./theme.ts";

test("mix blends 2 hex colors per channel", () => {
  expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  expect(mix("#1f9d55", "#ffffff", 0)).toBe("#1f9d55");
  expect(mix("#1f9d55", "#000000", 1)).toBe("#000000");
});
