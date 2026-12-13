import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { isOverdue, todoIcs, todoNotices, todosOf } from "./todos.ts";

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({ id, updatedAt, data });

test("todosOf splits open and done items and orders open by due date and time", () => {
  const docs: Doc<Data>[] = [
    doc("todo:1", { kind: "todo", title: "No date", category: "general" }),
    doc("todo:2", {
      kind: "todo",
      title: "Blood test",
      category: "blood",
      due: "2026-12-15",
      time: "08:30",
    }),
    doc("todo:3", { kind: "todo", title: "Refill D3", category: "supplement", due: "2026-12-14" }),
    doc("todo:4", {
      kind: "todo",
      title: "Done checkup",
      category: "health",
      due: "2026-12-10",
      doneAt: 100,
    }),
  ];
  const { open, done } = todosOf(docs);
  expect(open.map((d) => d.id)).toEqual(["todo:3", "todo:2", "todo:1"]);
  expect(done.map((d) => d.id)).toEqual(["todo:4"]);
  expect(isOverdue(open[0]!.data, "2026-12-15")).toBe(true);
  expect(isOverdue(open[1]!.data, "2026-12-15")).toBe(false);
});

test("todoNotices schedules future reminders for dated open todos", () => {
  const now = new Date("2026-12-13T10:00:00").getTime();
  const docs: Doc<Data>[] = [
    doc("todo:past", {
      kind: "todo",
      title: "Past",
      category: "general",
      due: "2026-12-13",
      time: "09:00",
    }),
    doc("todo:future", {
      kind: "todo",
      title: "Doctor",
      category: "health",
      due: "2026-12-14",
      time: "14:30",
    }),
    doc("todo:allday", { kind: "todo", title: "Blood test", category: "blood", due: "2026-12-15" }),
  ];
  const notices = todoNotices(docs, now, "Reminder");
  expect(notices.map((n) => n.id)).toEqual([
    "trackio-todo-todo:future",
    "trackio-todo-todo:allday",
  ]);
  expect(notices[0]?.at).toBe(new Date("2026-12-14T14:30:00").getTime());
  expect(notices[1]?.at).toBe(new Date("2026-12-15T09:00:00").getTime());
});

test("todoIcs generates valid VEVENT for timed and all-day appointments", () => {
  expect(todoIcs("todo:0", { kind: "todo", title: "Undated", category: "general" })).toBeNull();
  const timed = todoIcs("todo:1", {
    kind: "todo",
    title: "Blood test, fasting",
    category: "blood",
    due: "2026-12-20",
    time: "08:15",
  });
  expect(timed).toContain("SUMMARY:Blood test\\, fasting");
  expect(timed).toContain("DTSTART:20261220T081500");
  expect(timed).toContain("DTEND:20261220T084500");

  const allDay = todoIcs("todo:2", {
    kind: "todo",
    title: "Refill magnesium",
    category: "supplement",
    due: "2026-12-22",
  });
  expect(allDay).toContain("DTSTART;VALUE=DATE:20261222");
});
