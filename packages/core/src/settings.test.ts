import { expect, test } from "vite-plus/test";
import { extras } from "./nutrients.ts";
import { schemeOf, settingsOf, shownExtras } from "./settings.ts";

test("settingsOf falls back to auto theme, the first accent and no hidden nutrients, also for settings saved before hiding existed", () => {
  const fallback = { kind: "settings", theme: "auto", accent: "#1f9d55", hidden: [] };
  expect(settingsOf([])).toEqual(fallback);
  const old = { kind: "settings", theme: "dark", accent: "#ff375f" };
  // @ts-expect-error a doc synced from an older version
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: old }])).toEqual({ ...old, hidden: [] });
});

test("shownExtras keeps the table order without the hidden ones", () => {
  const shown = shownExtras({ ...settingsOf([]), hidden: ["salt", "fiber"] });
  expect(shown).toEqual(extras.filter((n) => n !== "salt" && n !== "fiber"));
  expect(shown).toHaveLength(extras.length - 2);
});
test("schemeOf follows the system only on auto", () => {
  expect(schemeOf("auto", true)).toBe("dark");
  expect(schemeOf("auto", false)).toBe("light");
  expect(schemeOf("light", true)).toBe("light");
});
