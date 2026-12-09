import { describe, expect, it } from "vite-plus/test";
import {
  bloodReportChat,
  bloodTestFromDraft,
  extractPdfText,
  importLabReport,
  matchMarker,
  matchUnit,
  parseBloodReportReply,
  parseLabTextOffline,
} from "./bloodReport.ts";

// Helvetica text page, streams compressed by qpdf --compress-streams=y --recompress-flate
const compressedPdf = Uint8Array.from(
  atob(
    [
      "JVBERi0xLjQKJb/3ov4KMSAwIG9iago8PCAvUGFnZXMgMiAwIFIgL1R5cGUgL0NhdGFsb2cgPj4KZW5kb2JqCjIgMCBvYmoK",
      "PDwgL0NvdW50IDEgL0tpZHMgWyAzIDAgUiBdIC9UeXBlIC9QYWdlcyA+PgplbmRvYmoKMyAwIG9iago8PCAvQ29udGVudHMg",
      "NCAwIFIgL01lZGlhQm94IFsgMCAwIDU5NSA4NDIgXSAvUGFyZW50IDIgMCBSIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL0Yx",
      "IDUgMCBSID4+ID4+IC9UeXBlIC9QYWdlID4+CmVuZG9iago0IDAgb2JqCjw8IC9MZW5ndGggMTY2IC9GaWx0ZXIgL0ZsYXRl",
      "RGVjb2RlID4+CnN0cmVhbQp4nE3NzQqCQBiF4b1XcZYaNH4zjlnSqh9XBhEDQbgxUpnKCUa9/0YCc3l4Hzg7hTDj4ByqRkxI",
      "1gT1AJdQuefn5f1jU5yGrq/sexy46soEUE+ohecfyn5oUwhinDNBYjWVrLJW99pASJgmbHMUfkRYQhIVwcSULU1Xj9ZJJtGE",
      "IxRslBFbzeRNmxeIbdD+DLHEGfc6M/vLGVti8WSciP/9qL7GNTuDZW5kc3RyZWFtCmVuZG9iago1IDAgb2JqCjw8IC9CYXNl",
      "Rm9udCAvSGVsdmV0aWNhIC9TdWJ0eXBlIC9UeXBlMSAvVHlwZSAvRm9udCA+PgplbmRvYmoKeHJlZgowIDYKMDAwMDAwMDAw",
      "MCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAwNjQgMDAwMDAgbiAKMDAwMDAwMDEyMyAwMDAwMCBuIAow",
      "MDAwMDAwMjUxIDAwMDAwIG4gCjAwMDAwMDA0ODggMDAwMDAgbiAKdHJhaWxlciA8PCAvUm9vdCAxIDAgUiAvU2l6ZSA2IC9J",
      "RCBbPDAyMmVjYWI5ODExMThiOTcwY2Y5YTk5ZmM3ZWUzMGY4PjwwMjJlY2FiOTgxMTE4Yjk3MGNmOWE5OWZjN2VlMzBmOD5d",
      "ID4+CnN0YXJ0eHJlZgo1NTgKJSVFT0YK",
    ].join(""),
  ),
  (ch) => ch.charCodeAt(0),
);

describe("bloodReport", () => {
  it("matches English, German and clinical alias marker names and units", () => {
    expect(matchMarker("Ferritin")).toBe("ferritin");
    expect(matchMarker("25-OH-Vitamin D")).toBe("vitaminD");
    expect(matchMarker("TSH basal")).toBe("tsh");
    expect(matchMarker("Gamma-GT")).toBe("ggt");
    expect(matchMarker("Harnsäure")).toBe("uricAcid");
    expect(matchMarker("Unknown Marker XYZ")).toBeUndefined();
    expect(matchMarker("Eisen im Serum")).toBe("iron");
    expect(matchMarker("HbA1c (IFCC)")).toBe("hba1c");

    expect(matchUnit("ferritin", "ug/l")).toBe("µg/L");
    expect(matchUnit("vitaminD", "ng/ml")).toBe("ng/mL");
    expect(matchUnit("tsh", "unknown")).toBeUndefined();
    expect(matchUnit("zinc", "mg/l")).toBeUndefined();
    expect(matchUnit("zinc", undefined)).toBeUndefined();
    expect(matchUnit("ck", undefined)).toBe("U/L");
  });

  it("does not map a longer or different marker name onto a shorter one", () => {
    expect(matchMarker("Hämoglobin A1c")).toBe("hba1c");
    expect(matchMarker("LDL-Cholesterin direkt")).toBe("ldl");
    expect(matchMarker("Non-HDL-Cholesterin")).toBeUndefined();
    expect(matchMarker("Transferrin")).toBeUndefined();
    expect(matchMarker("Vitamin B12 aktiv")).toBeUndefined();
    expect(matchMarker("Holotranscobalamin")).toBeUndefined();
    expect(matchMarker("Eisenbindungskapazität")).toBeUndefined();
    expect(matchMarker("LDL/HDL-Quotient")).toBeUndefined();

    const reply = JSON.stringify({
      results: [
        { marker: "Hämoglobin A1c", value: 5.4, unit: "%" },
        { marker: "Hämoglobin", value: 14.2, unit: "g/dL" },
        { marker: "Non-HDL-Cholesterin", value: 150, unit: "mg/dL" },
        { marker: "Cholesterin gesamt", value: 190, unit: "mg/dL" },
      ],
    });
    expect(parseBloodReportReply(reply, "2026-12-07").results.map((r) => r.marker)).toEqual([
      "hba1c",
      "hemoglobin",
      "cholesterol",
    ]);
  });

  it("flags rows whose unit or value cannot be taken as written", () => {
    const reply = JSON.stringify({
      day: "31.02.2026",
      results: [
        { marker: "Zink", value: 0.9, unit: "mg/l" },
        { marker: "CRP", value: "<0.5", unit: "mg/L", high: "<5" },
      ],
    });
    expect(parseBloodReportReply(reply, "2026-12-07")).toEqual({
      day: "2026-12-07",
      results: [
        { marker: "zinc", value: 0.9, rawUnit: "mg/l" },
        { marker: "crp", rawValue: "<0.5", unit: "mg/L", high: 5 },
      ],
    });
    expect(parseLabTextOffline("CRP <0.5 mg/L", "2026-12-07").results).toEqual([
      { marker: "crp", rawValue: "<0.5", unit: "mg/L" },
    ]);
  });

  it("saves a draft only with a real day and a value and unit on every row", () => {
    const ok = { marker: "ferritin", value: 24, unit: "ng/mL" } as const;
    expect(bloodTestFromDraft({ day: "2026-11-20", lab: " Lab ", results: [ok] })).toEqual({
      kind: "blood",
      day: "2026-11-20",
      lab: "Lab",
      results: [ok],
    });
    expect(bloodTestFromDraft({ day: "2026-02-31", results: [ok] })).toBeUndefined();
    expect(bloodTestFromDraft({ day: "20.11.2026", results: [ok] })).toBeUndefined();
    expect(bloodTestFromDraft({ day: "2026-11-20", results: [] })).toBeUndefined();
    expect(
      bloodTestFromDraft({ day: "2026-11-20", results: [{ marker: "zinc", value: 0.9 }] }),
    ).toBeUndefined();
    expect(
      bloodTestFromDraft({
        day: "2026-11-20",
        results: [{ marker: "crp", rawValue: "<0.5", unit: "mg/L" }],
      }),
    ).toBeUndefined();
  });

  it("reads text from a FlateDecode PDF", () => {
    const text = extractPdfText(compressedPdf);
    expect(text).toContain("Ferritin 24 ng/mL (30 - 400)");
    expect(text).toContain("CRP <0.5 mg/L (0 - 5)");
  });

  it("imports through the model, falls back to offline parsing, and reports why it failed", async () => {
    const day = "2026-12-07";
    const reply = JSON.stringify({ results: [{ marker: "ferritin", value: 30, unit: "ng/mL" }] });
    const viaModel = await importLabReport(
      { bytes: compressedPdf },
      { day, language: "en", ask: async () => reply },
    );
    expect(viaModel).toEqual({
      day,
      results: [{ marker: "ferritin", value: 30, unit: "ng/mL" }],
    });

    const offline = await importLabReport(
      { bytes: compressedPdf },
      { day, language: "en", ask: () => Promise.reject(new Error("down")) },
    );
    expect(offline).toEqual({
      day: "2026-11-20",
      lab: "Musterlabor Wien",
      results: [
        { marker: "ferritin", value: 24, unit: "ng/mL", low: 30, high: 400 },
        { marker: "zinc", value: 0.9, rawUnit: "mg/L", low: 0.7, high: 1.2 },
        { marker: "crp", rawValue: "<0.5", unit: "mg/L", low: 0, high: 5 },
      ],
    });
    expect(await importLabReport({ text: "Ferritin 24 ng/mL" }, { day, language: "en" })).toEqual({
      day,
      results: [{ marker: "ferritin", value: 24, unit: "ng/mL" }],
    });

    const photo = { imageDataUrl: "data:image/jpeg;base64,AAA=" };
    expect(await importLabReport(photo, { day, language: "en" })).toBe("blood.importNeedsAiPhoto");
    expect(await importLabReport(photo, { day, language: "en", ask: async () => "{}" })).toBe(
      "blood.importNoValues",
    );
    expect(await importLabReport({ text: "nothing here" }, { day, language: "en" })).toBe(
      "blood.importNoValues",
    );
  });

  it("parses JSON model replies (including fenced blocks) into validated BloodReportDraft", () => {
    const reply = `\`\`\`json
{
  "day": "15.11.2026",
  "lab": "Labor Vidotto",
  "results": [
    {"marker": "Ferritin", "value": "24,5", "unit": "ng/ml", "low": 30, "high": 400},
    {"marker": "vitaminD", "value": 42, "unit": "ng/mL", "low": 30, "high": 100},
    {"marker": "TSH basal", "value": 1.8, "unit": "mU/L", "low": 0.4, "high": 4.0},
    {"marker": "ferritin", "value": 99, "unit": "ng/mL"},
    {"marker": "MysteryMarker", "value": 5, "unit": "U/L"}
  ]
}
\`\`\``;
    expect(parseBloodReportReply(reply, "2026-12-07")).toEqual({
      day: "2026-11-15",
      lab: "Labor Vidotto",
      results: [
        { marker: "ferritin", value: 24.5, unit: "ng/mL", low: 30, high: 400 },
        { marker: "vitaminD", value: 42, unit: "ng/mL", low: 30, high: 100 },
        { marker: "tsh", value: 1.8, unit: "mU/L", low: 0.4, high: 4 },
      ],
    });
  });

  it("extracts text from uncompressed PDF streams and parses lab text offline", () => {
    const fakePdf = `%PDF-1.4
1 0 obj
<< /Length 96 >>
stream
BT
(Labor: Musterlabor Wien) Tj
(Datum: 20.11.2026) Tj
(Ferritin 24 ng/mL (30 - 400)) Tj
(Vitamin D 18,5 ng/mL (30 - 100)) Tj
ET
endstream
endobj`;
    const text = extractPdfText(new TextEncoder().encode(fakePdf));
    expect(text).toContain("Ferritin 24 ng/mL");

    const draft = parseLabTextOffline(
      `Labor: Musterlabor Wien\nDatum: 20.11.2026\nFerritin  24 ng/mL  (30 - 400)\nVitamin D  18,5 ng/mL  (30 - 100)\nTSH  2.1 mU/L  0.4 - 4.0`,
      "2026-12-07",
    );
    expect(draft).toEqual({
      day: "2026-11-20",
      lab: "Musterlabor Wien",
      results: [
        { marker: "ferritin", value: 24, unit: "ng/mL", low: 30, high: 400 },
        { marker: "vitaminD", value: 18.5, unit: "ng/mL", low: 30, high: 100 },
        { marker: "tsh", value: 2.1, unit: "mU/L", low: 0.4, high: 4 },
      ],
    });
  });

  it("builds multimodal chat messages for photos and text messages for PDFs", () => {
    const photoChat = bloodReportChat({ imageDataUrl: "data:image/jpeg;base64,AAA=" }, "en");
    expect(Array.isArray(photoChat[1]?.content)).toBe(true);

    const textChat = bloodReportChat({ text: "Ferritin 24 ng/mL", filename: "lab.pdf" }, "de");
    expect(typeof textChat[1]?.content).toBe("string");
    expect(textChat[1]?.content).toContain("lab.pdf");
  });
});
