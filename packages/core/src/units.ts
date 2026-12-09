import type { Language } from "./i18n.ts";

const factors = {
  g: [1, 0],
  oz: [28.349523125, 1],
  l: [1000, 2],
  "fl oz": [29.5735295625, 1],
  kcal: [1, 0],
  kJ: [1 / 4.184, 0],
  cm: [1, 0],
  in: [2.54, 1],
  kg: [1, 1],
  lb: [0.45359237, 1],
  "°C": [1, 1],
  "°F": [5 / 9, 1],
} as const;

const offsets: { [U in keyof typeof factors]?: number } = { "°F": 32 };

export const dimensions = ["mass", "volume", "energy", "height", "weight", "temperature"] as const;
export type Dimension = (typeof dimensions)[number];

export const unitChoices = {
  mass: ["g", "oz"],
  volume: ["l", "fl oz"],
  energy: ["kcal", "kJ"],
  height: ["cm", "in"],
  weight: ["kg", "lb"],
  temperature: ["°C", "°F"],
} as const satisfies Record<Dimension, readonly (keyof typeof factors)[]>;

export type Units = { [D in Dimension]: (typeof unitChoices)[D][number] };

export const metric: Units = {
  mass: "g",
  volume: "l",
  energy: "kcal",
  height: "cm",
  weight: "kg",
  temperature: "°C",
};
export const imperial: Units = {
  mass: "oz",
  volume: "fl oz",
  energy: "kcal",
  height: "in",
  weight: "lb",
  temperature: "°F",
};

export const systemOf = (units: Units) =>
  [metric, imperial].find((system) => dimensions.every((d) => system[d] === units[d]));

export const inUnit = (units: Units, d: Dimension, base: number) =>
  base / factors[units[d]][0] + (offsets[units[d]] ?? 0);

export const fromUnit = (units: Units, d: Dimension, value: number) =>
  (value - (offsets[units[d]] ?? 0)) * factors[units[d]][0];

export const unitNumber = (
  language: Language,
  units: Units,
  d: Dimension,
  base: number,
  options: Intl.NumberFormatOptions = {},
) =>
  inUnit(units, d, base)
    .toLocaleString(language, { maximumFractionDigits: factors[units[d]][1], ...options })
    .replace("-", "−");

export const unitText = (language: Language, units: Units, d: Dimension, base: number) =>
  `${unitNumber(language, units, d, base)} ${units[d]}`;

export const unitInput = (units: Units, d: Dimension, base: number) =>
  String(Number(inUnit(units, d, base).toFixed(2)));
