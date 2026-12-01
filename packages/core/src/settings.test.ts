import { expect, test } from "vite-plus/test";
import { schemeOf, settingsOf } from "./settings.ts";

test("settingsOf falls back to auto theme and the first accent", () => {
  expect(settingsOf([])).toEqual({ kind: "settings", theme: "auto", accent: "#1f9d55" });
  const saved = { kind: "settings", theme: "dark", accent: "#ff375f" } as const;
  expect(settingsOf([{ id: "settings", updatedAt: 1, data: saved }])).toBe(saved);
});

test("schemeOf follows the system only on auto", () => {
  expect(schemeOf("auto", true)).toBe("dark");
  expect(schemeOf("auto", false)).toBe("light");
  expect(schemeOf("light", true)).toBe("light");
});
