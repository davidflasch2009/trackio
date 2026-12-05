import { expect, test } from "vite-plus/test";
import { macroSplit } from "./nutrients.ts";

test("macroSplit shares energy between protein, carbs and fat, none without macros", () => {
  const split = macroSplit({ kcal: 372, protein: 13.5, carbs: 58.7, fat: 7 })!;
  expect(split.protein + split.carbs + split.fat).toBeCloseTo(1);
  expect(split.fat).toBeCloseTo(63 / (54 + 234.8 + 63));
  expect(macroSplit({ kcal: 0, protein: 0, carbs: 0, fat: 0 })).toBeUndefined();
});
