import type { Food } from "./diary.ts";
import type { Language } from "./i18n.ts";
import { all, main, nutrients, type Nutrient, type Nutrients } from "./nutrients.ts";

export type BlsRow = [string, string, string, ...(number | null)[]];

const bls = all.filter((n) => "bls" in nutrients[n]);

const isRow = (row: (string | number | null)[]): row is BlsRow =>
  row.length === 3 + bls.length &&
  row.every((value, i) =>
    i < 3 ? typeof value === "string" : value === null || typeof value === "number",
  );

const per100g = (value: (n: Nutrient) => number | undefined) => {
  const out: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const n of all) {
    const v = value(n);
    if (v !== undefined && Number.isFinite(v)) out[n] = Number(v.toPrecision(3));
  }
  return out;
};

export const loadBls = async () => (await import("./bls.json")).default.filter(isRow);

const umlauts: Record<string, string> = { ä: "a", ö: "o", ü: "u", ß: "ss" };
const fold = (text: string) => text.toLowerCase().replace(/[äöüß]/g, (c) => umlauts[c] ?? c);

const drink = /^(N|P|[FG]...6|F...7|M1[1356A])/;

export const searchBls = (rows: BlsRow[], query: string, language: Language, limit = 30) => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const [first] = words;
  if (!first) return [];
  const column = language === "de" ? 1 : 2;
  return rows
    .flatMap((row) => {
      const ranks = [row[column], row[column === 1 ? 2 : 1]].flatMap((name) => {
        const text = fold(name);
        if (!words.every((word) => text.includes(word))) return [];
        const start = !text.startsWith(first)
          ? 2000
          : /[\p{L}-]/u.test(text.charAt(first.length))
            ? 1000
            : 0;
        return [start + text.length];
      });
      return ranks.length ? [{ row, rank: Math.min(...ranks) }] : [];
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ row }) => {
      const food: Food = {
        name: row[column],
        per100g: per100g((n) => {
          const value = row[3 + bls.indexOf(n)];
          return typeof value === "number" ? value : undefined;
        }),
        source: `bls:${row[0]}`,
      };
      if (drink.test(row[0]) && !/pulver/i.test(row[1])) food.liquid = true;
      return food;
    });
};

export type OffHit = { name: string; source: string };

export const foodKey = (food: Food | OffHit) => food.source ?? food.name.toLowerCase();

export const uniqueFoods = <T extends Food | OffHit>(foods: T[]) => {
  const seen = new Set<string>();
  return foods.filter((food) => !seen.has(foodKey(food)) && seen.add(foodKey(food)));
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const record = (value: unknown) => (isRecord(value) ? value : {});

const branded = (name: string, brand: string) =>
  brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name}, ${brand}` : name;

export const barcodeOf = (query: string) =>
  /^\d{8,14}$/.test(query.trim()) ? query.trim() : undefined;

export const parseOffHits = (body: unknown) => {
  const hits = record(body).hits;
  return (Array.isArray(hits) ? hits : []).flatMap((item: unknown): OffHit[] => {
    const hit = record(item);
    const name = typeof hit.product_name === "string" ? hit.product_name.trim() : "";
    if (!name || typeof hit.code !== "string") return [];
    const brands = Array.isArray(hit.brands) ? hit.brands : [];
    const brand = typeof brands[0] === "string" ? brands[0].replace(/^\w\w:/, "") : "";
    return [{ name: branded(name, brand), source: `off:${hit.code}` }];
  });
};

const fromGrams = { kcal: 1, g: 1, mg: 1e3, µg: 1e6 };

export const parseOffFood = ({ name, source }: OffHit, body: unknown): Food | undefined => {
  const n = record(record(record(body).product).nutriments);
  const kcal = Number(n["energy-kcal_100g"] ?? Number(n["energy-kj_100g"]) / 4.184);
  const value = (nutrient: Nutrient) => {
    const info = nutrients[nutrient];
    const raw = "off" in info ? n[`${info.off}_100g`] : undefined;
    if (nutrient === "kcal") return kcal;
    return typeof raw === "number" || (typeof raw === "string" && raw)
      ? Number(raw) * fromGrams[nutrients[nutrient].unit]
      : undefined;
  };
  const product = record(record(body).product);
  const serving = Number(product.serving_quantity);
  const liquid = [product.serving_quantity_unit, product.product_quantity_unit].includes("ml");
  const tags = Array.isArray(product.ingredients_analysis_tags)
    ? product.ingredients_analysis_tags.filter((x): x is string => typeof x === "string")
    : [];
  const diet: Food["diet"] = tags.includes("en:non-vegetarian")
    ? "omnivore"
    : tags.includes("en:non-vegan")
      ? "vegetarian"
      : tags.includes("en:vegan")
        ? "vegan"
        : undefined;
  return Number.isFinite(kcal)
    ? {
        name,
        per100g: per100g(value),
        source,
        ...(serving > 0 && { serving: Number(serving.toPrecision(3)) }),
        ...(liquid && { liquid: true as const }),
        ...(diet && { diet }),
      }
    : undefined;
};

export const amountDimension = (food: Food) => (food.liquid ? "volume" : "mass");

export const per100 = (food: Food) => (food.liquid ? "100 ml" : "100 g");

export const quickAmounts = (food: Food) => [
  ...new Set([
    ...(food.serving ? [food.serving] : []),
    ...(food.liquid ? [250, 330, 500] : [50, 100, 150, 200]),
  ]),
];

export const parseOffProduct = (code: string, body: unknown) => {
  const product = record(record(body).product);
  const name = typeof product.product_name === "string" ? product.product_name.trim() : "";
  const brand = typeof product.brands === "string" ? product.brands.replace(/,.*/, "").trim() : "";
  return name
    ? parseOffFood({ name: branded(name, brand), source: `off:${code}` }, body)
    : undefined;
};

type Request = (url: string, init: RequestInit) => Promise<Response>;

const get = async (url: string, request: Request): Promise<unknown> => {
  const response = await request(url, {
    headers: { "User-Agent": "Trackio/1 (https://github.com/davidflasch2009/trackio)" },
  });
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`open food facts answered ${response.status}`);
  return response.json();
};

export const offMinLength = 3;

const foodFields =
  "nutriments,serving_quantity,serving_quantity_unit,product_quantity_unit,ingredients_analysis_tags";

const plantBased =
  /\b(vegan\w*|pflanzlich\w*|plant[- ]based|hafermilch|oat milk|sojamilch|soy milk|mandelmilch|almond milk|kokosmilch|coconut milk|reismilch|rice milk|tofu|seitan|tempeh|eifrei|egg[- ]free|milchfrei|dairy[- ]free)\b/i;
const meatOrFish =
  /(chicken|beef|pork|turkey|duck|lamb|veal|bacon|ham|sausage|salami|steak|salmon|tuna|trout|shrimp|prawn|herring|mackerel|sardine|huhn|hähnchen|hühnchen|hühner|rindfleisch|schweinefleisch|puten|speck|schinken|wurst|fleisch|fisch|lachs|thunfisch|forelle|hering|makrele|garnele)|\b(meat|fish|cod|rind|schwein|pute|ente|lamm|kalb)\b/i;
const dairyOrEgg =
  /(cheese|butter|yogurt|yoghurt|quark|whey|mozzarella|parmesan|cheddar|gouda|feta|ricotta|mascarpone|kefir|buttermilk|milch|käse|sahne|rahm|joghurt|topfen|molke|hühnerei|honig|schmand|emmentaler)|\b(milk|cream|egg|eggs|curd|honey|ei|eier)\b/i;

const foodDietOf = (food: Food): Food["diet"] => {
  if (food.diet) return food.diet;
  if (food.source?.startsWith("bls:")) {
    const code = food.source.slice(4);
    if (/^[TUVW]/.test(code)) return "omnivore";
    if (/^(M|E1)/.test(code)) return "vegetarian";
  }
  if (plantBased.test(food.name)) return "vegan";
  if (meatOrFish.test(food.name)) return "omnivore";
  if (dairyOrEgg.test(food.name)) return "vegetarian";
  return undefined;
};

export const dietWarning = (
  food: Food,
  diet: "omnivore" | "vegetarian" | "vegan" | undefined,
): "nonVegan" | "nonVegetarian" | undefined => {
  if (!diet || diet === "omnivore") return undefined;
  const kind = foodDietOf(food);
  if (!kind || kind === "vegan") return undefined;
  if (diet === "vegan") return "nonVegan";
  return kind === "omnivore" ? "nonVegetarian" : undefined;
};

const productUrl = (code: string, fields: string) =>
  `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}?fields=${fields}`;

export const searchOff = async (
  query: string,
  language: Language,
  request: Request = fetch,
): Promise<(Food | OffHit)[]> => {
  const code = barcodeOf(query);
  if (code) {
    const food = parseOffProduct(
      code,
      await get(productUrl(code, `product_name,brands,${foodFields}`), request),
    );
    return food ? [food] : [];
  }
  const params = new URLSearchParams({
    q: query,
    langs: language,
    page_size: "20",
    fields: "code,product_name,brands",
  });
  return parseOffHits(await get(`https://search.openfoodfacts.org/search?${params}`, request));
};

const parseShared = (body: unknown) =>
  (Array.isArray(body) ? body : []).flatMap((item: unknown): Food[] => {
    const { name, per100g: values, source } = record(item);
    const n = record(values);
    return typeof name === "string" &&
      typeof source === "string" &&
      source.startsWith("trackio:") &&
      main.every((m) => typeof n[m] === "number")
      ? [{ name, per100g: per100g((k) => (typeof n[k] === "number" ? n[k] : undefined)), source }]
      : [];
  });

export const searchOnline = async (
  query: string,
  language: Language,
  server: string | undefined,
  request: Request = fetch,
): Promise<(Food | OffHit)[]> => {
  const shared =
    server && !barcodeOf(query)
      ? get(`${server}/api/products?${new URLSearchParams({ q: query })}`, request)
          .then(parseShared)
          .catch(() => [])
      : [];
  const off = await searchOff(query, language, request);
  return [...(await shared), ...off];
};

export const offFood = async (hit: OffHit, request: Request = fetch) =>
  parseOffFood(hit, await get(productUrl(hit.source.slice(4), foodFields), request));

export const offProductParams = (code: string, food: Food): Record<string, string> => {
  const params: Record<string, string> = {
    code,
    product_name: food.name.trim(),
    nutrition_data_per: "100g",
  };
  for (const n of all) {
    const info = nutrients[n];
    const value = food.per100g[n];
    if ("off" in info && value !== undefined && Number.isFinite(value)) {
      params[`nutriment_${info.off}`] = String(value);
      params[`nutriment_${info.off}_unit`] = info.unit;
    }
  }
  return params;
};
