import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { withBirthday, type Profile } from "./goals.ts";
import { translator } from "./i18n.ts";
import {
  dayOnEarth,
  dayStory,
  editedLate,
  journalId,
  journalLine,
  mediaKindOf,
  withMedia,
  withoutMedia,
  parseBirthday,
  yearAgo,
  type Journal,
} from "./journal.ts";
import { localFiles } from "./export.ts";
import type { Doc } from "./store.ts";

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({ id, updatedAt, data });
const profile: Profile = { kind: "profile", activity: "light", aim: "keep", targets: {} };

test("the day of birth is day 1 on Earth", () => {
  expect(dayOnEarth("1996-06-05", "1996-06-05")).toBe(1);
  expect(dayOnEarth("1996-06-05", "1996-06-06")).toBe(2);
  expect(dayOnEarth("1996-06-05", "2026-10-30")).toBe(11105);
  expect(dayOnEarth("1996-06-05", "1996-06-04")).toBeUndefined();
  expect(dayOnEarth(undefined, "2026-10-30")).toBeUndefined();
});

test("a birthday is a real date before today, typed the German, US or ISO way", () => {
  const today = "2026-12-13";
  expect(parseBirthday("5.6.1996", today)).toBe("1996-06-05");
  expect(parseBirthday("6/5/1996", today)).toBe("1996-06-05");
  expect(parseBirthday("1996-06-05", today)).toBe("1996-06-05");
  expect(parseBirthday("31.2.1996", today)).toBeUndefined();
  expect(parseBirthday("1.1.2027", today)).toBeUndefined();
  expect(parseBirthday("1996", today)).toBeUndefined();
  expect(withBirthday(profile, "1996-06-05")).toMatchObject({ birthday: "1996-06-05", born: 1996 });
});

const entry = (at: Date): Doc<Journal> => ({
  id: journalId("2026-12-01"),
  updatedAt: at.getTime(),
  data: { kind: "journal", day: "2026-12-01", text: "Snow" },
});

test("an entry changed more than a week after its day is marked, earlier changes are not", () => {
  expect(editedLate(entry(new Date(2026, 10, 30, 9)))).toBeUndefined();
  expect(editedLate(entry(new Date(2026, 11, 1, 23)))).toBeUndefined();
  expect(editedLate(entry(new Date(2026, 11, 8, 23, 59)))).toBeUndefined();
  const late = new Date(2026, 11, 9, 0, 1);
  expect(editedLate(entry(late))).toBe(late.getTime());
  expect(editedLate(undefined)).toBeUndefined();
});

test("a year ago keeps the date, 29 February falls back to the 28th", () => {
  expect(yearAgo("2026-12-13")).toBe("2025-12-13");
  expect(yearAgo("2028-02-29")).toBe("2027-02-28");
});

test("the story of a day comes from what was tracked, in order", () => {
  const t = translator("en");
  const day = "2026-12-13";
  const docs = [
    doc("profile", withBirthday(profile, "1996-06-05")),
    doc("health:2026-12-13", { kind: "health", day, bed: "23:00", wake: "06:43", steps: 8412 }),
    doc("health:2026-12-14", { kind: "health", day: "2026-12-14", bed: "22:50" }),
    doc("w", { kind: "weight", day, kg: 72.1, time: "07:20" }),
    doc("b", { kind: "bowel", day, time: "08:05", consistency: "normal" }),
    doc("d", {
      kind: "drink",
      day,
      time: "20:15",
      drinkType: "wine",
      name: "Wine",
      volumeMl: 200,
      abv: 12,
    }),
    doc("f", {
      kind: "food",
      day,
      meal: "breakfast",
      grams: 100,
      food: { name: "Oats", per100g: { kcal: 370, protein: 13, carbs: 59, fat: 7 } },
    }),
    doc("d2", { kind: "drink", day, drinkType: "spirits", name: "Grappa", volumeMl: 40, abv: 40 }),
    doc("water", { kind: "water", day, ml: 500 }),
    doc("weather:2026-12-13", {
      kind: "weather",
      day,
      location: "Vienna, Austria",
      highC: 1.3,
      lowC: -3,
      precipitationMm: 4,
      condition: "snow",
    }),
    doc("other", { kind: "weight", day: "2026-12-12", kg: 73, time: "07:00" }),
  ];
  const story = dayStory(t, "en", docs, day);
  expect(story.moments.map((m) => [m.time, m.text])).toEqual([
    ["06:43", "Woke up"],
    ["07:20", "Weighed 72.1 kg"],
    ["08:05", "Digestion"],
    ["20:15", "Wine"],
    [undefined, "Grappa"],
    ["22:50", "Went to bed"],
  ]);
  expect(story.moments.find((m) => m.text === "Wine")).toMatchObject({
    detail: "0.2 l · 12 %",
    panel: "alcohol",
  });
  expect(story.meals).toEqual([
    { text: "Breakfast", detail: "Oats · 370 kcal", panel: { meal: "breakfast", step: "list" } },
  ]);
  expect(story.facts.map((f) => f.text)).toEqual(["0.5 l", "8,412 steps"]);
});

test("an empty day has no story", () => {
  const story = dayStory(translator("de"), "de", [], "2026-12-13");
  expect(story).toEqual({ opening: "Ein neuer Sonntag.", moments: [], meals: [], facts: [] });
});

test("the journal line shows mood, day, wake time and the first line written", () => {
  const t = translator("de");
  const day = "2026-12-13";
  expect(journalLine(t, [], day)).toBe("Schreib über deinen Tag");
  const docs = [
    doc("profile", withBirthday(profile, "1996-06-05")),
    doc("health:2026-12-13", { kind: "health", day, wake: "06:43" }),
    doc(journalId(day), { kind: "journal", day, mood: 4, text: "Schnee!\nDann Tee." }),
  ];
  expect(journalLine(t, docs, day)).toBe("🙂 · Tag 11.149 · aufgewacht 06:43 · Schnee!");
});

const tracked = (day: string): Doc<Data>[] => [
  doc(`health:${day}`, { kind: "health", day, bed: "23:00", wake: "06:43" }),
  doc(`weather:${day}`, {
    kind: "weather",
    day,
    location: "Vienna, Austria",
    highC: 1.3,
    lowC: -3,
    precipitationMm: 4,
    condition: "snow",
  }),
];

test("the opening changes from day to day but keeps the wake time, sleep and weather", () => {
  const t = translator("en");
  const days = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
  const docs = [doc("profile", withBirthday(profile, "1996-06-05")), ...days.flatMap(tracked)];
  const openings = days.map((day) => dayStory(t, "en", docs, day).opening);
  expect(days.map((day) => dayStory(t, "en", docs, day).opening)).toEqual(openings);
  expect(new Set(openings.map((o) => o.split(".")[0])).size).toBeGreaterThanOrEqual(6);
  for (const opening of openings) {
    expect(opening).toMatch(/06:43/);
    expect(opening).toMatch(/7 h 43/);
    expect(opening).toMatch(/Snow/);
  }
  expect(openings.some((o) => o.includes("11,1"))).toBe(true);
  expect(openings.some((o) => !o.includes("11,1"))).toBe(true);
});

test("a round day on Earth gets its own opening", () => {
  const docs = [doc("profile", withBirthday(profile, "1996-06-05")), ...tracked("2026-07-17")];
  expect(dayStory(translator("en"), "en", docs, "2026-07-17").opening).toMatch(
    /^Day 11,000 on Earth – a round one! I woke up at 06:43/,
  );
});

test("media are added to and removed from an withBoth, the files are listed for export", () => {
  const photo = { id: "media:a", kind: "image", mime: "image/jpeg", at: 1 } as const;
  const voice = { id: "media:b", kind: "audio", mime: "audio/mp4", at: 2, seconds: 12 } as const;
  const withBoth = withMedia(withMedia(undefined, "2026-12-13", photo), "2026-12-13", voice);
  expect(withBoth).toEqual({ kind: "journal", day: "2026-12-13", media: [photo, voice] });
  expect(withoutMedia(withoutMedia(withBoth, "media:a"), "media:b")).toEqual({
    kind: "journal",
    day: "2026-12-13",
    media: undefined,
  });
  expect(
    localFiles([
      doc(journalId("2026-12-13"), withBoth),
      doc("photo:x", { kind: "photo", day: "2026-12-13", angle: "front" }),
      doc("w", { kind: "water", day: "2026-12-13", ml: 250 }),
    ]),
  ).toEqual([
    { id: "media:a", mime: "image/jpeg" },
    { id: "media:b", mime: "audio/mp4" },
    { id: "photo:x", mime: "image/jpeg" },
  ]);
  expect([mediaKindOf("video/quicktime"), mediaKindOf("application/pdf")]).toEqual([
    "video",
    undefined,
  ]);
});
