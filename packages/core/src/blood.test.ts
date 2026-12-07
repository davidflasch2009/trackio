import { expect, test } from "vite-plus/test";
import {
  dueBloodCheck,
  findMarkers,
  flagOf,
  history,
  markerIds,
  markers,
  recommendedPanel,
  toBase,
  unitsOf,
} from "./blood.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";

test("toBase converts lab units to the first unit of a marker, HbA1c included", () => {
  expect(toBase("vitaminD", 75, "nmol/L")).toBeCloseTo(30, 1);
  expect(toBase("glucose", 5.5, "mmol/L")).toBeCloseTo(99, 0);
  expect(toBase("hba1c", 42, "mmol/mol")).toBeCloseTo(6.0, 1);
  expect(toBase("ferritin", 80, "µg/L")).toBe(80);
  expect(toBase("ferritin", 80, "unknown")).toBe(80);
});

test("every marker has a name in both languages and distinct units", () => {
  for (const id of markerIds) {
    expect(markers[id].en && markers[id].de).toBeTruthy();
    const names = unitsOf(id).map(([name]) => name);
    expect(new Set(names).size).toBe(names.length);
  }
});

test("recommendedPanel lists catalog markers once each and covers the core panel", () => {
  const ids = recommendedPanel.flatMap((entry) => entry.markers);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id in markers).toBe(true);
  expect(ids).toEqual(
    expect.arrayContaining([
      "hemoglobin",
      "ferritin",
      "vitaminD",
      "vitaminB12",
      "folate",
      "tsh",
      "hba1c",
      "glucose",
      "ldl",
      "alt",
      "creatinine",
      "sodium",
      "zinc",
      "crp",
      "uricAcid",
      "ck",
    ]),
  );
});

test("flagOf compares a result with the lab's range, open ends allowed", () => {
  const r = { marker: "ferritin", unit: "ng/mL", low: 30, high: 400 } as const;
  expect(flagOf({ ...r, value: 12 })).toBe("low");
  expect(flagOf({ ...r, value: 500 })).toBe("high");
  expect(flagOf({ ...r, value: 30 })).toBeUndefined();
  expect(flagOf({ marker: "crp", unit: "mg/L", value: 9, high: 5 })).toBe("high");
  expect(flagOf({ marker: "crp", unit: "mg/L", value: 9 })).toBeUndefined();
  expect(flagOf({ marker: "crp", unit: "mg/L", high: 5 })).toBeUndefined();
});

test("findMarkers searches names in the user's language without accents", () => {
  expect(findMarkers("hamo", "de")).toEqual(["hemoglobin"]);
  expect(findMarkers("vitamin", "en")).toEqual(["vitaminD", "vitaminB12"]);
  expect(findMarkers("  ", "en")).toEqual([]);
});

const vitaminD = (id: string, day: string, value: number, unit: string, low = 30): Doc<Data> => ({
  id,
  updatedAt: 1,
  data: { kind: "blood", day, results: [{ marker: "vitaminD", value, unit, low }] },
});

test("history lists a marker over time in its base unit, placed by date", () => {
  const docs = [
    vitaminD("b", "2026-07-01", 40, "ng/mL"),
    vitaminD("a", "2026-01-01", 50, "nmol/L", 75),
    vitaminD("c", "2026-12-31", 30, "ng/mL"),
  ];
  const h = history(docs, "vitaminD");
  expect(h.points.map((p) => [p.day, Math.round(p.value), p.flag])).toEqual([
    ["2026-01-01", 20, "low"],
    ["2026-07-01", 40, undefined],
    ["2026-12-31", 30, undefined],
  ]);
  expect(h.points.map((p) => p.x)).toEqual([0, 181 / 364, 1]);
  expect(h.points[1]!.y).toBeCloseTo(1);
  expect(history(docs, "ferritin").points).toEqual([]);
});

test("dueBloodCheck flags when the latest test's nextCheck has arrived until a newer test is logged", () => {
  const first: Doc<Data> = {
    id: "blood:1",
    updatedAt: 1,
    data: {
      kind: "blood",
      day: "2026-09-01",
      advice: "Recheck ferritin in 3 months",
      nextCheck: "2026-12-01",
      results: [],
    },
  };
  expect(dueBloodCheck([], "2026-12-07")).toBeUndefined();
  expect(dueBloodCheck([first], "2026-11-30")).toBeUndefined();
  expect(dueBloodCheck([first], "2026-12-01")?.id).toBe("blood:1");
  expect(dueBloodCheck([first], "2026-12-07")?.id).toBe("blood:1");

  const recheck: Doc<Data> = {
    id: "blood:2",
    updatedAt: 2,
    data: { kind: "blood", day: "2026-12-05", nextCheck: "2027-03-05", results: [] },
  };
  expect(dueBloodCheck([first, recheck], "2026-12-07")).toBeUndefined();
  expect(dueBloodCheck([first, recheck], "2027-03-05")?.id).toBe("blood:2");
  expect(dueBloodCheck([first, recheck], "2026-12-03")?.id).toBe("blood:1");
});
