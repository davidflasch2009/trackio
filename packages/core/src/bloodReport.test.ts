import { describe, expect, it } from "vite-plus/test";
import {
  bloodReportChat,
  extractPdfText,
  matchMarker,
  matchUnit,
  parseBloodReportReply,
  parseLabTextOffline,
} from "./bloodReport.ts";

describe("bloodReport", () => {
  it("matches English, German and clinical alias marker names and units", () => {
    expect(matchMarker("Ferritin")).toBe("ferritin");
    expect(matchMarker("25-OH-Vitamin D")).toBe("vitaminD");
    expect(matchMarker("TSH basal")).toBe("tsh");
    expect(matchMarker("Gamma-GT")).toBe("ggt");
    expect(matchMarker("Harnsäure")).toBe("uricAcid");
    expect(matchMarker("Unknown Marker XYZ")).toBeUndefined();

    expect(matchUnit("ferritin", "ug/l")).toBe("µg/L");
    expect(matchUnit("vitaminD", "ng/ml")).toBe("ng/mL");
    expect(matchUnit("tsh", "unknown")).toBe("mU/L");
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

  it("extracts text from uncompressed PDF streams and parses lab text offline", async () => {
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
    const text = await extractPdfText(new TextEncoder().encode(fakePdf));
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
