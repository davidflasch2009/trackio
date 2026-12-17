import { expect, test } from "vite-plus/test";
import {
  dietWarning,
  offFood,
  offProductParams,
  quickAmounts,
  parseOffFood,
  parseOffHits,
  searchBls,
  searchOff,
  searchOnline,
  uniqueFoods,
  type BlsRow,
} from "./food.ts";
import { all } from "./nutrients.ts";

const row = (code: string, de: string, en: string, ...values: (number | null)[]): BlsRow => [
  code,
  de,
  en,
  ...all.map((_, i) => values[i] ?? null),
];
const rows = [
  row("F110600", "Apfelsaft", "Apple juice", 46, 0.1, 10.6, 0.1),
  row("A2", "Apfel roh", "Apple raw", 54, 0.3, 12.4, 0.2),
  row("Y843143", "Apfelmus", "Apple sauce", 75, 0.3, 17, 0.2),
  row("D288300", "Apfel-Mohntorte", "Poppy seed apple torte", 266, 4, 35, 12),
  row("N420900", "Instantkaffeepulver", "Instant coffee powder", 350, 14, 65, 0.5),
  row("B1", "Bratapfel", "Baked apple", 80, 0.4, 18, 0.2),
  row("K1", "Käse Gouda", "Cheese gouda", 356, 25, null, 28, 0, null, 18.7),
];

test("searchBls matches every word in either language, umlaut-insensitive, whole words, then prefixes, then short names first; a missing main value is 0, a missing extra is left out", () => {
  expect(searchBls(rows, "apfel", "de").map((food) => food.name)).toEqual([
    "Apfel roh",
    "Apfelmus",
    "Apfelsaft",
    "Apfel-Mohntorte",
    "Bratapfel",
  ]);
  expect(searchBls(rows, "kase GOU", "de")).toEqual([
    {
      name: "Käse Gouda",
      per100g: { kcal: 356, protein: 25, carbs: 0, fat: 28, sugar: 0, saturatedFat: 18.7 },
      source: "bls:K1",
    },
  ]);
  expect(searchBls(rows, "apple raw", "en").map((food) => food.name)).toEqual(["Apple raw"]);
  expect(searchBls(rows, "apfel roh", "en").map((food) => food.name)).toEqual(["Apple raw"]);
  expect(searchBls(rows, "cheese", "de").map((food) => food.name)).toEqual(["Käse Gouda"]);
  expect(searchBls(rows, "  ", "de")).toEqual([]);
  expect(searchBls(rows, "apfel", "de", 1)).toHaveLength(1);
});

const liquid = (query: string) => searchBls(rows, query, "de").map((food) => food.liquid);

test("searchBls marks drinks as liquid, but not powders", () => {
  expect(liquid("apfelsaft")).toEqual([true]);
  expect(liquid("apfel roh")).toEqual([undefined]);
  expect(liquid("kaffee")).toEqual([undefined]);
});

test("dietWarning warns vegans and vegetarians from OFF tags, BLS groups and food names", () => {
  const base = { kcal: 100, protein: 5, carbs: 10, fat: 4 };
  const milk = parseOffFood(
    { name: "Whole milk", source: "off:1" },
    {
      product: {
        nutriments: { "energy-kcal_100g": 64 },
        ingredients_analysis_tags: ["en:non-vegan"],
      },
    },
  )!;
  const beef = parseOffFood(
    { name: "Beef", source: "off:2" },
    {
      product: {
        nutriments: { "energy-kcal_100g": 200 },
        ingredients_analysis_tags: ["en:non-vegetarian", "en:non-vegan"],
      },
    },
  )!;
  expect(dietWarning(milk, "vegan")).toBe("nonVegan");
  expect(dietWarning(milk, "vegetarian")).toBeUndefined();
  expect(dietWarning(milk, "omnivore")).toBeUndefined();
  expect(dietWarning(beef, "vegan")).toBe("nonVegan");
  expect(dietWarning(beef, "vegetarian")).toBe("nonVegetarian");
  expect(dietWarning({ name: "Gouda", per100g: base, source: "bls:M012100" }, "vegan")).toBe(
    "nonVegan",
  );
  expect(dietWarning({ name: "Hering", per100g: base, source: "bls:T102100" }, "vegetarian")).toBe(
    "nonVegetarian",
  );
  expect(dietWarning({ name: "Hafermilch", per100g: base }, "vegan")).toBeUndefined();
  expect(dietWarning({ name: "Veganer Käse", per100g: base }, "vegan")).toBeUndefined();
  expect(dietWarning({ name: "Gouda Käse", per100g: base }, "vegan")).toBe("nonVegan");
  expect(dietWarning({ name: "Vollmilch", per100g: base }, "vegan")).toBe("nonVegan");
  expect(dietWarning({ name: "Hähnchenbrust", per100g: base }, "vegetarian")).toBe("nonVegetarian");
  expect(dietWarning({ name: "Lachs", per100g: base }, "vegetarian")).toBe("nonVegetarian");
});

test("uniqueFoods keeps the first food per source, else per name", () => {
  const a = { name: "Tea", per100g: { kcal: 1, protein: 0, carbs: 0, fat: 0 } };
  const b = { ...a, name: "tea", per100g: { ...a.per100g, kcal: 2 } };
  const c = { ...a, source: "off:1" };
  expect(uniqueFoods([a, c, b, { ...c, name: "Other" }])).toEqual([a, c]);
});

test("parseOffHits adds the first brand once and skips hits without name or code", () => {
  expect(
    parseOffHits({
      hits: [
        { code: "1", product_name: " Nutella ", brands: ["xx:Ferrero", "Nutella"] },
        { code: "2", product_name: "Nutella Biscuits", brands: ["nutella"] },
        { code: "3", product_name: "" },
        { product_name: "No code" },
        "junk",
      ],
    }),
  ).toEqual([
    { name: "Nutella, Ferrero", source: "off:1" },
    { name: "Nutella Biscuits", source: "off:2" },
  ]);
  expect(parseOffHits(null)).toEqual([]);
});

const product = (nutriments: object) => ({ product: { nutriments } });

test("parseOffFood reads kcal or kJ, converts grams to each nutrient's unit, rounds to 3 digits and rejects a product without energy", () => {
  const hit = { name: "Nutella", source: "off:1" };
  expect(
    parseOffFood(
      hit,
      product({
        "energy-kcal_100g": 539,
        proteins_100g: 6.300000190734863,
        carbohydrates_100g: "57.5",
        fat_100g: 30.9,
        salt_100g: "0.107",
        sodium_100g: 0.0428,
        "vitamin-b12_100g": 4.444e-7,
        "vitamin-c_100g": "",
        fiber_100g: null,
      }),
    ),
  ).toEqual({
    ...hit,
    per100g: {
      kcal: 539,
      protein: 6.3,
      carbs: 57.5,
      fat: 30.9,
      salt: 0.107,
      sodium: 42.8,
      vitaminB12: 0.444,
    },
  });
  expect(parseOffFood(hit, product({ "energy-kj_100g": 2092 }))?.per100g).toEqual({
    kcal: 500,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  expect(
    parseOffFood(hit, {
      product: {
        nutriments: { "energy-kcal_100g": 42 },
        serving_quantity: "330",
        product_quantity_unit: "ml",
      },
    }),
  ).toMatchObject({ serving: 330, liquid: true });
  expect(parseOffFood(hit, product({}))).toBeUndefined();
  expect(parseOffFood(hit, { status: 0 })).toBeUndefined();
});

test("searchOff and offFood ask Open Food Facts and fail on an error status", async () => {
  const urls: string[] = [];
  const request = async (url: string) => {
    urls.push(url);
    return Response.json({ hits: [] }, { status: urls.length < 3 ? 200 : 429 });
  };
  expect(await searchOff("hafer milch", "de", request)).toEqual([]);
  const params = new URL(urls[0] ?? "").searchParams;
  expect([params.get("q"), params.get("langs")]).toEqual(["hafer milch", "de"]);
  expect(await offFood({ name: "x", source: "off:0042" }, request)).toBeUndefined();
  expect(new URL(urls[1] ?? "").pathname).toBe("/api/v2/product/0042");
  await expect(searchOff("x", "de", request)).rejects.toThrow("429");
});

test("searchOff looks a barcode up as a product and finds nothing for an unknown one", async () => {
  const urls: string[] = [];
  const request = async (url: string) => {
    urls.push(url);
    return urls.length === 1
      ? Response.json({
          product: {
            product_name: "Nutella",
            brands: "Ferrero, Nutella",
            nutriments: { "energy-kcal_100g": 539, fat_100g: 30.9 },
          },
        })
      : Response.json({ status: 0 }, { status: 404 });
  };
  expect(await searchOff(" 3017620422003 ", "de", request)).toEqual([
    {
      name: "Nutella, Ferrero",
      per100g: { kcal: 539, protein: 0, carbs: 0, fat: 30.9 },
      source: "off:3017620422003",
    },
  ]);
  expect(new URL(urls[0] ?? "").pathname).toBe("/api/v2/product/3017620422003");
  expect(await searchOff("40084107", "de", request)).toEqual([]);
});

test("searchOnline puts valid products from our server before Open Food Facts and skips the server for barcodes or when it fails", async () => {
  const urls: string[] = [];
  let shared: unknown = [
    {
      name: "Haferdrink",
      per100g: { kcal: 46, protein: 1, carbs: 7, fat: 1.5, x: 1 },
      source: "trackio:a",
    },
    { name: "Broken", per100g: { kcal: "lots" }, source: "trackio:b" },
    { name: "Foreign", per100g: { kcal: 1, protein: 0, carbs: 0, fat: 0 }, source: "bls:A1" },
  ];
  const request = async (url: string) => {
    urls.push(url);
    if (!url.startsWith("https://srv"))
      return Response.json({ hits: [{ code: "1", product_name: "Oat" }] });
    return shared ? Response.json(shared) : new Response(null, { status: 500 });
  };
  expect(await searchOnline("hafer", "de", "https://srv", request)).toEqual([
    {
      name: "Haferdrink",
      per100g: { kcal: 46, protein: 1, carbs: 7, fat: 1.5 },
      source: "trackio:a",
    },
    { name: "Oat", source: "off:1" },
  ]);
  expect(urls[0]).toBe("https://srv/api/products?q=hafer");
  shared = undefined;
  expect(await searchOnline("hafer", "de", "https://srv", request)).toEqual([
    { name: "Oat", source: "off:1" },
  ]);
  urls.length = 0;
  await searchOnline("40084107", "de", "https://srv", request);
  await searchOnline("hafer", "de", undefined, request);
  expect(urls.some((url) => url.startsWith("https://srv"))).toBe(false);
});

test("quickAmounts offer a known serving first, millilitres for drinks", () => {
  const food = { name: "Cola", per100g: { kcal: 42, protein: 0, carbs: 10.6, fat: 0 } };
  expect(quickAmounts(food)).toEqual([50, 100, 150, 200]);
  expect(quickAmounts({ ...food, serving: 330, liquid: true })).toEqual([330, 250, 500]);
  expect(quickAmounts({ ...food, serving: 100 })).toEqual([100, 50, 150, 200]);
});

test("offProductParams maps nutrients with OFF keys and units and skips OFF-less ones", () => {
  expect(
    offProductParams("40084107", {
      name: " Haferdrink ",
      per100g: {
        kcal: 46,
        protein: 1,
        carbs: 7,
        fat: 1.5,
        calcium: 120,
        vitaminD: 0.75,
        water: 89,
      },
      source: "barcode:40084107",
    }),
  ).toEqual({
    code: "40084107",
    product_name: "Haferdrink",
    nutrition_data_per: "100g",
    "nutriment_energy-kcal": "46",
    "nutriment_energy-kcal_unit": "kcal",
    nutriment_proteins: "1",
    nutriment_proteins_unit: "g",
    nutriment_carbohydrates: "7",
    nutriment_carbohydrates_unit: "g",
    nutriment_fat: "1.5",
    nutriment_fat_unit: "g",
    nutriment_calcium: "120",
    nutriment_calcium_unit: "mg",
    "nutriment_vitamin-d": "0.75",
    "nutriment_vitamin-d_unit": "µg",
  });
});
