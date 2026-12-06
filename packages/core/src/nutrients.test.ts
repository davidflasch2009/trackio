import { expect, test } from "vite-plus/test";
import { macroSplit, extras, nutrientGroups } from "./nutrients.ts";

test("macroSplit shares energy between protein, carbs and fat, leaving the rest (alcohol) empty, none without macros", () => {
  const split = macroSplit({ kcal: 350, protein: 13.5, carbs: 58.7, fat: 7 })!;
  expect(split.protein + split.carbs + split.fat).toBeCloseTo(1);
  expect(split.fat).toBeCloseTo(63 / (54 + 234.8 + 63));
  expect(macroSplit({ kcal: 127, protein: 0, carbs: 7, fat: 0 })?.carbs).toBeCloseTo(28 / 127);
  expect(macroSplit({ kcal: 0, protein: 0, carbs: 0, fat: 0 })).toBeUndefined();
});

test("the details table lists every extra nutrient exactly once", () => {
  expect(nutrientGroups.flatMap(([, items]) => items).sort()).toEqual([...extras].sort());
});
