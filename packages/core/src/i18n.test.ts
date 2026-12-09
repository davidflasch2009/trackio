import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { clockFormat, dayFormat, pickLanguage, translator } from "./i18n.ts";

test("pickLanguage takes the first supported language and falls back to English", () => {
  expect(pickLanguage(["fr-FR", "de-AT", "en-US"])).toBe("de");
  expect(pickLanguage(["en-GB", "de"])).toBe("en");
  expect(pickLanguage(["fr"])).toBe("en");
  expect(pickLanguage([])).toBe("en");
});

test("translator fills in numbers in the language's format and picks the plural form without Intl.PluralRules, which Hermes lacks", () => {
  vi.stubGlobal("Intl", { NumberFormat: Intl.NumberFormat });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const de = translator("de");
  expect(de("nutrients.chosen", { count: 3, total: 1250 })).toBe("3 von 1.250 ausgewählt");
  expect(de("water.entries", { count: 1 })).toBe("1 Glas");
  expect(de("water.entries", { count: 3 })).toBe("3 Gläser");
  expect(translator("en")("water.entries", { count: 0 })).toBe("0 glasses");
});

test("dayFormat reads the day as a local date and reuses formatters", () => {
  const fmt = dayFormat("de", { weekday: "long", day: "numeric", month: "long" });
  expect(fmt("2026-12-01")).toBe("Dienstag, 1. Dezember");
  expect(dayFormat("de", { weekday: "long", day: "numeric", month: "long" })).toBe(fmt);
});

test("clockFormat shows a stored 24-hour time in the language's clock", () => {
  expect(clockFormat("en")("23:08")).toMatch(/^11:08\sPM$/);
  expect(clockFormat("de")("08:30")).toBe("08:30");
  expect(clockFormat("de")(undefined)).toBe("");
});
