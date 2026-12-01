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

export type OffHit = { name: string; source: string };

const key = (food: Food | OffHit) => food.source ?? food.name.toLowerCase();

export const uniqueFoods = <T extends Food | OffHit>(foods: T[]) => {
  const seen = new Set<string>();
  return foods.filter((food) => !seen.has(key(food)) && seen.add(key(food)));
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const record = (value: unknown) => (isRecord(value) ? value : {});

export const parseOffHits = (body: unknown) => {
  const hits = record(body).hits;
  return (Array.isArray(hits) ? hits : []).flatMap((item: unknown): OffHit[] => {
    const hit = record(item);
    const name = typeof hit.product_name === "string" ? hit.product_name.trim() : "";
    if (!name || typeof hit.code !== "string") return [];
    const brands = Array.isArray(hit.brands) ? hit.brands : [];
    const brand = typeof brands[0] === "string" ? brands[0].replace(/^\w\w:/, "") : "";
    const branded = brand && !name.toLowerCase().includes(brand.toLowerCase());
    return [{ name: branded ? `${name}, ${brand}` : name, source: `off:${hit.code}` }];
  });
};

export const parseOffFood = ({ name, source }: OffHit, body: unknown): Food | undefined => {
  const n = record(record(record(body).product).nutriments);
  const kcal = Number(n["energy-kcal_100g"] ?? Number(n["energy-kj_100g"]) / 4.184);
  const macro = (field: string) => Math.round(Number(n[`${field}_100g`] ?? 0) * 10) / 10 || 0;
  return Number.isFinite(kcal)
    ? {
        name,
        per100g: {
          kcal: Math.round(kcal),
          protein: macro("proteins"),
          carbs: macro("carbohydrates"),
          fat: macro("fat"),
        },
        source,
      }
    : undefined;
};

type Request = (url: string, init: RequestInit) => Promise<Response>;

const get = async (url: string, request: Request): Promise<unknown> => {
  const response = await request(url, {
    headers: { "User-Agent": "Trackio/1 (https://github.com/davidflasch2009/trackio)" },
  });
  if (!response.ok) throw new Error(`open food facts answered ${response.status}`);
  return response.json();
};

export const offMinLength = 3;

export const searchOff = async (query: string, language: Language, request: Request = fetch) => {
  const params = new URLSearchParams({
    q: query,
    langs: language,
    page_size: "20",
    fields: "code,product_name,brands",
  });
  return parseOffHits(await get(`https://search.openfoodfacts.org/search?${params}`, request));
};

export const offFood = async (hit: OffHit, request: Request = fetch) =>
  parseOffFood(
    hit,
    await get(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(hit.source.slice(4))}?fields=nutriments`,
      request,
    ),
  );
