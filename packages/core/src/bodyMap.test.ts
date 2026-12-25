import { expect, test } from "vite-plus/test";
import { bodyMap, bodyMapFor, bodyMaps, bodyMirror, bodyViewBox } from "./bodyMap.ts";
import { muscleGroups } from "./exerciseSeeds.ts";

test("bodyMapFor returns the female figure for female profiles and falls back to male", () => {
  expect(bodyMapFor("female")).toBe(bodyMaps.female);
  expect(bodyMapFor("male")).toBe(bodyMaps.male);
  expect(bodyMapFor(undefined)).toBe(bodyMap);
});

test("both male and female body maps cover all 16 anatomical muscle groups", () => {
  const expected = muscleGroups.filter((m) => m !== "cardio");
  for (const sex of ["male", "female"] as const) {
    const figure = bodyMaps[sex];
    const covered = new Set([
      ...figure.front.muscles.map(([m]) => m),
      ...figure.back.muscles.map(([m]) => m),
    ]);
    for (const muscle of expected) expect(covered.has(muscle)).toBe(true);
    for (const view of [figure.front, figure.back]) {
      expect(view.outline.length).toBeGreaterThan(100);
      expect(bodyViewBox(view).split(" ")).toHaveLength(4);
      expect(bodyMirror(view)).toContain("scale(-1 1)");
      for (const [, paths] of view.muscles) expect(paths.length).toBeGreaterThan(0);
    }
  }
});
