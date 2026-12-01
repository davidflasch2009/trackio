import type { Food } from "./diary.ts";
import type { Language } from "./i18n.ts";

export type BlsRow = [string, string, string, number, number, number, number];

const isRow = (row: (string | number)[]): row is BlsRow =>
  row.length === 7 && row.every((value, i) => typeof value === (i < 3 ? "string" : "number"));

export const loadBls = async () => (await import("./bls.json")).default.filter(isRow);

const umlauts: Record<string, string> = { ä: "a", ö: "o", ü: "u", ß: "ss" };
const fold = (text: string) => text.toLowerCase().replace(/[äöüß]/g, (c) => umlauts[c] ?? c);

export const searchBls = (rows: BlsRow[], query: string, language: Language, limit = 30) => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const [first] = words;
  if (!first) return [];
  const column = language === "de" ? 1 : 2;
  return rows
    .flatMap((row) => {
      const text = fold(row[column]);
      return words.every((word) => text.includes(word))
        ? [{ row, rank: (text.startsWith(first) ? 0 : 1000) + text.length }]
        : [];
    })
    .toSorted((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ row: [code, , , kcal, protein, carbs, fat], row }): Food => ({
      name: row[column],
      per100g: { kcal, protein, carbs, fat },
      source: `bls:${code}`,
    }));
};

export const foodKey = (food: Food) => food.source ?? food.name.toLowerCase();

export const uniqueFoods = (foods: Food[]) => {
  const seen = new Set<string>();
  return foods.filter((food) => !seen.has(foodKey(food)) && seen.add(foodKey(food)));
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const record = (value: unknown) => (isRecord(value) ? value : {});

export const parseOff = (body: unknown) => {
  const products = record(body).products;
  return (Array.isArray(products) ? products : []).flatMap((item: unknown): Food[] => {
    const product = record(item);
    const n = record(product.nutriments);
    const kcal = Number(n["energy-kcal_100g"] ?? Number(n["energy-kj_100g"]) / 4.184);
    const name = typeof product.product_name === "string" ? product.product_name.trim() : "";
    if (!name || !Number.isFinite(kcal) || typeof product.code !== "string") return [];
    const brand = typeof product.brands === "string" ? product.brands.split(",")[0]?.trim() : "";
    const macro = (key: string) => Number(n[`${key}_100g`] ?? 0) || 0;
    return [
      {
        name:
          brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name}, ${brand}` : name,
        per100g: {
          kcal: Math.round(kcal),
          protein: macro("proteins"),
          carbs: macro("carbohydrates"),
          fat: macro("fat"),
        },
        source: `off:${product.code}`,
      },
    ];
  });
};

export const offMinLength = 3;

export const searchOff = async (
  query: string,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
) => {
  const params = new URLSearchParams({
    search_terms: query,
    json: "1",
    page_size: "20",
    fields: "code,product_name,brands,nutriments",
  });
  const response = await request(`https://world.openfoodfacts.org/cgi/search.pl?${params}`, {
    headers: { "User-Agent": "Trackio/1 (https://github.com/davidflasch2009/trackio)" },
  });
  if (!response.ok) throw new Error(`open food facts answered ${response.status}`);
  return parseOff(await response.json());
};
