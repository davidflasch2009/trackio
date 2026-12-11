import { expect, test } from "vite-plus/test";
import { earDose, minutesLeft } from "./ears.ts";

test("the daily sound dose halves the safe time every 3 dB above 85 dB for 8 hours", () => {
  expect(earDose({})).toBe(0);
  expect(earDose({ sound: [{ source: "traffic", minutes: 240 }] })).toBe(0.5);
  expect(earDose({ sound: [{ source: "headphones", minutes: 60 }] })).toBeCloseTo(0.397, 3);
  expect(earDose({ sound: [{ source: "concert", minutes: 15 }] })).toBeCloseTo(1, 1);
  expect(minutesLeft({ sound: [{ source: "traffic", minutes: 240 }] })).toBe(75);
  expect(minutesLeft({ sound: [{ source: "concert", minutes: 120 }] })).toBe(0);
});
