import { expect, test } from "vite-plus/test";
import {
  dimensions,
  fromUnit,
  imperial as system,
  inUnit,
  metric,
  systemOf,
  unitInput,
  unitNumber,
  unitText,
} from "./units.ts";

const imperial = {
  mass: "oz",
  volume: "fl oz",
  energy: "kJ",
  height: "in",
  weight: "lb",
  temperature: "°F",
} as const;

test("inUnit and fromUnit convert from and to the stored base unit", () => {
  expect(inUnit(imperial, "mass", 28.349523125)).toBeCloseTo(1);
  expect(inUnit(imperial, "volume", 500)).toBeCloseTo(16.907);
  expect(inUnit(imperial, "energy", 100)).toBeCloseTo(418.4);
  expect(inUnit(imperial, "height", 180)).toBeCloseTo(70.866);
  expect(inUnit(imperial, "weight", 80)).toBeCloseTo(176.37);
  expect(inUnit(metric, "volume", 2500)).toBe(2.5);
  expect(inUnit(imperial, "temperature", 38.5)).toBeCloseTo(101.3);
  expect(fromUnit(imperial, "temperature", 212)).toBeCloseTo(100);
  for (const d of dimensions) {
    expect(fromUnit(imperial, d, inUnit(imperial, d, 123))).toBeCloseTo(123);
    expect(fromUnit(metric, d, inUnit(metric, d, 123))).toBe(123);
  }
});

test("unitText rounds per unit in the language's format with a real minus; unitInput keeps 2 decimals", () => {
  expect(unitText("en", metric, "energy", 2034.6)).toBe("2,035 kcal");
  expect(unitText("de", imperial, "energy", 2000)).toBe("8.368 kJ");
  expect(unitText("de", metric, "volume", 1250)).toBe("1,25 l");
  expect(unitText("en", imperial, "weight", 80)).toBe("176.4 lb");
  expect(unitText("de", metric, "temperature", 38.25)).toBe("38,3 °C");
  const signed = { signDisplay: "exceptZero" } as const;
  expect(unitNumber("de", metric, "weight", -0.5, signed)).toBe("−0,5");
  expect(unitNumber("en", metric, "weight", 0.5, signed)).toBe("+0.5");
  expect(unitInput(metric, "mass", 12.5)).toBe("12.5");
  expect(unitInput(imperial, "mass", 100)).toBe("3.53");
});

test("systemOf names the system only when every unit matches it", () => {
  expect(systemOf({ ...metric })).toBe(metric);
  expect(systemOf({ ...system })).toBe(system);
  expect(systemOf({ ...metric, weight: "lb" })).toBeUndefined();
});
