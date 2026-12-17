import { toJson, type Files } from "./backup.ts";
import { dayOf, shiftDay, type Data } from "./diary.ts";
import { profileOf, type aims } from "./goals.ts";
import type { Key } from "./i18n.ts";
import type { Doc } from "./store.ts";

export const exportGroups = [
  "food",
  "alcohol",
  "weight",
  "health",
  "digestion",
  "supplements",
  "workouts",
  "blood",
  "checkins",
  "journal",
  "notes",
  "coach",
  "recipes",
  "profile",
] as const;
export type ExportGroup = (typeof exportGroups)[number];

const groupOf: Record<Data["kind"], ExportGroup> = {
  food: "food",
  water: "food",
  leftover: "food",
  drink: "alcohol",
  weight: "weight",
  photo: "weight",
  health: "health",
  bowel: "digestion",
  urine: "digestion",
  supplement: "supplements",
  intake: "supplements",
  workout: "workouts",
  exercise: "workouts",
  workoutTemplate: "workouts",
  workoutPlan: "workouts",
  blood: "blood",
  checkin: "checkins",
  challenge: "checkins",
  habit: "checkins",
  habitDay: "checkins",
  screentime: "health",
  todo: "checkins",
  note: "notes",
  journal: "journal",
  weather: "health",
  message: "coach",
  memory: "coach",
  session: "coach",
  recipe: "recipes",
  product: "recipes",
  profile: "profile",
  override: "profile",
  settings: "profile",
  sharing: "profile",
};

export const periods = ["days", "months", "years"] as const;
export const formats = ["md", "json", "csv"] as const;
export type ExportFormat = (typeof formats)[number];

const dayOfData = (data: Data) =>
  "day" in data
    ? data.day
    : data.kind === "message"
      ? dayOf(new Date(data.at))
      : data.kind === "override"
        ? data.from
        : data.kind === "leftover"
          ? data.createdDay
          : data.kind === "todo"
            ? data.due
            : undefined;

export const since = (today: string, count: number, period: (typeof periods)[number]) => {
  if (period === "days") return shiftDay(today, 1 - count);
  const [year = 0, month = 1, day = 1] = today.split("-").map(Number);
  const first = new Date(year, month - 1 - (period === "months" ? count : count * 12), 1);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(day, length));
  return shiftDay(dayOf(first), 1);
};

export const phaseStart = (docs: Doc<Data>[], aim: (typeof aims)[number]) => {
  const profile = profileOf(docs);
  const phases = profile.phases ?? [{ aim: profile.aim }];
  const phase = [...phases].reverse().find((recorded) => recorded.aim === aim);
  if (!phase) return undefined;
  return (
    phase.from ??
    docs
      .map(({ data }) => dayOfData(data))
      .filter((day) => day !== undefined)
      .sort()[0]
  );
};

export type Span = { from?: string | undefined; to?: string | undefined };

export const exportRange = (
  docs: Doc<Data>[],
  today: string,
  choice: {
    range: "all" | "last" | "since";
    count: number;
    period: (typeof periods)[number];
    aim: (typeof aims)[number];
  },
): Span =>
  choice.range === "all"
    ? {}
    : {
        from:
          choice.range === "last"
            ? since(today, Math.max(1, Math.round(choice.count) || 1), choice.period)
            : phaseStart(docs, choice.aim),
        to: today,
      };

export const exportOf = (docs: Doc<Data>[], chosen: readonly ExportGroup[], { from, to }: Span) =>
  chosen.map((group) => ({
    group,
    docs: docs
      .filter(({ data }) => groupOf[data.kind] === group)
      .filter(({ data }) => {
        const day = dayOfData(data);
        return !day || ((!from || day >= from) && (!to || day <= to));
      })
      .sort((a, b) => (dayOfData(a.data) ?? "").localeCompare(dayOfData(b.data) ?? "")),
  }));

type Exported = ReturnType<typeof exportOf>;

export const localFiles = (docs: Doc<Data>[], options?: { journalMedia?: boolean }) =>
  docs.flatMap(({ id, data }) =>
    data.kind === "photo"
      ? [{ id, mime: "image/jpeg" }]
      : data.kind === "journal" && options?.journalMedia !== false
        ? (data.media ?? []).map(({ id: file, mime }) => ({ id: file, mime }))
        : [],
  );

const text = (key: string, item: unknown): string =>
  key === "food" && typeof item === "object" && item !== null && "name" in item
    ? String(item.name)
    : typeof item === "string"
      ? item
      : JSON.stringify(item);

const markdown = (value: string) =>
  value.replace(/\s*[\r\n]+\s*/g, " ").replace(/[\\`*_[\]#<>|~]/g, "\\$&");

const fieldsOf = (data: Data) =>
  Object.entries(data).filter(
    ([key, item]) => key !== "kind" && key !== "day" && item !== undefined,
  );

const line = (data: Data) => {
  const day = dayOfData(data);
  const fields = fieldsOf(data)
    .map(([key, item]) => `${key}: ${markdown(text(key, item))}`)
    .join(", ");
  return `- ${day ? `**${day}** · ` : ""}${data.kind} · ${fields}`;
};

const toMarkdown = (exported: Exported, { from, to }: Span, say: (key: Key) => string) =>
  [
    `# ${say("export.title")}`,
    `${from ?? "…"} – ${to ?? "…"}`,
    ...exported.map(
      ({ group, docs }) =>
        `## ${say(`export.group.${group}`)}\n\n${docs.length ? docs.map(({ data }) => line(data)).join("\n") : "–"}`,
    ),
  ].join("\n\n") + "\n";

const cell = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

const csvValue = (data: Data, key: string) => {
  if (key === "day") return dayOfData(data) ?? "";
  if (key === "kind") return data.kind;
  const item = fieldsOf(data).find(([field]) => field === key)?.[1];
  return item === undefined ? "" : text(key, item);
};

const toCsv = (exported: Exported) => {
  const rows = exported.flatMap(({ docs }) => docs.map(({ data }) => data));
  const columns = [
    "day",
    "kind",
    ...new Set(rows.flatMap((data) => fieldsOf(data).map(([key]) => key))),
  ];
  return (
    [columns, ...rows.map((data) => columns.map((key) => csvValue(data, key)))]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
};

const types = {
  md: { mimeType: "text/markdown", UTI: "net.daringfireball.markdown" },
  json: { mimeType: "application/json", UTI: "public.json" },
  csv: { mimeType: "text/csv", UTI: "public.comma-separated-values-text" },
} as const;

export const exportFile = (
  exported: Exported,
  format: ExportFormat,
  span: Span,
  today: string,
  say: (key: Key) => string,
  files: Files = {},
) => ({
  name: `trackio-export-${today}.${format}`,
  ...types[format],
  text:
    format === "json"
      ? toJson(
          exported.flatMap(({ docs }) => docs),
          files,
        )
      : format === "csv"
        ? toCsv(exported)
        : toMarkdown(exported, span, say),
});
