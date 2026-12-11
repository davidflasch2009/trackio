import type { Data } from "./diary.ts";
import type { Language, translator } from "./i18n.ts";
import type { Doc } from "./store.ts";

type Translate = ReturnType<typeof translator>;

type Unit = readonly [name: string, factor: number, offset?: number];
type Marker = { en: string; de: string; units: readonly [Unit, ...Unit[]] };

const same = (unit: string): Marker["units"] => [[unit, 1]];

export const markers = {
  hemoglobin: {
    en: "Hemoglobin",
    de: "Hämoglobin",
    units: [
      ["g/dL", 1],
      ["g/L", 0.1],
      ["mmol/L", 1.611],
    ],
  },
  hematocrit: { en: "Hematocrit", de: "Hämatokrit", units: same("%") },
  erythrocytes: { en: "Red blood cells", de: "Erythrozyten", units: same("/pL") },
  leukocytes: { en: "White blood cells", de: "Leukozyten", units: same("/nL") },
  platelets: { en: "Platelets", de: "Thrombozyten", units: same("/nL") },
  mcv: { en: "MCV", de: "MCV", units: same("fL") },
  ferritin: {
    en: "Ferritin",
    de: "Ferritin",
    units: [
      ["ng/mL", 1],
      ["µg/L", 1],
    ],
  },
  iron: {
    en: "Iron",
    de: "Eisen",
    units: [
      ["µg/dL", 1],
      ["µmol/L", 5.585],
    ],
  },
  transferrinSaturation: {
    en: "Transferrin saturation",
    de: "Transferrinsättigung",
    units: same("%"),
  },
  vitaminD: {
    en: "Vitamin D (25-OH)",
    de: "Vitamin D (25-OH)",
    units: [
      ["ng/mL", 1],
      ["nmol/L", 0.4006],
    ],
  },
  vitaminB12: {
    en: "Vitamin B12",
    de: "Vitamin B12",
    units: [
      ["pg/mL", 1],
      ["pmol/L", 1.355],
    ],
  },
  folate: {
    en: "Folate",
    de: "Folsäure",
    units: [
      ["ng/mL", 1],
      ["nmol/L", 0.4413],
    ],
  },
  tsh: {
    en: "TSH",
    de: "TSH",
    units: [
      ["mU/L", 1],
      ["µU/mL", 1],
    ],
  },
  hba1c: {
    en: "HbA1c",
    de: "HbA1c",
    units: [
      ["%", 1],
      ["mmol/mol", 0.0915, 23.5],
    ],
  },
  glucose: {
    en: "Fasting glucose",
    de: "Nüchternglukose",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 18.016],
    ],
  },
  cholesterol: {
    en: "Total cholesterol",
    de: "Gesamtcholesterin",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 38.67],
    ],
  },
  ldl: {
    en: "LDL cholesterol",
    de: "LDL-Cholesterin",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 38.67],
    ],
  },
  hdl: {
    en: "HDL cholesterol",
    de: "HDL-Cholesterin",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 38.67],
    ],
  },
  triglycerides: {
    en: "Triglycerides",
    de: "Triglyzeride",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 88.57],
    ],
  },
  alt: { en: "ALT (GPT)", de: "GPT (ALT)", units: [["U/L", 1]] },
  ast: { en: "AST (GOT)", de: "GOT (AST)", units: [["U/L", 1]] },
  ggt: { en: "GGT", de: "Gamma-GT", units: [["U/L", 1]] },
  creatinine: {
    en: "Creatinine",
    de: "Kreatinin",
    units: [
      ["mg/dL", 1],
      ["µmol/L", 0.01131],
    ],
  },
  egfr: { en: "eGFR", de: "eGFR", units: same("mL/min/1.73m²") },
  urea: {
    en: "Urea",
    de: "Harnstoff",
    units: [
      ["mg/dL", 1],
      ["mmol/L", 6.006],
    ],
  },
  sodium: { en: "Sodium", de: "Natrium", units: same("mmol/L") },
  potassium: { en: "Potassium", de: "Kalium", units: same("mmol/L") },
  calcium: {
    en: "Calcium",
    de: "Kalzium",
    units: [
      ["mmol/L", 1],
      ["mg/dL", 0.2495],
    ],
  },
  magnesium: {
    en: "Magnesium",
    de: "Magnesium",
    units: [
      ["mmol/L", 1],
      ["mg/dL", 0.4114],
    ],
  },
  zinc: {
    en: "Zinc",
    de: "Zink",
    units: [
      ["µg/dL", 1],
      ["µmol/L", 6.538],
    ],
  },
  crp: {
    en: "CRP",
    de: "CRP",
    units: [
      ["mg/L", 1],
      ["mg/dL", 10],
    ],
  },
  uricAcid: {
    en: "Uric acid",
    de: "Harnsäure",
    units: [
      ["mg/dL", 1],
      ["µmol/L", 0.01681],
    ],
  },
  ck: { en: "CK", de: "CK", units: [["U/L", 1]] },
} as const satisfies Record<string, Marker>;

export type MarkerId = keyof typeof markers;
export type Result = {
  marker: MarkerId | (string & {});
  value?: number | undefined;
  unit: string;
  low?: number | undefined;
  high?: number | undefined;
};
export type BloodTest = {
  kind: "blood";
  day: string;
  lab?: string | undefined;
  advice?: string | undefined;
  nextCheck?: string | undefined;
  results: Result[];
};

export const markerIds = Object.keys(markers).filter((id): id is MarkerId => id in markers);

export const recommendedPanel = [
  {
    group: "bloodCount",
    markers: ["hemoglobin", "hematocrit", "erythrocytes", "leukocytes", "platelets", "mcv"],
  },
  { group: "vitamins", markers: ["ferritin", "vitaminD", "vitaminB12", "folate", "zinc"] },
  { group: "metabolism", markers: ["tsh", "hba1c", "glucose"] },
  { group: "lipids", markers: ["cholesterol", "ldl", "hdl", "triglycerides"] },
  { group: "liver", markers: ["alt", "ast", "ggt"] },
  { group: "kidney", markers: ["creatinine", "egfr", "urea"] },
  { group: "electrolytes", markers: ["sodium", "potassium", "calcium", "magnesium"] },
  { group: "other", markers: ["crp", "uricAcid"] },
  { group: "athletes", markers: ["ck"] },
] as const satisfies readonly { group: string; markers: readonly MarkerId[] }[];

export const isMarkerId = (id: string): id is MarkerId => Object.hasOwn(markers, id);

export const markerName = (language: Language, id: string) =>
  isMarkerId(id) ? markers[id][language] : id;

export const unitsOf = (id: string): readonly Unit[] => (isMarkerId(id) ? markers[id].units : []);

export const toBase = (id: string, value: number, unit: string) => {
  const [, factor, offset = 0] = unitsOf(id).find(([name]) => name === unit) ??
    unitsOf(id)[0] ?? [unit, 1];
  return (value + offset) * factor;
};

export const flagOf = ({
  value,
  low,
  high,
}: Omit<Result, "unit"> & { unit?: string | undefined }): "low" | "high" | undefined =>
  value === undefined
    ? undefined
    : low !== undefined && value < low
      ? "low"
      : high !== undefined && value > high
        ? "high"
        : undefined;

const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const customMarkers = (docs: Doc<Data>[]) => [
  ...new Set(
    bloodTests(docs).flatMap(({ data }) =>
      data.results.flatMap(({ marker }) => (isMarkerId(marker) ? [] : [marker])),
    ),
  ),
];

export const findMarkers = (query: string, language: Language, docs: Doc<Data>[] = []) => {
  const needle = fold(query.trim());
  return needle
    ? [...markerIds, ...customMarkers(docs)].filter(
        (id) => fold(markerName(language, id)).includes(needle) || fold(id).includes(needle),
      )
    : [];
};

export const newMarker = (query: string, language: Language, docs: Doc<Data>[]) => {
  const name = query.trim();
  const needle = fold(name);
  const taken = [...markerIds, ...customMarkers(docs)].some(
    (id) => fold(markerName(language, id)) === needle || fold(id) === needle,
  );
  return needle && !taken ? name : undefined;
};

export const bloodTests = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<BloodTest> => doc.data.kind === "blood")
    .sort((a, b) => b.data.day.localeCompare(a.data.day) || b.updatedAt - a.updatedAt);

export const dueBloodCheck = (docs: Doc<Data>[], day: string): Doc<BloodTest> | undefined => {
  const latest = bloodTests(docs).find(({ data }) => data.day <= day);
  return latest?.data.nextCheck && latest.data.nextCheck <= day ? latest : undefined;
};

export const history = (docs: Doc<Data>[], id: string) => {
  const points = bloodTests(docs)
    .reverse()
    .flatMap(({ data }) =>
      data.results.flatMap((r) =>
        r.marker === id && r.value !== undefined
          ? [{ day: data.day, value: toBase(id, r.value, r.unit), flag: flagOf(r) }]
          : [],
      ),
    );
  const values = points.map((p) => p.value);
  const latestUnit = bloodTests(docs)
    .flatMap(({ data }) => data.results)
    .find((r) => r.marker === id)?.unit;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const first = Date.parse(points[0]?.day ?? "");
  const span = Date.parse(points.at(-1)?.day ?? "") - first;
  return {
    lo,
    hi,
    unit: unitsOf(id)[0]?.[0] ?? latestUnit,
    points: points.map(({ day, value, flag }) => ({
      day,
      value,
      flag,
      x: span > 0 ? (Date.parse(day) - first) / span : 0.5,
      y: hi > lo ? (value - lo) / (hi - lo) : 0.5,
    })),
  };
};

export type BloodFlagged = {
  marker: string;
  day: string;
  value: number;
  unit: string;
  low?: number | undefined;
  high?: number | undefined;
  flag: "low" | "high";
};

export type BloodTrend = {
  marker: string;
  day: string;
  value: number;
  unit: string;
  previousDay: string;
  previousValue: number;
  previousUnit: string;
  direction: "up" | "down" | "steady";
};

export type BloodCueKind =
  | "highVitaminD"
  | "lowVitaminD"
  | "lowFerritin"
  | "lowB12"
  | "lowFolate"
  | "lowZinc"
  | "lowMagnesium"
  | "highLipids"
  | "highGlucose";

export type BloodCue = {
  kind: BloodCueKind;
  marker: string;
  day: string;
  value: number;
  unit: string;
  flag: "low" | "high";
  trend?: BloodTrend | undefined;
};

export type BloodDoctorAdvice = {
  day: string;
  advice: string;
  lab?: string | undefined;
};

export type BloodSummary = {
  outOfRange: BloodFlagged[];
  trends: BloodTrend[];
  doctorAdvice: BloodDoctorAdvice[];
  cues: BloodCue[];
};

const cueKindOf = (marker: string, flag: "low" | "high"): BloodCueKind | undefined => {
  if (marker === "vitaminD") return flag === "high" ? "highVitaminD" : "lowVitaminD";
  if (marker === "ferritin" && flag === "low") return "lowFerritin";
  if (marker === "vitaminB12" && flag === "low") return "lowB12";
  if (marker === "folate" && flag === "low") return "lowFolate";
  if (marker === "zinc" && flag === "low") return "lowZinc";
  if (marker === "magnesium" && flag === "low") return "lowMagnesium";
  if (
    (marker === "ldl" || marker === "cholesterol" || marker === "triglycerides") &&
    flag === "high"
  )
    return "highLipids";
  if ((marker === "hba1c" || marker === "glucose") && flag === "high") return "highGlucose";
  return undefined;
};

export const bloodSummary = (docs: Doc<Data>[], day: string): BloodSummary => {
  const tests = bloodTests(docs).filter(({ data }) => data.day <= day);
  type Point = { day: string; result: Result & { value: number } };
  const latest = new Map<string, Point>();
  const previous = new Map<string, Point>();
  for (const { data } of tests) {
    for (const r of data.results) {
      if (r.value === undefined) continue;
      const point: Point = { day: data.day, result: { ...r, value: r.value } };
      if (!latest.has(r.marker)) latest.set(r.marker, point);
      else if (!previous.has(r.marker)) previous.set(r.marker, point);
    }
  }

  const outOfRange: BloodFlagged[] = [];
  for (const [marker, { day: d, result }] of latest) {
    const flag = flagOf(result);
    if (!flag) continue;
    outOfRange.push({
      marker,
      day: d,
      value: result.value,
      unit: result.unit,
      low: result.low,
      high: result.high,
      flag,
    });
  }

  const trends: BloodTrend[] = [];
  const trendByMarker = new Map<string, BloodTrend>();
  for (const [marker, prev] of previous) {
    const curr = latest.get(marker);
    if (!curr) continue;
    const prevBase = toBase(marker, prev.result.value, prev.result.unit);
    const currBase = toBase(marker, curr.result.value, curr.result.unit);
    const diff = currBase - prevBase;
    const tol = Math.max(0.01, Math.abs(prevBase) * 0.03);
    const direction = Math.abs(diff) <= tol ? "steady" : diff > 0 ? "up" : "down";
    const trend: BloodTrend = {
      marker,
      day: curr.day,
      value: curr.result.value,
      unit: curr.result.unit,
      previousDay: prev.day,
      previousValue: prev.result.value,
      previousUnit: prev.result.unit,
      direction,
    };
    trends.push(trend);
    trendByMarker.set(marker, trend);
  }

  const doctorAdvice: BloodDoctorAdvice[] = tests
    .flatMap(({ data }) => {
      const advice = data.advice?.trim();
      return advice ? [{ day: data.day, advice, lab: data.lab }] : [];
    })
    .slice(0, 3);

  const seenCues = new Set<BloodCueKind>();
  const cues: BloodCue[] = [];
  for (const item of outOfRange) {
    const kind = cueKindOf(item.marker, item.flag);
    if (!kind || seenCues.has(kind)) continue;
    seenCues.add(kind);
    cues.push({
      kind,
      marker: item.marker,
      day: item.day,
      value: item.value,
      unit: item.unit,
      flag: item.flag,
      trend: trendByMarker.get(item.marker),
    });
  }

  return { outOfRange, trends, doctorAdvice, cues };
};

export const bloodCueText = (t: Translate, language: Language, cue: BloodCue): string =>
  t(`blood.cue.${cue.kind}`, {
    marker: markerName(language, cue.marker),
    value: `${cue.value} ${cue.unit}`,
  });

export const bloodTrendText = (t: Translate, trend: BloodTrend): string =>
  t(`blood.trend.${trend.direction}`, {
    value: `${trend.previousValue} ${trend.previousUnit}`,
  });
