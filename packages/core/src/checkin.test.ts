import { expect, test } from "vite-plus/test";
import { checkinId, dueDay, pendingCheckin, scaleHistory, type CheckIn } from "./checkin.ts";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";

test("dueDay is the latest check-in weekday whose evening has begun", () => {
  expect(dueDay(new Date(2026, 11, 6, 18, 0), 0)).toBe("2026-12-06");
  expect(dueDay(new Date(2026, 11, 6, 9, 0), 0)).toBe("2026-11-29");
  expect(dueDay(new Date(2026, 11, 9, 9, 0), 0)).toBe("2026-12-06");
  expect(dueDay(new Date(2026, 11, 9, 9, 0), 3)).toBe("2026-12-02");
  expect(dueDay(new Date(2026, 11, 9, 17, 0), 3)).toBe("2026-12-09");
});

const checkin = (day: string, status: CheckIn["status"], energy?: number): Doc<Data> => ({
  id: checkinId(day),
  updatedAt: 1,
  data: { kind: "checkin", day, status, scales: { energy }, plan: {} },
});

test("pendingCheckin offers the due check-in until it is done or skipped", () => {
  const sunday = new Date(2026, 11, 6, 19, 0);
  expect(pendingCheckin([], sunday, 0)).toBe("2026-12-06");
  expect(pendingCheckin([checkin("2026-12-06", "open", 5)], sunday, 0)).toBe("2026-12-06");
  expect(pendingCheckin([checkin("2026-12-06", "done")], sunday, 0)).toBeUndefined();
  expect(pendingCheckin([checkin("2026-12-06", "skipped")], sunday, 0)).toBeUndefined();
});

test("scaleHistory lists done check-ins in order, scaled 1–10 to 0–1", () => {
  const docs = [
    checkin("2026-12-06", "done", 8),
    checkin("2026-11-22", "done", 1),
    checkin("2026-11-29", "skipped", 9),
    checkin("2026-11-15", "done"),
  ];
  expect(scaleHistory(docs, "energy")).toEqual([
    { day: "2026-11-22", value: 1, x: 0, y: 0 },
    { day: "2026-12-06", value: 8, x: 1, y: 7 / 9 },
  ]);
});
