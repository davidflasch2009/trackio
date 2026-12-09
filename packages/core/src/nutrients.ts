import type { Language } from "./i18n.ts";

export const nutrients = {
  kcal: { unit: "kcal", bls: "ENERCC", off: "energy-kcal" },
  protein: { unit: "g", bls: "PROT625", off: "proteins" },
  carbs: { unit: "g", bls: "CHO", off: "carbohydrates" },
  fat: { unit: "g", bls: "FAT", off: "fat" },
  sugar: { unit: "g", bls: "SUGAR", off: "sugars" },
  addedSugar: { unit: "g", off: "added-sugars" },
  fiber: { unit: "g", bls: "FIBT", off: "fiber" },
  saturatedFat: { unit: "g", bls: "FASAT", off: "saturated-fat" },
  monounsaturatedFat: { unit: "g", bls: "FAMS", off: "monounsaturated-fat" },
  polyunsaturatedFat: { unit: "g", bls: "FAPU", off: "polyunsaturated-fat" },
  transFat: { unit: "g", off: "trans-fat" },
  omega3: { unit: "g", bls: "FAPUN3", off: "omega-3-fat" },
  omega6: { unit: "g", bls: "FAPUN6", off: "omega-6-fat" },
  cholesterol: { unit: "mg", bls: "CHORL", off: "cholesterol" },
  salt: { unit: "g", bls: "NACL", off: "salt" },
  sodium: { unit: "mg", bls: "NA", off: "sodium" },
  water: { unit: "g", bls: "WATER" },
  alcohol: { unit: "g", bls: "ALC" },
  potassium: { unit: "mg", bls: "K", off: "potassium" },
  calcium: { unit: "mg", bls: "CA", off: "calcium" },
  magnesium: { unit: "mg", bls: "MG", off: "magnesium" },
  phosphorus: { unit: "mg", bls: "P", off: "phosphorus" },
  iron: { unit: "mg", bls: "FE", off: "iron" },
  zinc: { unit: "mg", bls: "ZN", off: "zinc" },
  copper: { unit: "mg", bls: "CU", off: "copper" },
  manganese: { unit: "mg", bls: "MN", off: "manganese" },
  iodine: { unit: "µg", bls: "ID", off: "iodine" },
  vitaminA: { unit: "µg", bls: "VITA", off: "vitamin-a" },
  vitaminB1: { unit: "mg", bls: "THIA", off: "vitamin-b1" },
  vitaminB2: { unit: "mg", bls: "RIBF", off: "vitamin-b2" },
  niacin: { unit: "mg", bls: "NIAEQ", off: "vitamin-pp" },
  pantothenicAcid: { unit: "mg", bls: "PANTAC", off: "pantothenic-acid" },
  vitaminB6: { unit: "mg", bls: "VITB6", off: "vitamin-b6" },
  biotin: { unit: "µg", bls: "BIOT", off: "biotin" },
  folate: { unit: "µg", bls: "FOL", off: "vitamin-b9" },
  vitaminB12: { unit: "µg", bls: "VITB12", off: "vitamin-b12" },
  vitaminC: { unit: "mg", bls: "VITC", off: "vitamin-c" },
  vitaminD: { unit: "µg", bls: "VITD", off: "vitamin-d" },
  vitaminE: { unit: "mg", bls: "VITE", off: "vitamin-e" },
  vitaminK: { unit: "µg", bls: "VITK", off: "vitamin-k" },
} as const;

export const main = ["kcal", "protein", "carbs", "fat"] as const;

export type Nutrient = keyof typeof nutrients;
export type Main = (typeof main)[number];
export type Extra = Exclude<Nutrient, Main>;
export type Nutrients = Record<Main, number> & { [N in Extra]?: number };

const isExtra = (n: string): n is Extra => n in nutrients && main.every((m) => m !== n);

export const extras = Object.keys(nutrients).filter(isExtra);
export const all = [...main, ...extras];

export const references: Record<Extra, number> = {
  sugar: 50,
  addedSugar: 50,
  fiber: 30,
  saturatedFat: 20,
  monounsaturatedFat: 25,
  polyunsaturatedFat: 17,
  transFat: 2,
  omega3: 1.6,
  omega6: 9,
  cholesterol: 300,
  salt: 6,
  sodium: 2400,
  water: 2000,
  alcohol: 12,
  potassium: 2000,
  calcium: 800,
  magnesium: 375,
  phosphorus: 700,
  iron: 14,
  zinc: 10,
  copper: 1,
  manganese: 2,
  iodine: 150,
  vitaminA: 800,
  vitaminB1: 1.1,
  vitaminB2: 1.4,
  niacin: 16,
  pantothenicAcid: 6,
  vitaminB6: 1.4,
  biotin: 50,
  folate: 200,
  vitaminB12: 2.5,
  vitaminC: 80,
  vitaminD: 5,
  vitaminE: 12,
  vitaminK: 75,
};

export const nutrientGroups = [
  ["carbs", ["fiber", "sugar", "addedSugar"]],
  [
    "fat",
    ["saturatedFat", "monounsaturatedFat", "polyunsaturatedFat", "transFat", "omega3", "omega6"],
  ],
  ["other", ["cholesterol", "sodium", "salt", "water", "alcohol"]],
  [
    "vitamins",
    [
      "vitaminA",
      "vitaminB1",
      "vitaminB2",
      "niacin",
      "pantothenicAcid",
      "vitaminB6",
      "biotin",
      "folate",
      "vitaminB12",
      "vitaminC",
      "vitaminD",
      "vitaminE",
      "vitaminK",
    ],
  ],
  [
    "minerals",
    [
      "potassium",
      "calcium",
      "magnesium",
      "phosphorus",
      "iron",
      "zinc",
      "copper",
      "manganese",
      "iodine",
    ],
  ],
] as const satisfies readonly (readonly [string, readonly Extra[]])[];

export const limits: Nutrient[] = [
  "sugar",
  "addedSugar",
  "saturatedFat",
  "transFat",
  "cholesterol",
  "salt",
  "sodium",
  "alcohol",
];

export const shareOf = (n: Nutrient, value: number | undefined, goals: Record<Main, number>) => {
  const target = isExtra(n) ? references[n] : goals[n];
  return (value ?? 0) / target;
};

export const macroSplit = ({ kcal, protein, carbs, fat }: Nutrients) => {
  const energy = Math.max(kcal, protein * 4 + carbs * 4 + fat * 9);
  return energy > 0
    ? { protein: (protein * 4) / energy, carbs: (carbs * 4) / energy, fat: (fat * 9) / energy }
    : undefined;
};

export const addUp = (items: [per100g: Nutrients, grams: number][]) => {
  const out: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const [per100g, grams] of items) {
    for (const n of all) {
      const value = per100g[n];
      if (value !== undefined) out[n] = (out[n] ?? 0) + (value * grams) / 100;
    }
  }
  return out;
};

export const nutrientText = (language: Language, n: Nutrient, value: number | undefined) =>
  value === undefined
    ? "–"
    : `${value.toLocaleString(language, { maximumFractionDigits: value < 1 ? 2 : value < 10 ? 1 : 0 })} ${nutrients[n].unit}`;
