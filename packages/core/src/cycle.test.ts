import { expect, test } from "vite-plus/test";
import { cycleOn, periodStarts, type Flow } from "./cycle.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { settingsOf } from "./settings.ts";
import { summary } from "./summary.ts";

const bleed = (day: string, flow: Flow = "medium"): Doc<Data> => ({
  id: `health:${day}`,
  updatedAt: 1,
  data: { kind: "health", day, flow },
});

test("a period starts after 2 days without bleeding; spotting and a 1-day gap do not start one", () => {
  const docs = [
    bleed("2026-10-01"),
    bleed("2026-10-02"),
    bleed("2026-10-04"),
    bleed("2026-10-20", "spotting"),
    bleed("2026-10-30"),
    bleed("2026-10-31"),
  ];
  expect(periodStarts(docs)).toEqual(["2026-10-01", "2026-10-30"]);
});

test("cycleOn averages past cycles, places the day in its phase and predicts the next period", () => {
  const docs = [bleed("2026-09-01"), bleed("2026-10-01"), bleed("2026-10-31")];
  expect(cycleOn(docs, "2026-08-31")).toBeUndefined();
  const day3 = cycleOn(docs, "2026-11-02")!;
  expect(day3).toMatchObject({
    start: "2026-10-31",
    day: 3,
    length: 30,
    estimated: false,
    phase: "menstrual",
  });
  expect(day3.next).toBe("2026-11-30");
  expect(cycleOn(docs, "2026-11-10")!.phase).toBe("follicular");
  expect(cycleOn(docs, "2026-11-15")!.phase).toBe("ovulation");
  expect(cycleOn(docs, "2026-11-25")).toMatchObject({ phase: "luteal", inDays: 5 });
  expect(cycleOn([bleed("2026-11-01")], "2026-11-01")).toMatchObject({
    length: 28,
    estimated: true,
  });
});

test("the coach sees the cycle only after the user turns sharing on", () => {
  const docs = [bleed("2026-11-01")];
  const now = new Date("2026-11-03T12:00");
  expect(summary(docs, "2026-11-03", now).today_context).not.toHaveProperty("cycle");
  const shared: Doc<Data> = {
    id: "settings",
    updatedAt: 1,
    data: { ...settingsOf([]), cycleCoach: true },
  };
  expect(summary([...docs, shared], "2026-11-03", now).today_context).toMatchObject({
    cycle: { day: 3, phase: "menstrual", next_period: "2026-11-29" },
  });
});
