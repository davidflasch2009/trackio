import { expect, test } from "vite-plus/test";
import { challengesOn, toggledDay, type Challenge } from "./challenges.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";

const nnn = (status: Challenge["status"], kept: string[] = []): Doc<Data> => ({
  id: "challenge:nnn:2026",
  updatedAt: 1,
  data: { kind: "challenge", event: "nnn", year: 2026, status, kept },
});

test("events show from 30 days before they start until they end", () => {
  expect(challengesOn([], "2026-08-15").map((c) => c.event)).toEqual([]);
  expect(challengesOn([], "2026-09-10").map((c) => c.event)).toEqual(["winterArc"]);
  expect(challengesOn([], "2026-11-10").map((c) => c.event)).toEqual(["nnn", "winterArc"]);
  expect(challengesOn([], "2026-12-10").map((c) => c.event)).toEqual(["winterArc"]);
  expect(challengesOn([], "2026-01-31").map((c) => c.event)).toEqual(["veganuary"]);
});

test("a joined challenge counts the day, days left, kept days and the streak", () => {
  const kept = ["2026-11-01", "2026-11-03", "2026-11-04", "2026-11-05"];
  const [today] = challengesOn([nnn("joined", kept)], "2026-11-05");
  expect(today).toMatchObject({
    event: "nnn",
    status: "joined",
    day: 5,
    total: 30,
    left: 25,
    done: 4,
    keptToday: true,
    streak: 3,
  });
  expect(challengesOn([nnn("joined", kept)], "2026-11-06")[0]).toMatchObject({
    keptToday: false,
    streak: 3,
  });
  expect(challengesOn([nnn("joined")], "2026-10-20")[0]).toMatchObject({
    day: 0,
    startsIn: 12,
    left: 29,
  });
});

test("toggledDay adds a day in order or removes it", () => {
  expect(toggledDay(["2026-11-02"], "2026-11-01")).toEqual(["2026-11-01", "2026-11-02"]);
  expect(toggledDay(["2026-11-02"], "2026-11-02")).toEqual([]);
});
