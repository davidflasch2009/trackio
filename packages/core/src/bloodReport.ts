import { inflateSync, strFromU8, unzlibSync } from "fflate";
import type { Chat, ContentPart } from "./account.ts";
import {
  markerIds,
  markers,
  unitsOf,
  type BloodTest,
  type MarkerId,
  type Result,
} from "./blood.ts";
import type { Language } from "./i18n.ts";

export type DraftResult = Omit<Result, "unit"> & {
  unit?: string | undefined;
  rawValue?: string | undefined;
  rawUnit?: string | undefined;
};

export type BloodReportDraft = {
  day: string;
  lab?: string | undefined;
  results: DraftResult[];
};

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const markerAliases: Record<MarkerId, readonly string[]> = {
  hemoglobin: ["hb", "hgb", "haemoglobin", "hemoglobin", "hamoglobin"],
  hematocrit: ["hct", "hkt", "haematokrit", "hematocrit", "hamatokrit"],
  erythrocytes: ["rbc", "ery", "erythrozyten", "erythrocytes", "red blood cells"],
  leukocytes: ["wbc", "leuko", "leukozyten", "leukocytes", "white blood cells"],
  platelets: ["plt", "thrombo", "thrombozyten", "platelets"],
  mcv: ["mcv"],
  ferritin: ["ferritin"],
  iron: ["iron", "eisen", "fe", "serum iron", "serumeisen"],
  transferrinSaturation: [
    "transferrin saturation",
    "transferrinsattigung",
    "transferrinsaettigung",
    "tsat",
  ],
  vitaminD: [
    "vitamin d",
    "vitamin d3",
    "vit d",
    "25 oh vitamin d",
    "25 oh vitamin d3",
    "25 oh vit d",
    "25 hydroxy vitamin d",
    "25 oh d",
    "calcidiol",
  ],
  vitaminB12: ["vitamin b12", "vit b12", "b12", "cobalamin"],
  folate: ["folate", "folic acid", "folsaure", "folsaeure", "vitamin b9"],
  tsh: ["tsh", "tsh basal"],
  hba1c: [
    "hba1c",
    "hb a1c",
    "a1c",
    "hemoglobin a1c",
    "haemoglobin a1c",
    "hamoglobin a1c",
    "glykohamoglobin",
  ],
  glucose: ["glucose", "glukose", "fasting glucose", "nuchternglukose", "blutzucker"],
  cholesterol: [
    "cholesterol",
    "total cholesterol",
    "gesamtcholesterin",
    "cholesterin",
    "cholesterin gesamt",
  ],
  ldl: ["ldl", "ldl cholesterol", "ldl cholesterin"],
  hdl: ["hdl", "hdl cholesterol", "hdl cholesterin"],
  triglycerides: ["triglycerides", "triglyzeride", "trig"],
  alt: ["alt", "gpt", "alat", "alt gpt", "gpt alt"],
  ast: ["ast", "got", "asat", "ast got", "got ast"],
  ggt: ["ggt", "gamma gt", "y gt"],
  creatinine: ["creatinine", "kreatinin", "krea"],
  egfr: ["egfr", "gfr"],
  urea: ["urea", "harnstoff", "bun"],
  sodium: ["sodium", "natrium", "na"],
  potassium: ["potassium", "kalium", "k"],
  calcium: ["calcium", "kalzium", "ca"],
  magnesium: ["magnesium", "mg"],
  zinc: ["zinc", "zink", "zn"],
  crp: ["crp", "c reactive protein", "c reaktives protein", "hs crp"],
  uricAcid: ["uric acid", "harnsaure", "harnsaeure"],
  ck: ["ck", "creatine kinase", "kreatinkinase", "cpk"],
};

const namesOf = (id: MarkerId) => [
  fold(id),
  fold(markers[id].en),
  fold(markers[id].de),
  ...markerAliases[id],
];

const otherMeasure = ["non", "aktiv", "active", "holo", "ratio", "quotient"];

export const matchMarker = (raw: string): MarkerId | undefined => {
  const needle = fold(raw);
  if (!needle) return undefined;
  const exact = markerIds.find((id) => namesOf(id).includes(needle));
  if (exact) return exact;
  const words = ` ${needle} `;
  if (otherMeasure.some((word) => words.includes(` ${word} `))) return undefined;
  let best: { id: MarkerId; length: number } | undefined;
  for (const id of markerIds) {
    for (const name of namesOf(id)) {
      if (name.length >= 3 && name.length > (best?.length ?? 0) && words.includes(` ${name} `)) {
        best = { id, length: name.length };
      }
    }
  }
  return best?.id;
};

const normUnit = (u: string) => u.trim().toLowerCase().replace(/μ|µ/g, "u").replace(/\s+/g, "");

export const matchUnit = (marker: MarkerId, raw?: string): string | undefined => {
  const allowed = unitsOf(marker);
  if (!raw?.trim()) return allowed.length === 1 ? allowed[0]![0] : undefined;
  return allowed.find(([name]) => normUnit(name) === normUnit(raw))?.[0];
};

const qualified = /^\s*[<>≤≥]/;

const parseNum = (value: unknown): number | undefined => {
  const n =
    typeof value === "string" && value.trim()
      ? Number(value.trim().replace(",", ".").replace(qualified, ""))
      : value;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};

const isDay = (day: string) => {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day) : Number.NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === day;
};

const parseDay = (raw: unknown): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(raw);
  const dmy = /\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/.exec(raw);
  const day = iso
    ? `${iso[1]}-${iso[2]}-${iso[3]}`
    : dmy && `${dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  return day && isDay(day) ? day : undefined;
};

type Row = { name: string; value: unknown; unit?: string | undefined; low: unknown; high: unknown };

const draftResults = (rows: Row[]): DraftResult[] => {
  const seen = new Set<MarkerId>();
  const results: DraftResult[] = [];
  for (const row of rows) {
    const marker = matchMarker(row.name);
    if (!marker || seen.has(marker)) continue;
    const rawValue =
      typeof row.value === "string" && qualified.test(row.value) ? row.value.trim() : undefined;
    const value = rawValue ? undefined : parseNum(row.value);
    if (value === undefined && !rawValue) continue;
    seen.add(marker);
    const unit = matchUnit(marker, row.unit);
    const low = parseNum(row.low);
    const high = parseNum(row.high);
    results.push({
      marker,
      ...(rawValue ? { rawValue } : { value }),
      ...(unit ? { unit } : row.unit?.trim() && { rawUnit: row.unit.trim() }),
      ...(low !== undefined && { low }),
      ...(high !== undefined && { high }),
    });
  }
  return results;
};

export const bloodTestFromDraft = ({ day, lab, results }: BloodReportDraft) => {
  if (!isDay(day) || results.length === 0) return undefined;
  const saved: Result[] = [];
  for (const { rawValue: _value, rawUnit: _unit, ...result } of results) {
    if (result.value === undefined || !result.unit) return undefined;
    saved.push({ ...result, unit: result.unit });
  }
  const test: BloodTest = {
    kind: "blood",
    day,
    ...(lab?.trim() && { lab: lab.trim() }),
    results: saved,
  };
  return test;
};

const decodePdfLiteral = (raw: string): string => {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const next = raw[++i];
    if (next === undefined) break;
    if (next === "n") out += "\n";
    else if (next === "r") out += "\r";
    else if (next === "t") out += "\t";
    else if (next === "(" || next === ")" || next === "\\") out += next;
    else if (/[0-7]/.test(next)) {
      let oct = next;
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1]!)) oct += raw[++i]!;
      if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1]!)) oct += raw[++i]!;
      out += String.fromCharCode(Number.parseInt(oct, 8));
    } else {
      out += next;
    }
  }
  return out;
};

const readPdfString = (src: string, start: number): { text: string; end: number } | undefined => {
  if (src[start] !== "(") return undefined;
  let depth = 1;
  let i = start + 1;
  let raw = "";
  while (i < src.length && depth > 0) {
    const ch = src[i]!;
    if (ch === "\\" && i + 1 < src.length) {
      raw += ch + src[i + 1]!;
      i += 2;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return { text: decodePdfLiteral(raw), end: i + 1 };
    }
    raw += ch;
    i++;
  }
  return undefined;
};

const extractStringsFromStream = (content: string): string => {
  const lines: string[] = [];
  const blocks = content.match(/BT[\s\S]*?ET/g) ?? [content];
  for (const block of blocks) {
    let i = 0;
    while (i < block.length) {
      if (block[i] === "(") {
        const str = readPdfString(block, i);
        if (str) {
          const rest = block.slice(str.end).match(/^\s*(Tj|'|"|TD|Td|T\*)/);
          if (rest && (rest[1] === "Tj" || rest[1] === "'" || rest[1] === '"')) {
            const cleaned = str.text.replace(/\s+/g, " ").trim();
            if (cleaned) lines.push(cleaned);
          }
          i = str.end;
          continue;
        }
      } else if (block[i] === "[") {
        let j = i + 1;
        let combined = "";
        while (j < block.length && block[j] !== "]") {
          if (block[j] === "(") {
            const str = readPdfString(block, j);
            if (str) {
              combined += str.text;
              j = str.end;
              continue;
            }
          }
          j++;
        }
        if (block[j] === "]") {
          const after = block.slice(j + 1).match(/^\s*TJ\b/);
          if (after) {
            const cleaned = combined.replace(/\s+/g, " ").trim();
            if (cleaned) lines.push(cleaned);
          }
          i = j + 1;
          continue;
        }
      }
      i++;
    }
  }
  return lines.join("\n");
};

const inflate = (bytes: Uint8Array) => {
  for (const decode of [unzlibSync, inflateSync]) {
    try {
      return decode(bytes);
    } catch {}
  }
  return undefined;
};

const latin1 = (bytes: Uint8Array) => {
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return out;
};

export const extractPdfText = (bytes: Uint8Array): string => {
  const raw = latin1(bytes);
  if (!raw.startsWith("%PDF")) return strFromU8(bytes).trim();
  const parts = [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\n?endstream/g)].map((match) => {
    const body = match[1] ?? "";
    const startOffset = (match.index ?? 0) + match[0].indexOf("\n") + 1;
    const rawSlice = bytes.subarray(startOffset, startOffset + body.length);
    const header = raw.slice(Math.max(0, (match.index ?? 0) - 250), match.index ?? 0);
    const compressed = /\/FlateDecode\b/.test(header);
    let textSource = body;
    if (compressed) {
      const inflated = inflate(rawSlice);
      if (!inflated) return "";
      textSource = latin1(inflated);
    }
    return extractStringsFromStream(textSource);
  });
  return parts.filter(Boolean).join("\n").trim();
};

export const bloodReportChat = (
  input: {
    text?: string | undefined;
    imageDataUrl?: string | undefined;
    filename?: string | undefined;
  },
  language: Language,
): Chat => {
  const catalog = markerIds
    .map(
      (id) =>
        `${id} (${markers[id].en} / ${markers[id].de}; units: ${markers[id].units.map(([u]) => u).join(", ")})`,
    )
    .join("\n");
  const system = `You extract blood test values from a lab report for Trackio.
Return ONLY valid JSON matching this shape (no prose, no explanation):
{"day":"YYYY-MM-DD","lab":"Lab name","results":[{"marker":"<marker_id>","value":42.5,"unit":"ng/mL","low":30,"high":400}]}
Rules:
- Use only marker ids from this catalog when a marker matches:
${catalog}
- Copy numeric values, units, and reference bounds (low/high) exactly from the report. Omit low or high if not shown.
- Omit day or lab if not found in the report.
- Never invent values that are not in the report.
- Prefer ${language === "de" ? "German" : "English"} lab name as written in the report.`;

  if (input.imageDataUrl) {
    const parts: ContentPart[] = [
      {
        type: "text",
        text: input.text
          ? `Extract blood test values from this lab report photo and text:\n${input.text.slice(0, 20_000)}`
          : "Extract all blood test markers, values, units, reference ranges, date and lab name from this lab report photo.",
      },
      { type: "image_url", image_url: { url: input.imageDataUrl } },
    ];
    return [
      { role: "system", content: system },
      { role: "user", content: parts },
    ];
  }

  return [
    { role: "system", content: system },
    {
      role: "user",
      content: `Extract blood test values from this lab report${input.filename ? ` (${input.filename})` : ""}:\n\n${(input.text ?? "").slice(0, 30_000)}`,
    },
  ];
};

export const extractJsonBlock = (reply: string): unknown => {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(reply);
  const candidate = fenced?.[1]?.trim() ?? reply.trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
};

export const parseBloodReportReply = (reply: string, fallbackDay: string): BloodReportDraft => {
  const parsed = extractJsonBlock(reply);
  if (typeof parsed !== "object" || parsed === null) return { day: fallbackDay, results: [] };
  const record: Record<string, unknown> = { ...parsed };
  const day = parseDay(record.day) ?? fallbackDay;
  const lab = typeof record.lab === "string" && record.lab.trim() ? record.lab.trim() : undefined;
  const rawResults: unknown[] = Array.isArray(record.results) ? record.results : [];
  const rows = rawResults.flatMap((item): Row[] => {
    if (typeof item !== "object" || item === null) return [];
    const r: Record<string, unknown> = { ...item };
    const name = typeof r.marker === "string" ? r.marker : typeof r.name === "string" ? r.name : "";
    const unit = typeof r.unit === "string" ? r.unit : undefined;
    return [{ name, value: r.value, unit, low: r.low, high: r.high }];
  });
  return { day, ...(lab && { lab }), results: draftResults(rows) };
};

export const parseLabTextOffline = (text: string, fallbackDay: string): BloodReportDraft => {
  const day = parseDay(text) ?? fallbackDay;
  const labMatch = /^(?:lab(?:oratory|or)?|praxis|klinik)\s*[:-]\s*(.+)$/im.exec(text);
  const lab = labMatch?.[1]?.trim();
  const rows = text.split(/\r?\n/).flatMap((line): Row[] => {
    const m =
      /^([A-Za-zÄÖÜäöüß0-9\s()/-]+?)[\s:]+([<>]?\d+(?:[.,]\d+)?)\s*([A-Za-zµμ%/²0-9.]+)?(?:\s*(?:\(|\[|ref(?:erence|erenz)?[:\s]*)?(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)\)?)?/i.exec(
        line.trim(),
      );
    return m ? [{ name: m[1] ?? "", value: m[2], unit: m[3], low: m[4], high: m[5] }] : [];
  });
  return { day, ...(lab && { lab }), results: draftResults(rows) };
};

export type LabReportInput = {
  text?: string | undefined;
  bytes?: Uint8Array | undefined;
  imageDataUrl?: string | undefined;
  filename?: string | undefined;
};

export const importLabReport = async (
  input: LabReportInput,
  {
    day,
    language,
    ask,
  }: { day: string; language: Language; ask?: ((chat: Chat) => Promise<string>) | undefined },
): Promise<BloodReportDraft | "blood.importNeedsAiPhoto" | "blood.importNoValues"> => {
  const viaAi = async (chat: Chat) =>
    ask?.(chat).then(
      (reply) => parseBloodReportReply(reply, day),
      () => undefined,
    );
  if (input.imageDataUrl) {
    if (!ask) return "blood.importNeedsAiPhoto";
    const draft = await viaAi(bloodReportChat(input, language));
    return draft?.results.length ? draft : "blood.importNoValues";
  }
  const text = (input.text ?? (input.bytes ? extractPdfText(input.bytes) : "")).trim();
  if (!text) return "blood.importNoValues";
  const draft = await viaAi(bloodReportChat({ text, filename: input.filename }, language));
  if (draft?.results.length) return draft;
  const offline = parseLabTextOffline(text, day);
  return offline.results.length ? offline : "blood.importNoValues";
};
