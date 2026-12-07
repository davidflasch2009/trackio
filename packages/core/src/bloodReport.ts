import type { Chat, ContentPart } from "./account.ts";
import { markerIds, markers, unitsOf, type MarkerId, type Result } from "./blood.ts";
import type { Language } from "./i18n.ts";

export type BloodReportDraft = {
  day: string;
  lab?: string | undefined;
  results: Result[];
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
  iron: ["iron", "eisen", "fe", "serum iron"],
  transferrinSaturation: [
    "transferrin saturation",
    "transferrinsattigung",
    "transferrinsaettigung",
    "tsat",
  ],
  vitaminD: [
    "vitamin d",
    "vit d",
    "25 oh vitamin d",
    "25 oh vit d",
    "25 hydroxy vitamin d",
    "25 oh d",
    "calcidiol",
  ],
  vitaminB12: ["vitamin b12", "vit b12", "b12", "cobalamin", "holotranscobalamin"],
  folate: ["folate", "folic acid", "folsaure", "folsaeure", "vitamin b9"],
  tsh: ["tsh", "tsh basal"],
  hba1c: ["hba1c", "hb a1c", "a1c"],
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

export const matchMarker = (raw: string): MarkerId | undefined => {
  const needle = fold(raw);
  if (!needle) return undefined;
  for (const id of markerIds) {
    if (fold(id) === needle || fold(markers[id].en) === needle || fold(markers[id].de) === needle) {
      return id;
    }
    if (markerAliases[id].some((alias) => alias === needle)) return id;
  }
  for (const id of markerIds) {
    if (
      needle.length >= 3 &&
      (markerAliases[id].some((alias) => alias.length >= 4 && needle.includes(alias)) ||
        fold(markers[id].en).includes(needle) ||
        fold(markers[id].de).includes(needle))
    ) {
      return id;
    }
  }
  return undefined;
};

const normUnit = (u: string) => u.trim().toLowerCase().replace(/μ|µ/g, "u").replace(/\s+/g, "");

export const matchUnit = (marker: MarkerId, raw?: string): string => {
  const allowed = unitsOf(marker);
  const fallback = allowed[0]?.[0] ?? "";
  if (!raw?.trim()) return fallback;
  const needle = normUnit(raw);
  const found = allowed.find(([name]) => normUnit(name) === needle);
  return found ? found[0] : fallback;
};

const parseNum = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value
      .trim()
      .replace(",", ".")
      .replace(/^[<>≤≥]\s*/, "");
    if (!cleaned) return undefined;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
};

const parseDay = (raw: unknown): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim();
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(s);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = /\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/.exec(s);
  if (dmy) return `${dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  return undefined;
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

const tryInflate = async (
  bytes: Uint8Array,
  format: "deflate" | "deflate-raw",
): Promise<Uint8Array | undefined> => {
  if (typeof DecompressionStream === "undefined") return undefined;
  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    void writer.write(copy).then(() => writer.close());
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return undefined;
  }
};

const inflateStream = async (bytes: Uint8Array): Promise<Uint8Array | undefined> =>
  (await tryInflate(bytes, "deflate")) ?? (await tryInflate(bytes, "deflate-raw"));

const latin1 = (bytes: Uint8Array) => {
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return out;
};

export const extractPdfText = async (bytes: Uint8Array): Promise<string> => {
  const raw = latin1(bytes);
  if (!raw.startsWith("%PDF")) {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes).trim();
  }
  const matches = [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\n?endstream/g)];
  const parts = await Promise.all(
    matches.map(async (match) => {
      const body = match[1] ?? "";
      const startOffset = (match.index ?? 0) + match[0].indexOf("\n") + 1;
      const rawSlice = bytes.subarray(startOffset, startOffset + body.length);
      const header = raw.slice(Math.max(0, (match.index ?? 0) - 250), match.index ?? 0);
      const compressed = /\/FlateDecode\b/.test(header);
      let textSource = body;
      if (compressed) {
        const inflated = await inflateStream(rawSlice);
        if (!inflated) return "";
        textSource = latin1(inflated);
      }
      return extractStringsFromStream(textSource);
    }),
  );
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
  const seen = new Set<MarkerId>();
  const results: Result[] = [];
  for (const item of rawResults) {
    if (typeof item !== "object" || item === null) continue;
    const r: Record<string, unknown> = { ...item };
    const rawMarker =
      typeof r.marker === "string" ? r.marker : typeof r.name === "string" ? r.name : "";
    const marker = matchMarker(rawMarker);
    if (!marker || seen.has(marker)) continue;
    const value = parseNum(r.value);
    if (value === undefined) continue;
    seen.add(marker);
    const unit = matchUnit(marker, typeof r.unit === "string" ? r.unit : undefined);
    const low = parseNum(r.low);
    const high = parseNum(r.high);
    results.push({
      marker,
      value,
      unit,
      ...(low !== undefined && { low }),
      ...(high !== undefined && { high }),
    });
  }
  return { day, ...(lab && { lab }), results };
};

export const parseLabTextOffline = (text: string, fallbackDay: string): BloodReportDraft => {
  const day = parseDay(text) ?? fallbackDay;
  const labMatch = /^(?:lab(?:oratory|or)?|praxis|klinik)\s*[:-]\s*(.+)$/im.exec(text);
  const lab = labMatch?.[1]?.trim();
  const seen = new Set<MarkerId>();
  const results: Result[] = [];
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const m =
      /^([A-Za-zÄÖÜäöüß0-9\s()/-]+?)[\s:]+([<>]?\d+(?:[.,]\d+)?)\s*([A-Za-zµμ%/²0-9.]+)?(?:\s*(?:\(|\[|ref(?:erence|erenz)?[:\s]*)?(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)\)?)?/i.exec(
        line,
      );
    if (!m) continue;
    const marker = matchMarker(m[1] ?? "");
    if (!marker || seen.has(marker)) continue;
    const value = parseNum(m[2]);
    if (value === undefined) continue;
    seen.add(marker);
    const unit = matchUnit(marker, m[3]);
    const low = parseNum(m[4]);
    const high = parseNum(m[5]);
    results.push({
      marker,
      value,
      unit,
      ...(low !== undefined && { low }),
      ...(high !== undefined && { high }),
    });
  }
  return { day, ...(lab && { lab }), results };
};
