import { dayOf, shiftDay, type Data } from "./diary.ts";
import { profileOf, type aims } from "./goals.ts";
import type { Key } from "./i18n.ts";
import type { Doc } from "./store.ts";

export const exportGroups = {
  food: ["food", "water"],
  weight: ["weight"],
  health: ["health"],
  digestion: ["bowel", "urine"],
  supplements: ["supplement", "intake"],
  blood: ["blood"],
  checkins: ["checkin"],
  notes: ["note"],
  coach: ["message"],
  recipes: ["recipe", "product"],
  profile: ["profile", "override", "settings"],
} as const satisfies Record<string, Data["kind"][]>;
export type ExportGroup = keyof typeof exportGroups;
export const groups = Object.keys(exportGroups).filter(
  (group): group is ExportGroup => group in exportGroups,
);
export const periods = ["days", "months", "years"] as const;
export const formats = ["md", "json"] as const;

const dayOfData = (data: Data) =>
  "day" in data
    ? data.day
    : data.kind === "message"
      ? dayOf(new Date(data.at))
      : data.kind === "override"
        ? data.from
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
  const recorded = [...(profile.phases ?? [])].reverse().find((phase) => phase.aim === aim)?.from;
  if (recorded || profile.aim !== aim) return recorded;
  return docs
    .map(({ data }) => dayOfData(data))
    .filter((day) => day !== undefined)
    .sort()[0];
};

export const exportOf = (
  docs: Doc<Data>[],
  chosen: ExportGroup[],
  from: string | undefined,
  to: string,
) =>
  chosen.map((group) => {
    const kinds: readonly Data["kind"][] = exportGroups[group];
    return {
      group,
      entries: docs
        .map(({ data }) => data)
        .filter((data) => kinds.includes(data.kind))
        .filter((data) => {
          const day = dayOfData(data);
          return !day || ((!from || day >= from) && day <= to);
        })
        .sort((a, b) => (dayOfData(a) ?? "").localeCompare(dayOfData(b) ?? "")),
    };
  });

type Exported = ReturnType<typeof exportOf>;

export const exportJson = (exported: Exported, from: string | undefined, to: string, now: Date) =>
  JSON.stringify(
    {
      app: "Trackio",
      exported_at: now.toISOString(),
      from: from ?? null,
      to,
      ...Object.fromEntries(exported.map(({ group, entries }) => [group, entries])),
    },
    null,
    2,
  );

const value = (key: string, item: unknown): string =>
  key === "food" && typeof item === "object" && item !== null && "name" in item
    ? String(item.name)
    : typeof item === "string"
      ? item
      : JSON.stringify(item);

const line = (data: Data) => {
  const day = dayOfData(data);
  const fields = Object.entries(data)
    .filter(([key, item]) => key !== "kind" && key !== "day" && item !== undefined)
    .map(([key, item]) => `${key}: ${value(key, item)}`)
    .join(", ");
  return `- ${day ? `**${day}** · ` : ""}${data.kind} · ${fields}`;
};

export const exportMarkdown = (
  exported: Exported,
  from: string | undefined,
  to: string,
  say: (key: Key) => string,
) =>
  [
    `# ${say("export.title")}`,
    `${from ?? "…"} – ${to}`,
    ...exported.map(
      ({ group, entries }) =>
        `## ${say(`export.group.${group}`)}\n\n${entries.length ? entries.map(line).join("\n") : "–"}`,
    ),
  ].join("\n\n") + "\n";
