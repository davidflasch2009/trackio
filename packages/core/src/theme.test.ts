import { expect, test } from "vite-plus/test";
import { fit, held, hex, hslOf, mix } from "./theme.ts";

test("mix blends 2 hex colors per channel", () => {
  expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  expect(mix("#1f9d55", "#ffffff", 0)).toBe("#1f9d55");
  expect(mix("#1f9d55", "#000000", 1)).toBe("#000000");
});

test("fit shrinks text beyond its character budget", () => {
  expect(fit("1,234", 6)).toBe(1);
  expect(fit("-12,345", 6)).toBeCloseTo(6 / 7);
});

test("hex and hslOf convert both ways", () => {
  expect(hex([0, 100, 50])).toBe("#ff0000");
  expect(hex([120, 100, 25])).toBe("#008000");
  expect(hex([0, 0, 100])).toBe("#ffffff");
  expect(hslOf("#ff0000")).toEqual([0, 100, 50]);
  expect(hslOf("#8e8e93")).toEqual([240, 2, 57]);
});

test("held keeps the hue of a gray the picker made, and follows outside changes", () => {
  expect(held([200, 0, 40], hex([200, 0, 40]))).toEqual([200, 0, 40]);
  expect(held([200, 0, 40], "#ff0000")).toEqual([0, 100, 50]);
});
