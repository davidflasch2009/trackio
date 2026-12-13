import type { Data } from "./diary.ts";
import type { Scheduled } from "./notify.ts";
import type { Doc } from "./store.ts";

export const todoCategories = ["health", "blood", "supplement", "workout", "general"] as const;
export type TodoCategory = (typeof todoCategories)[number];

export type Todo = {
  kind: "todo";
  title: string;
  category: TodoCategory;
  due?: string | undefined;
  time?: string | undefined;
  doneAt?: number | undefined;
  note?: string | undefined;
};

export const isTodoCategory = (value: unknown): value is TodoCategory =>
  todoCategories.some((c) => c === value);

export const todosOf = (docs: Doc<Data>[]) => {
  const list = docs.filter((doc): doc is Doc<Todo> => doc.data.kind === "todo");
  const open = list
    .filter((doc) => doc.data.doneAt === undefined)
    .sort((a, b) => {
      const ad = a.data.due ?? "9999-99-99";
      const bd = b.data.due ?? "9999-99-99";
      return (
        ad.localeCompare(bd) ||
        (a.data.time ?? "99:99").localeCompare(b.data.time ?? "99:99") ||
        a.updatedAt - b.updatedAt
      );
    });
  const done = list
    .filter((doc) => doc.data.doneAt !== undefined)
    .sort((a, b) => (b.data.doneAt ?? 0) - (a.data.doneAt ?? 0));
  return { open, done };
};

export const isOverdue = (todo: Todo, today: string) =>
  todo.doneAt === undefined && todo.due !== undefined && todo.due < today;

export const todoNotices = (
  docs: Doc<Data>[],
  nowMs: number,
  title: string,
  limit = 16,
): Scheduled[] => {
  const { open } = todosOf(docs);
  const notices: Scheduled[] = [];
  for (const { id, data } of open) {
    if (!data.due) continue;
    const clock = data.time ?? "09:00";
    const at = new Date(`${data.due}T${clock}:00`).getTime();
    if (!Number.isFinite(at) || at <= nowMs) continue;
    notices.push({ id: `trackio-todo-${id}`, at, title, body: data.title });
    if (notices.length >= limit) break;
  }
  return notices;
};

const icsEscape = (text: string) =>
  text
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");

const compactDate = (day: string) => day.replaceAll("-", "");

const icsDateTime = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;

export const todoIcs = (id: string, todo: Todo) => {
  if (!todo.due) return null;
  const uid = `${id.replace(/[^a-zA-Z0-9_-]/g, "_")}@trackio`;
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Trackio//Todos//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `SUMMARY:${icsEscape(todo.title)}`,
  ];
  if (todo.time) {
    const start = new Date(`${todo.due}T${todo.time}:00`);
    const end = new Date(start.getTime() + 30 * 60_000);
    lines.push(`DTSTART:${icsDateTime(start)}`, `DTEND:${icsDateTime(end)}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compactDate(todo.due)}`);
  }
  if (todo.note) lines.push(`DESCRIPTION:${icsEscape(todo.note)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
};
