import { expect, test } from "vite-plus/test";
import { dayOf, monthGrid, shiftDay, shiftMonth, weekOf } from "./diary.ts";

test("dayOf uses the local calendar day, zero-padded", () => {
  expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  expect(dayOf(new Date(2026, 11, 31, 0, 0))).toBe("2026-12-31");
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
