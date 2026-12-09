import { expect, test } from "vite-plus/test";
import { AccountError, type Chat } from "./account.ts";
import {
  actionText,
  coachChat,
  createCoach,
  entryOf,
  messagesOf,
  parseReply,
  sessionsOf,
  type Message,
} from "./coach.ts";
import { goalsOf, overridesFrom } from "./goals.ts";
import { settingsOf } from "./settings.ts";
import { dayOf, type Data } from "./diary.ts";
import { uniqueFoods } from "./food.ts";
import { openLeftovers } from "./leftovers.ts";
import { createStore, type Doc } from "./store.ts";
import { activePlanOf, templatesOf } from "./workouts.ts";

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({ id, updatedAt, data });
const message = (id: string, data: Omit<Message, "kind">) => doc(id, { kind: "message", ...data });
const yogurt = {
  type: "food",
  meal: "dinner",
  name: "Yogurt",
  grams: 250,
  kcal: 210,
  protein: 20,
  carbs: 25,
  fat: 3,
} as const;

test("a reply loses its action line and keeps only valid proposals", () => {
  const reply = `Have a yogurt.\n<actions>[${JSON.stringify(yogurt)},{"type":"water","ml":500},{"type":"water","ml":-1},{"type":"food","name":"x"}]</actions>`;
  expect(parseReply(reply, [])).toEqual({
    text: "Have a yogurt.",
    actions: [yogurt, { type: "water", ml: 500 }],
  });
});

test("a reply without a closing tag, in a code fence or with broken json still reads", () => {
  expect(parseReply(`Ok.\n<actions>[{"type":"water","ml":250}]`, [])).toEqual({
    text: "Ok.",
    actions: [{ type: "water", ml: 250 }],
  });
  expect(parseReply('Ok.\n```json\n[{"type":"water","ml":250}]\n```', [])).toEqual({
    text: "Ok.",
    actions: [{ type: "water", ml: 250 }],
  });
  expect(parseReply("Ok.\n<actions>[{type: water}]</actions>", [])).toEqual({ text: "Ok." });
  expect(parseReply('Ok.\n\n{"type":"water","ml":250}\n', [])).toEqual({
    text: "Ok.",
    actions: [{ type: "water", ml: 250 }],
  });
  expect(parseReply('Ok.\n[{"type":"water","ml":250}]', [])).toEqual({
    text: "Ok.",
    actions: [{ type: "water", ml: 250 }],
  });
  expect(parseReply('Use {"type": "x"} as a word.', [])).toEqual({
    text: 'Use {"type": "x"} as a word.',
  });
  expect(parseReply("Just text.", [])).toEqual({ text: "Just text." });
});

test("a food proposal for an unknown meal goes to the last meal", () => {
  const reply = `<actions>${JSON.stringify({ ...yogurt, meal: "brunch" })}</actions>`;
  expect(parseReply(reply, []).actions).toEqual([{ ...yogurt, meal: "snacks" }]);
});

test("a confirmed proposal becomes a diary entry for the whole portion", () => {
  const now = new Date(2026, 11, 5, 18, 30);
  expect(entryOf(yogurt, now)).toEqual({
    day: "2026-12-05",
    kind: "food",
    meal: "dinner",
    grams: 250,
    food: {
      name: "Yogurt",
      per100g: { kcal: 84, protein: 8, carbs: 10, fat: 1.2 },
    },
  });
  expect(entryOf({ type: "water", ml: 500 }, now)).toEqual({
    day: "2026-12-05",
    kind: "water",
    ml: 500,
    time: "18:30",
  });
  const foods = [yogurt, { ...yogurt, name: "Apple" }].map((a) => entryOf(a, now));
  expect(uniqueFoods(foods.flatMap((e) => (e.kind === "food" ? [e.food] : [])))).toHaveLength(2);
});

test("a proposal for another day is logged on that day, water there without a time", () => {
  const reply = `<actions>[${JSON.stringify({ ...yogurt, day: "2026-12-07" })},{"type":"water","ml":500,"day":"2026-12-07"},{"type":"water","ml":250,"day":"tomorrow"}]</actions>`;
  const actions = parseReply(reply, []).actions!;
  expect(actions).toEqual([
    { ...yogurt, day: "2026-12-07" },
    { type: "water", ml: 500, day: "2026-12-07" },
    { type: "water", ml: 250 },
  ]);
  const now = new Date(2026, 11, 5, 18, 30);
  expect(entryOf({ ...yogurt, day: "2026-12-07" }, now)).toMatchObject({ day: "2026-12-07" });
  expect(entryOf({ type: "water", ml: 500, day: "2026-12-07" }, now)).toEqual({
    day: "2026-12-07",
    kind: "water",
    ml: 500,
  });
  expect(actionText(actions[1]!, settingsOf([]), "en")).toBe("Water · 0.5 l · December 7");
});

test("the chat sends the day's data, the meals and the last messages with their proposals", () => {
  const docs = [
    message("m2", { role: "assistant", text: "Have a yogurt.", at: 2, actions: [yogurt] }),
    message("m1", { role: "user", text: "Dinner?", at: 1 }),
    ...Array.from({ length: 12 }, (_, i) =>
      message(`old${i}`, { role: "user", text: "old", at: -i }),
    ),
  ];
  const chat = coachChat(docs, new Date(2026, 11, 5, 17, 15), "de");
  expect(chat[0]?.content).toContain("Answer in German");
  expect(chat[0]?.content).toContain("Saturday, 2026-12-05, 17:15");
  expect(chat[0]?.content).toContain("Doctor's advice always wins");
  expect(chat[0]?.content).toContain("do not replace a doctor");
  expect(chat[0]?.content).toContain("dinner: Dinner");
  expect(chat[0]?.content).toContain('"today_context"');
  expect(chat.slice(-2)).toEqual([
    { role: "user", content: "Dinner?" },
    {
      role: "assistant",
      content: `Have a yogurt.\n<actions>${JSON.stringify([yogurt])}</actions>`,
    },
  ]);
  expect(chat).toHaveLength(13);
  expect(messagesOf(docs).at(-1)?.id).toBe("m2");
});

const memoryStore = async () => {
  const store = createStore<Data>({
    load: async () => [],
    save: async () => {},
    clear: async () => {},
  });
  await store.ready;
  return store;
};

test("asking saves the question, shows it pending and saves the parsed answer", async () => {
  const store = await memoryStore();
  let reply!: (text: string) => void;
  let started!: () => void;
  const sending = new Promise<void>((resolve) => (started = resolve));
  const sent: Chat[] = [];
  const coach = createCoach(
    store,
    (chat) => {
      sent.push(chat);
      started();
      return new Promise((resolve) => (reply = resolve));
    },
    "en",
  );
  const asking = coach.ask("  Dinner?  ");
  await sending;
  expect(coach.state()).toEqual({ pending: true });
  await coach.ask("Again?");
  expect(sent).toHaveLength(1);
  expect(sent[0]?.at(-1)).toEqual({ role: "user", content: "Dinner?" });
  reply(`Yogurt.\n<actions>[{"type":"water","ml":300}]</actions>`);
  await asking;
  expect(coach.state()).toEqual({ pending: false });
  expect(messagesOf(store.docs()).map(({ data }) => [data.role, data.text, data.actions])).toEqual([
    ["user", "Dinner?", undefined],
    ["assistant", "Yogurt.", [{ type: "water", ml: 300 }]],
  ]);
});

test("a failed answer keeps the question, names the reason and can be retried", async () => {
  const store = await memoryStore();
  const replies = [new AccountError(429), "", "Here."];
  const coach = createCoach(
    store,
    async () => {
      const reply = replies.shift();
      if (reply instanceof Error) throw reply;
      return reply ?? "";
    },
    "en",
  );
  await coach.ask("Dinner?");
  expect(coach.state()).toEqual({ pending: false, error: "coach.busy" });
  await coach.retry();
  expect(coach.state()).toEqual({ pending: false, error: "coach.down" });
  expect(messagesOf(store.docs())).toHaveLength(1);
  await coach.retry();
  expect(coach.state()).toEqual({ pending: false });
  expect(messagesOf(store.docs()).map(({ data }) => data.text)).toEqual(["Dinner?", "Here."]);
});

test("confirming logs each proposal once, even when tapped twice, with its leftover, and clearing removes the chat", async () => {
  const store = await memoryStore();
  const coach = createCoach(store, async () => "", "en");
  await store.put(
    {
      kind: "message",
      role: "assistant",
      at: 1,
      ...parseReply(
        `Drink.\n<actions>[${JSON.stringify({ ...yogurt, leftover: 150 })},{"type":"water","ml":500}]</actions>`,
        [],
      ),
    },
    "message:a",
  );
  await Promise.all([coach.confirm("message:a", 0), coach.confirm("message:a", 0)]);
  await coach.confirm("message:a", 1);
  expect(store.docs().filter(({ data }) => data.kind === "food")).toHaveLength(1);
  expect(store.docs().filter(({ data }) => data.kind === "water")).toHaveLength(1);
  expect(openLeftovers(store.docs(), dayOf(new Date()))).toMatchObject([
    { grams: 150, doc: { data: { food: { name: "Yogurt" }, meal: "dinner" } } },
  ]);
  expect(messagesOf(store.docs())[0]?.data.done).toEqual([0, 1]);
  await coach.clear();
  expect(messagesOf(store.docs())).toEqual([]);
  expect(store.docs()).toHaveLength(3);
});

test("a goal proposal changes the goal until its last day, or for good without one", async () => {
  const store = await memoryStore();
  const coach = createCoach(store, async () => "", "en");
  const reply = parseReply(
    `Enjoy.\n<actions>[{"type":"goal","target":"kcal","value":2400,"until":"2999-12-10"},{"type":"goal","target":"protein","value":150},{"type":"goal","target":"kcal","value":90000},{"type":"goal","target":"sugar","value":10}]</actions>`,
    [],
  );
  expect(reply.actions).toEqual([
    { type: "goal", target: "kcal", value: 2400, until: "2999-12-10" },
    { type: "goal", target: "protein", value: 150 },
  ]);
  await store.put(
    { kind: "message", role: "user", text: "Vacation for 5 days", at: 1 },
    "message:q",
  );
  await store.put({ kind: "message", role: "assistant", at: 2, ...reply }, "message:a");
  await coach.confirm("message:a", 0);
  await coach.confirm("message:a", 1);
  const today = dayOf(new Date());
  expect(overridesFrom(store.docs(), today).map(({ data }) => data)).toEqual([
    {
      kind: "override",
      target: "kcal",
      value: 2400,
      from: today,
      until: "2999-12-10",
      reason: "Vacation for 5 days",
    },
  ]);
  expect(goalsOf(store.docs(), today).goals).toMatchObject({ kcal: 2400, protein: 150 });
  expect(actionText(reply.actions![0]!, settingsOf([]), "en")).toBe(
    "Energy goal 2,400 kcal · until December 10",
  );
});

test("each session sends only its own messages, attached files after the text", () => {
  const docs = [
    message("a1", { role: "user", text: "Dinner?", at: 1 }),
    message("b1", {
      role: "user",
      text: "Read this",
      at: 2,
      session: "b",
      files: [{ name: "plan.md", text: "Run 5 km" }],
    }),
  ];
  const now = new Date(2026, 11, 5, 17, 15);
  expect(coachChat(docs, now, "en").slice(1)).toEqual([{ role: "user", content: "Dinner?" }]);
  expect(coachChat(docs, now, "en", "b").slice(1)).toEqual([
    { role: "user", content: 'Read this\n\n<file name="plan.md">\nRun 5 km\n</file>' },
  ]);
});

test("sessions list the newest first, named by their first question unless renamed", async () => {
  const docs = [
    message("a1", { role: "user", text: "Dinner?", at: 1 }),
    message("b1", { role: "user", text: "Plan my week", at: 2, session: "b" }),
    doc("session:c", { kind: "session", title: "Empty" }),
  ];
  expect(sessionsOf(docs).map(({ id, title }) => [id, title])).toEqual([
    ["b", "Plan my week"],
    ["first", "Dinner?"],
    ["c", "Empty"],
  ]);
  const store = await memoryStore();
  const coach = createCoach(store, async () => "Sure.", "en");
  await coach.ask("Dinner?");
  await coach.ask("Plan my week", "b");
  expect(messagesOf(store.docs(), "b").map(({ data }) => data.session)).toEqual(["b", "b"]);
  await coach.rename("b", "Week");
  expect(sessionsOf(store.docs()).find(({ id }) => id === "b")?.title).toBe("Week");
  await coach.clear("b");
  expect(sessionsOf(store.docs()).map(({ id }) => id)).toEqual(["first"]);
  expect(messagesOf(store.docs())).toHaveLength(2);
});

test("workout and plan proposals find exercises by name and create templates and the active plan", async () => {
  const store = await memoryStore();
  const coach = createCoach(store, async () => "", "en");
  const reply = parseReply(
    `Try this.\n<actions>[{"type":"workout","name":"Push","exercises":[{"name":"Bench press","sets":3,"reps":"6-8"},{"name":"Moon walk","sets":3}]},{"type":"plan","name":"Upper/Lower","days":["Upper","Lower",null,"Upper","Rest day",null,null],"workouts":[{"name":"Upper","exercises":[{"name":"Bankdrücken","sets":4,"reps":"8"}]},{"name":"Lower","exercises":[{"name":"Squat","sets":4,"reps":"5"}]}]},{"type":"workout","name":"Nothing","exercises":[{"name":"Moon walk","sets":3}]}]</actions>`,
    [],
  );
  const bench = { exerciseId: "ex_bankdruecken", sets: 3, reps: "6-8" };
  expect(reply.actions).toEqual([
    { type: "workout", name: "Push", exercises: [bench], missing: ["Moon walk"] },
    {
      type: "plan",
      name: "Upper/Lower",
      workouts: [
        { name: "Upper", exercises: [{ exerciseId: "ex_bankdruecken", sets: 4, reps: "8" }] },
        { name: "Lower", exercises: [{ exerciseId: "ex_kniebeuge", sets: 4, reps: "5" }] },
      ],
      schedule: [0, 1, null, 0, null, null, null],
    },
  ]);
  expect(actionText(reply.actions![0]!, settingsOf([]), "en")).toBe(
    "Push · 1 exercise · Not found: Moon walk",
  );
  expect(actionText(reply.actions![1]!, settingsOf([]), "en")).toBe(
    "Upper/Lower · 2 workouts · Mon, Tue, Thu",
  );
  await store.put({ kind: "message", role: "assistant", at: 1, ...reply }, "message:a");
  await coach.confirm("message:a", 0);
  await coach.confirm("message:a", 1);
  const templates = templatesOf(store.docs());
  expect(templates.map(({ data }) => data.name).sort()).toEqual(["Lower", "Push", "Upper"]);
  const plan = activePlanOf(store.docs())!;
  const nameOf = (id: string | null | undefined) =>
    templates.find((tpl) => tpl.id === id)?.data.name ?? null;
  expect(plan.data).toMatchObject({ name: "Upper/Lower", active: true });
  expect(plan.data.schedule.map(nameOf)).toEqual([
    "Upper",
    "Lower",
    null,
    "Upper",
    null,
    null,
    null,
  ]);
});
