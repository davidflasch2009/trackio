import { AccountError, type Chat } from "./account.ts";
import { clockOf, dayOf, type Data, type Entry } from "./diary.ts";
import { translator, type Key, type Language } from "./i18n.ts";
import { mealName, settingsOf } from "./settings.ts";
import { newId, type Doc, type Store } from "./store.ts";
import { summary } from "./summary.ts";

export type Action =
  | {
      type: "food";
      meal: string;
      name: string;
      grams: number;
      kcal: number;
      protein: number;
      carbs: number;
      fat: number;
    }
  | { type: "water"; ml: number };
export type Message = {
  kind: "message";
  role: "user" | "assistant";
  text: string;
  at: number;
  actions?: Action[];
  done?: number[];
};

const history = 12;
const t = translator("en");
const example = { en: "Greek yogurt with berries", de: "Griechischer Joghurt mit Beeren" };

export const messagesOf = (docs: Doc<Data>[]) =>
  docs
    .filter((doc): doc is Doc<Message> => doc.data.kind === "message")
    .sort((a, b) => a.data.at - b.data.at);

const withActions = ({ text, actions }: Message) =>
  actions?.length ? `${text}\n<actions>${JSON.stringify(actions)}</actions>` : text;

export const coachChat = (docs: Doc<Data>[], now: Date, language: Language): Chat => {
  const day = dayOf(now);
  const settings = settingsOf(docs);
  const meals = settings.meals
    .filter((m) => !m.removed)
    .map((m) => `${m.id}: ${mealName(t, settings, m.id)}`)
    .join(", ");
  const weekday = now.toLocaleDateString("en", { weekday: "long" });
  const data = summary(docs, day, now);
  const { nutrition_logged: eaten, water_ml: water } = data.today_context;
  const targets = data.user_baseline_profile.daily_targets;
  const system = `You are the Trackio coach: a friendly, direct nutrition and health coach inside the user's food diary.
- Answer in ${language === "de" ? "German" : "English"}, food names too. Plain text without Markdown. Keep it short: at most 4 sentences.
- The user's data is below. Use it instead of asking for it, and name the numbers you base advice on. Take numbers from the data as they are; do not add them up yourself.
- Ask at most one question back, and only when the answer changes your advice.
- Asked what to eat: suggest 1 or 2 concrete dishes with portion sizes that fit the open kcal and protein.
- Asked about tiredness or sleep: name the cause from the data and give one concrete tip for today.
- Doctor's advice and blood values in the data win over your own ideas: never tell the user to stop or change what a doctor recommended. You do not replace a doctor; for symptoms that need one, say so. No diagnoses, no medication doses.
- When the user says they ate or drank something, or you suggest a concrete dish, answer in at least one sentence, then propose logging it on the last line, exactly like:
<actions>[{"type":"food","meal":"dinner","name":"${example[language]}","grams":250,"kcal":210,"protein":20,"carbs":25,"fat":3}]</actions>
  Types: "food" (meal is one of the meal ids below; kcal, protein, carbs and fat for the whole portion) and "water" (ml of plain water only, e.g. {"type":"water","ml":500}; milk, juice and shakes are food). Leave the line out when there is nothing to log.
- You cannot log anything yourself: the user taps a button under your answer to log each proposal. Never write that something is logged, tracked or added.
Now: ${weekday}, ${day}, ${clockOf(now)}.
Meals (id: name): ${meals}.
Today so far: ${eaten.calories_kcal} of ${targets.calories_kcal} kcal eaten, ${eaten.open_calories_kcal} kcal and ${eaten.open_protein_g} g protein open, ${water} of ${targets.water_ml} ml water.
User data (JSON): ${JSON.stringify(data)}
Remember: whenever you suggest a dish or the user reports food or drink, end with the <actions> line.`;
  return [
    { role: "system", content: system },
    ...messagesOf(docs)
      .slice(-history)
      .map(({ data: message }) => ({ role: message.role, content: withActions(message) })),
  ];
};

const amount = (value: unknown, max: number) =>
  typeof value === "number" && value >= 0 && value <= max ? Math.round(value * 10) / 10 : undefined;

const actionOf = (value: unknown, meals: string[]): Action | undefined => {
  if (typeof value !== "object" || value === null || !("type" in value)) return undefined;
  const v: Record<string, unknown> = { ...value };
  if (v.type === "water") {
    const ml = amount(v.ml, 5000);
    return ml ? { type: "water", ml } : undefined;
  }
  const grams = amount(v.grams, 5000);
  const numbers = {
    kcal: amount(v.kcal, 10_000),
    protein: amount(v.protein, 1000),
    carbs: amount(v.carbs, 1000),
    fat: amount(v.fat, 1000),
  };
  const name = typeof v.name === "string" ? v.name.trim().slice(0, 200) : "";
  const meal = typeof v.meal === "string" && meals.includes(v.meal) ? v.meal : meals.at(-1);
  if (v.type !== "food" || !name || !grams || !meal) return undefined;
  const { kcal, protein, carbs, fat } = numbers;
  if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined)
    return undefined;
  return { type: "food", meal, name, grams, kcal, protein, carbs, fat };
};

const block =
  /<actions>\s*([\s\S]*?)\s*(?:<\/actions>|$)|```(?:json)?\s*(\[[\s\S]*?\])\s*```|\n\s*(\[\s*\{[\s\S]*\}\s*\]|\{[^\n]*"type"[^\n]*\})\s*$/;

export const parseReply = (reply: string, docs: Doc<Data>[]): Pick<Message, "text" | "actions"> => {
  const found = block.exec(reply);
  const text = (
    found ? reply.slice(0, found.index) + reply.slice(found.index + found[0].length) : reply
  ).trim();
  let parsed: unknown;
  try {
    parsed = found && JSON.parse(found[1] ?? found[2] ?? found[3] ?? "");
  } catch {
    parsed = undefined;
  }
  const meals = settingsOf(docs)
    .meals.filter((m) => !m.removed)
    .map((m) => m.id);
  const actions = (Array.isArray(parsed) ? parsed : parsed ? [parsed] : [])
    .map((value) => actionOf(value, meals))
    .filter((action) => action !== undefined);
  return actions.length ? { text, actions } : { text };
};

export const entryOf = (action: Action, now: Date): Entry =>
  action.type === "water"
    ? { day: dayOf(now), kind: "water", ml: action.ml, time: clockOf(now) }
    : {
        day: dayOf(now),
        kind: "food",
        meal: action.meal,
        grams: action.grams,
        food: {
          name: action.name,
          source: "coach",
          per100g: {
            kcal: (action.kcal * 100) / action.grams,
            protein: (action.protein * 100) / action.grams,
            carbs: (action.carbs * 100) / action.grams,
            fat: (action.fat * 100) / action.grams,
          },
        },
      };

export type CoachState = { pending: boolean; error?: Key };

const errors: Record<number, Key> = {
  0: "account.offline",
  401: "coach.signIn",
  429: "coach.busy",
  502: "coach.down",
};

export function createCoach(
  store: Store<Data>,
  send: (chat: Chat) => Promise<string>,
  language: Language,
) {
  let state: CoachState = { pending: false };
  const confirming = new Set<string>();
  const listeners = new Set<() => void>();
  const set = (next: CoachState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const answer = async (question?: string) => {
    if (state.pending) return;
    set({ pending: true });
    try {
      if (question)
        await store.put(
          { kind: "message", role: "user", text: question, at: Date.now() },
          `message:${newId()}`,
        );
      const reply = parseReply(
        await send(coachChat(store.docs(), new Date(), language)),
        store.docs(),
      );
      if (!reply.text && !reply.actions) throw new AccountError(502);
      await store.put(
        { kind: "message", role: "assistant", at: Date.now(), ...reply },
        `message:${newId()}`,
      );
      set({ pending: false });
    } catch (error) {
      set({
        pending: false,
        error: (error instanceof AccountError && errors[error.status]) || "account.failed",
      });
    }
  };
  return {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    ask: (text: string) => (text.trim() ? answer(text.trim()) : Promise.resolve()),
    retry: () => answer(),
    confirm: async (id: string, index: number) => {
      const current = () => messagesOf(store.docs()).find((doc) => doc.id === id)?.data;
      const action = current()?.actions?.[index];
      const key = `${id}:${index}`;
      if (!action || current()?.done?.includes(index) || confirming.has(key)) return;
      confirming.add(key);
      await store.put(entryOf(action, new Date()));
      const latest = current();
      if (latest) await store.put({ ...latest, done: [...(latest.done ?? []), index] }, id);
      confirming.delete(key);
    },
    clear: async () => {
      set({ pending: state.pending });
      await Promise.all(messagesOf(store.docs()).map(store.remove));
    },
  };
}
