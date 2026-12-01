import { expect, test } from "vite-plus/test";
import { parseOff, searchBls, searchOff, uniqueFoods, type BlsRow } from "./food.ts";

const rows: BlsRow[] = [
  ["A1", "Apfelsaft", "Apple juice", 46, 0.1, 10.6, 0.1],
  ["A2", "Apfel roh", "Apple raw", 54, 0.3, 12.4, 0.2],
  ["B1", "Bratapfel", "Baked apple", 80, 0.4, 18, 0.2],
  ["K1", "Käse Gouda", "Cheese gouda", 356, 25, 0, 28],
];

test("searchBls matches every word, umlaut-insensitive, prefix matches and short names first", () => {
  expect(searchBls(rows, "apfel", "de").map((food) => food.name)).toEqual([
    "Apfelsaft",
    "Apfel roh",
    "Bratapfel",
  ]);
  expect(searchBls(rows, "kase GOU", "de")).toEqual([
    {
      name: "Käse Gouda",
      per100g: { kcal: 356, protein: 25, carbs: 0, fat: 28 },
      source: "bls:K1",
    },
  ]);
  expect(searchBls(rows, "apple raw", "en").map((food) => food.name)).toEqual(["Apple raw"]);
  expect(searchBls(rows, "  ", "de")).toEqual([]);
  expect(searchBls(rows, "apfel", "de", 1)).toHaveLength(1);
});

test("uniqueFoods keeps the first food per source, else per name", () => {
  const a = { name: "Tea", per100g: { kcal: 1, protein: 0, carbs: 0, fat: 0 } };
  const b = { ...a, name: "tea", per100g: { ...a.per100g, kcal: 2 } };
  const c = { ...a, source: "off:1" };
  expect(uniqueFoods([a, c, b, { ...c, name: "Other" }])).toEqual([a, c]);
});

test("parseOff reads kcal or kJ, adds the brand once and skips products without name or energy", () => {
  expect(
    parseOff({
      products: [
        {
          code: "1",
          product_name: " Nutella ",
          brands: "Ferrero, Nutella",
          nutriments: {
            "energy-kcal_100g": 539,
            proteins_100g: 6.3,
            carbohydrates_100g: "57.5",
            fat_100g: 30.9,
          },
        },
        {
          code: "2",
          product_name: "Nutella Biscuits",
          brands: "Nutella",
          nutriments: { "energy-kj_100g": 2092 },
        },
        { code: "3", product_name: "", nutriments: { "energy-kcal_100g": 1 } },
        { code: "4", product_name: "No energy", nutriments: {} },
        "junk",
      ],
    }),
  ).toEqual([
    {
      name: "Nutella, Ferrero",
      per100g: { kcal: 539, protein: 6.3, carbs: 57.5, fat: 30.9 },
      source: "off:1",
    },
    {
      name: "Nutella Biscuits",
      per100g: { kcal: 500, protein: 0, carbs: 0, fat: 0 },
      source: "off:2",
    },
  ]);
  expect(parseOff(null)).toEqual([]);
});

test("searchOff asks the search API once and fails on an error status", async () => {
  const urls: string[] = [];
  const request = async (url: string) => {
    urls.push(url);
    return Response.json({ products: [] }, { status: urls.length === 1 ? 200 : 429 });
  };
  expect(await searchOff("hafer milch", request)).toEqual([]);
  expect(new URL(urls[0] ?? "").searchParams.get("search_terms")).toBe("hafer milch");
  await expect(searchOff("x", request)).rejects.toThrow("429");
});
