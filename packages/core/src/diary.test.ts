import { expect, test } from "vite-plus/test";
import {
  bowelsOn,
  bristolOf,
  clockOf,
  clockOn,
  consistencyOf,
  dayOf,
  dayTitle,
  monthGrid,
  onDay,
  numberText,
  parseAmount,
  parseClock,
  foodInput,
  glassMl,
  lastWaterMl,
  parseFood,
  pickDay,
  foodLog,
  shiftDay,
  shiftMonth,
  timeline,
  timeOn,
  total,
  waterMl,
  weekOf,
  type Data,
  type Food,
} from "./diary.ts";
import type { Doc } from "./store.ts";
import { metric } from "./units.ts";

test("dayOf uses the local calendar day, zero-padded", () => {
  expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  expect(dayOf(new Date(2026, 11, 31, 0, 0))).toBe("2026-12-31");
});

test("clockOf is the zero-padded local time; timeline sorts a day's drinks and urine checks by time, old drinks without one first", () => {
  expect(clockOf(new Date(2026, 0, 5, 7, 3))).toBe("07:03");
  expect(clockOn("2026-01-05", new Date(2026, 0, 5, 7, 3))).toBe("07:03");
  expect(clockOn("2026-01-04", new Date(2026, 0, 5, 7, 3))).toBeUndefined();
  expect(timeOn("2026-01-04", new Date(2026, 0, 5, 7, 3))).toEqual({});
  const day = "2026-12-01";
  const entries: Doc<Data>[] = [
    { id: "late", updatedAt: 1, data: { day, kind: "water", ml: 250, time: "22:15" } },
    {
      id: "check",
      updatedAt: 2,
      data: { day, kind: "urine", time: "08:00", amount: "little", color: "dark" },
    },
    { id: "old", updatedAt: 3, data: { day, kind: "water", ml: 250 } },
    {
      id: "other",
      updatedAt: 4,
      data: { day: "2026-12-02", kind: "water", ml: 250, time: "01:00" },
    },
    { id: "noon", updatedAt: 5, data: { day, kind: "water", ml: 500, time: "12:30" } },
  ];
  expect(timeline(entries, day).map((d) => d.id)).toEqual(["old", "check", "noon", "late"]);
});

test("parseClock reads typed times and rejects impossible ones", () => {
  expect(["7:05", "07.05", " 0705 ", "705"].map(parseClock)).toEqual([
    "07:05",
    "07:05",
    "07:05",
    "07:05",
  ]);
  expect(parseClock("23:59")).toBe("23:59");
  expect(["11:08 PM", "12:00 am", "12:30pm", "7.05 a.m."].map(parseClock)).toEqual([
    "23:08",
    "00:00",
    "12:30",
    "07:05",
  ]);
  expect(
    ["24:00", "7:60", "7", "", "ab:cd", "12345", "13:00 PM", "0:30 AM"].map(parseClock),
  ).toEqual(Array(8).fill(undefined));
});

const bowel = (id: string, day: string, time: string): Doc<Data> => ({
  id,
  updatedAt: 1,
  data: { day, kind: "bowel", time, consistency: "normal" },
});

test("consistencyOf maps Bristol 1–2 to hard, 3–5 to normal, 6–7 to soft and bristolOf back; bowelsOn sorts a day by time", () => {
  expect(([1, 2, 3, 4, 5, 6, 7] as const).map(consistencyOf)).toEqual([
    "hard",
    "hard",
    "normal",
    "normal",
    "normal",
    "soft",
    "soft",
  ]);
  const only = { day: "2026-12-01", kind: "bowel", time: "08:00" } as const;
  expect(bristolOf({ ...only, consistency: "soft" })).toBe(6);
  expect(bristolOf({ ...only, consistency: "soft", bristol: 7 })).toBe(7);
  const day = "2026-12-01";
  const entries = [
    bowel("b", day, "19:00"),
    bowel("x", "2026-12-02", "06:00"),
    bowel("a", day, "07:30"),
  ];
  expect(bowelsOn(entries, day).map((d) => d.id)).toEqual(["a", "b"]);
});

const next = (d: string) => shiftDay(d, 1);

test("pickDay keeps a past or future day and follows today otherwise", () => {
  expect(pickDay(undefined, "2026-12-07", "2026-12-05")).toBe("2026-12-07");
  expect(pickDay("2026-12-07", next, "2026-12-05")).toBe("2026-12-08");
  expect(pickDay(undefined, (d) => shiftDay(d, 1), "2026-12-05")).toBe("2026-12-06");
  expect(pickDay("2026-12-06", (d) => shiftDay(d, -1), "2026-12-05")).toBeUndefined();
  expect(pickDay(undefined, "2026-12-01", "2026-12-05")).toBe("2026-12-01");
  expect(pickDay("2026-12-01", next, "2026-12-05")).toBe("2026-12-02");
  expect(pickDay("2026-12-04", next, "2026-12-05")).toBeUndefined();
  expect(pickDay("2026-12-05", next, "2026-12-06")).toBeUndefined();
  expect(pickDay(undefined, (d) => shiftDay(d, -1), "2026-12-05")).toBe("2026-12-04");
});

test("shiftDay crosses month, year and DST boundaries by calendar day", () => {
  expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  expect(shiftDay("2026-03-28", 2)).toBe("2026-03-30");
  expect(shiftDay("2026-10-25", 1)).toBe("2026-10-26");
});

test("weekOf runs Monday to Sunday", () => {
  expect(weekOf("2026-12-01")).toEqual([
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
    "2026-12-06",
  ]);
  expect(weekOf("2026-12-06")[0]).toBe("2026-11-30");
});

test("monthGrid is 6 weeks starting on the Monday on or before the 1st", () => {
  const grid = monthGrid("2026-12-17");
  expect(grid).toHaveLength(42);
  expect(grid[0]).toBe("2026-11-30");
  expect(grid[41]).toBe("2027-01-10");
  expect(monthGrid("2026-06-09")[0]).toBe("2026-06-01");
});

test("shiftMonth lands on the 1st of the target month from any day", () => {
  expect(shiftMonth("2026-11-30", -1)).toBe("2026-10-01");
  expect(shiftMonth("2027-01-31", 1)).toBe("2027-02-01");
  expect(shiftMonth("2026-12-15", 1)).toBe("2027-01-01");
});

const oats: Food = {
  name: "Oats",
  per100g: { kcal: 370, protein: 13, carbs: 59, fat: 7, fiber: 10 },
};
const milk: Food = { name: "Milk", per100g: { kcal: 64, protein: 3.4, carbs: 4.8, fat: 3.5 } };
const doc = (id: string, updatedAt: number, data: Data): Doc<Data> => ({ id, updatedAt, data });
const docs = [
  doc("a", 1, { day: "2026-12-01", kind: "food", meal: "breakfast", food: oats, grams: 50 }),
  doc("b", 2, { day: "2026-12-01", kind: "water", ml: 250 }),
  doc("c", 3, { day: "2026-12-01", kind: "food", meal: "breakfast", food: milk, grams: 200 }),
  doc("d", 4, { day: "2026-12-02", kind: "food", meal: "lunch", food: oats, grams: 80 }),
  doc("e", 5, {
    kind: "settings",
    theme: "auto",
    accent: "#000000",
    nutrients: [],
    units: metric,
    meals: [],
    urineCheck: false,
    checkinDay: 0,
  }),
];

test("onDay picks one kind of entry on one day; lastWaterMl is the latest drink; totals scale per 100 g to the logged grams and sum the extras foods have", () => {
  expect(onDay(docs, "2026-12-01", "food").map((d) => d.id)).toEqual(["a", "c"]);
  expect(waterMl(onDay(docs, "2026-12-01", "water"))).toBe(250);
  const bottle = doc("f", 6, { day: "2026-11-30", kind: "water", ml: 330 });
  expect(lastWaterMl([...docs, bottle])).toBe(330);
  expect(lastWaterMl([])).toBe(glassMl);
  expect(total(onDay(docs, "2026-12-01", "food"))).toEqual({
    kcal: 185 + 128,
    protein: 6.5 + 6.8,
    carbs: 29.5 + 9.6,
    fat: 3.5 + 7,
    fiber: 5,
  });
  expect(total([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
});

test("foodLog puts the most logged food first and shows at most 50; usual is the amount logged last", () => {
  expect(foodLog(docs).frequent).toEqual([oats, milk]);
  const more = [
    ...docs,
    doc("m1", 7, { day: "2026-12-03", kind: "food", meal: "lunch", food: milk, grams: 300 }),
    doc("m2", 8, { day: "2026-12-03", kind: "food", meal: "dinner", food: milk, grams: 150 }),
  ];
  const log = foodLog(more);
  expect(log.frequent).toEqual([milk, oats]);
  expect(log.usual(milk)).toBe(150);
  expect(log.usual({ ...oats, name: "OATS" })).toBe(80);
  expect(log.usual({ ...milk, name: "Rice" })).toBeUndefined();
  const many = Array.from({ length: 60 }, (_, i) =>
    doc(`n${i}`, 10 + i, {
      day: "2026-12-04",
      kind: "food",
      meal: "lunch",
      food: { ...milk, name: `Food ${i}` },
      grams: 1,
    }),
  );
  expect(foodLog(many).frequent).toHaveLength(50);
  expect(foodLog(many).recent()).toHaveLength(50);
});

test("foodLog.recent lists each logged food once, last logged first, filtered by name", () => {
  expect(foodLog(docs).recent()).toEqual([oats, milk]);
  expect(foodLog(docs).recent(" MIL")).toEqual([milk]);
  const branded = { ...oats, source: "off:1" };
  const more = [
    ...docs,
    doc("f", 6, { day: "2026-12-02", kind: "food", meal: "lunch", food: branded, grams: 1 }),
  ];
  expect(foodLog(more).recent()).toEqual([branded, oats, milk]);
  expect(foodLog(more).recent("1")).toEqual([branded]);
});

test("parseAmount reads a decimal comma or point and rejects blanks and negatives", () => {
  expect(parseAmount("1,5")).toBe(1.5);
  expect(parseAmount(" 120 ")).toBe(120);
  expect(parseAmount("0")).toBe(0);
  expect(parseAmount("")).toBeUndefined();
  expect(parseAmount("-1")).toBeUndefined();
  expect(parseAmount("abc")).toBeUndefined();
});

test("numberText keeps what is typed while it means the stored number", () => {
  expect(numberText("62.", "62")).toBe("62.");
  expect(numberText("8,", "8")).toBe("8,");
  expect(numberText("", "")).toBe("");
  expect(numberText("62", "70")).toBe("70");
  expect(numberText("", "70")).toBe("70");
});

test("parseFood needs a name, reads blank macros as 0, leaves blank extras out, energy in the chosen unit and rejects text that is no amount", () => {
  expect(parseFood(" Tea ", { kcal: "1,5", protein: "", carbs: "0.3", fat: "" }, metric)).toEqual({
    name: "Tea",
    per100g: { kcal: 1.5, protein: 0, carbs: 0.3, fat: 0 },
  });
  const kJ = { ...metric, energy: "kJ" } as const;
  expect(
    parseFood("Tea", { kcal: "418.4", protein: "", carbs: "", fat: "" }, kJ)?.per100g.kcal,
  ).toBeCloseTo(100);
  expect(parseFood(" ", { kcal: "1", protein: "", carbs: "", fat: "" }, metric)).toBeUndefined();
  expect(parseFood("Tea", { kcal: "x", protein: "", carbs: "", fat: "" }, metric)).toBeUndefined();
  expect(
    parseFood("Tea", { kcal: "", protein: "", carbs: "", fat: "" }, metric, "40084107"),
  ).toEqual({
    name: "Tea",
    per100g: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    source: "barcode:40084107",
  });
  expect(
    parseFood(
      "Tea",
      { kcal: "1", protein: "", carbs: "", fat: "", fiber: "0,5", iron: " " },
      metric,
    )?.per100g,
  ).toEqual({ kcal: 1, protein: 0, carbs: 0, fat: 0, fiber: 0.5 });
  expect(
    parseFood("Tea", { kcal: "1", protein: "", carbs: "", fat: "", iron: "x" }, metric),
  ).toBeUndefined();
});

test("foodInput fills the new-food form so parseFood gives the same food back, energy in the chosen unit", () => {
  const food = {
    name: "Oats",
    per100g: { kcal: 372, protein: 13.5, carbs: 58.7, fat: 7, fiber: 10 },
  };
  expect(foodInput(food, metric)).toEqual({
    kcal: "372",
    protein: "13.5",
    carbs: "58.7",
    fat: "7",
    fiber: "10",
  });
  const kj = { ...metric, energy: "kJ" } as const;
  expect(parseFood(food.name, foodInput(food, kj), kj)?.per100g.kcal).toBeCloseTo(372, 1);
  expect(parseFood(food.name, foodInput(food, metric), metric)).toEqual(food);
});

test("dayTitle names today, yesterday and tomorrow, other days by short weekday and date", () => {
  const today = "2026-12-06";
  expect(["2026-12-05", today, "2026-12-07"].map((d) => dayTitle("de", d, today))).toEqual([
    "Gestern",
    "Heute",
    "Morgen",
  ]);
  expect(dayTitle("de", "2026-12-08", today)).toBe("Di 8.12.");
  expect(dayTitle("de", "2026-12-12", today)).toBe("Sa 12.12.");
  expect(dayTitle("en", "2026-12-08", today)).toBe("Tue 12/8");
  expect(dayTitle("en", "2026-12-07", today)).toBe("Tomorrow");
});
