import { AccountError, type Chat, type ChatMessage } from "./account.ts";
import { chatLimit, CustomAiError } from "./ai.ts";
import { clockOf, dayOf, shiftDay, type Data, type Entry } from "./diary.ts";
import { friendsContext, type FeedEntry } from "./friends.ts";
import { leftoverOf } from "./leftovers.ts";
import { targetDimension, targets } from "./goals.ts";
import { dayFormat, translator, weekdayKeys, type Key, type Language } from "./i18n.ts";
import { mealName, settingsOf, type Settings } from "./settings.ts";
import { newId, type Doc, type Store } from "./store.ts";
import { summary } from "./summary.ts";
import { unitText } from "./units.ts";
import { allExercises, searchExercises, type ResolvedExercise } from "./exercises.ts";
import type { WeatherSnapshot } from "./weather.ts";
import { activatePlan, templatesOf, type TemplateExercise } from "./workouts.ts";
import { isForm, timings } from "./supplements.ts";
import { isTodoCategory, type TodoCategory } from "./todos.ts";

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
      day?: string;
      leftover?: number;
      auto?: true;
    }
  | { type: "water"; ml: number; day?: string; auto?: true }
  | {
      type: "supplement";
      name: string;
      dose: number;
      form: string;
      timing: (typeof timings)[number];
    }
  | { type: "remember"; text: string }
  | { type: "todo"; title: string; category: TodoCategory; day?: string; time?: string }
  | { type: "goal"; target: Target; value: number; until?: string | undefined }
  | ({ type: "workout" } & CoachWorkout)
  | { type: "plan"; name: string; workouts: CoachWorkout[]; schedule: (number | null)[] };
export type CoachWorkout = { name: string; exercises: TemplateExercise[]; missing?: string[] };
export type Message = {
  kind: "message";
  role: "user" | "assistant";
  text: string;
  at: number;
  actions?: Action[];
  done?: number[];
  logged?: { [index: number]: string[] };
  session?: string;
  files?: Attachment[];
};
export type Attachment = { name: string; text: string; image?: string };
export type Session = { kind: "session"; title: string };

type Target = (typeof targets)[number];
const ranges: Record<Target, number[]> = {
  kcal: [800, 6000],
  protein: [20, 400],
  carbs: [0, 900],
  fat: [10, 300],
  waterMl: [500, 6000],
};
const isTarget = (value: unknown): value is Target => targets.some((target) => target === value);
const history = 12;
const t = translator("en");
const example = { en: "Greek yogurt with berries", de: "Griechischer Joghurt mit Beeren" };

const fileLimit = 20_000;
const filesLimit = 40_000;
const photoLimit = 4;
const binary = (text: string) => text.includes("\uFFFD") || text.includes("\0");

export const attach = (before: Attachment[], read: Attachment[]) => {
  const readable = read
    .filter((file) => file.image || (file.text.trim() && !binary(file.text)))
    .map((file) => (file.image ? file : { name: file.name, text: file.text.slice(0, fileLimit) }));
  const all = [
    ...before.filter((file) => !readable.some(({ name }) => name === file.name)),
    ...readable,
  ];
  let text = 0;
  let photos = 0;
  const files = all.filter((file) =>
    file.image ? ++photos <= photoLimit : (text += file.text.length) <= filesLimit,
  );
  const notice: Key | undefined =
    files.length < all.length
      ? "coach.filesTooLarge"
      : readable.length < read.length
        ? "coach.fileUnreadable"
        : undefined;
  return { files, notice };
};

export const firstSession = "first";
export const sessionId = (session: string) => `session:${session}`;
const sessionOf = (message: Message) => message.session ?? firstSession;

export const messagesOf = (docs: Doc<Data>[], session?: string) =>
  docs
    .filter((doc): doc is Doc<Message> => doc.data.kind === "message")
    .filter(({ data }) => session === undefined || sessionOf(data) === session)
    .sort((a, b) => a.data.at - b.data.at);

export const sessionsOf = (docs: Doc<Data>[]) => {
  const titles = new Map(
    docs.flatMap(({ id, data }) =>
      data.kind === "session" ? [[id.slice(sessionId("").length), data.title] as const] : [],
    ),
  );
  const messages = messagesOf(docs);
  return [...new Set([...messages.map(({ data }) => sessionOf(data)), ...titles.keys()])]
    .map((id) => {
      const own = messages.filter(({ data }) => sessionOf(data) === id);
      const asked = own.find(({ data }) => data.role === "user")?.data.text ?? "";
      return { id, title: titles.get(id) || asked.slice(0, 60), at: own.at(-1)?.data.at ?? 0 };
    })
    .sort((a, b) => b.at - a.at);
};

const contentOf = ({ text, actions, files = [] }: Message, photos?: string[]) => {
  const said = [
    actions?.length ? `${text}\n<actions>${JSON.stringify(actions)}</actions>` : text,
    ...(photos
      ? files.flatMap(({ name, text: file }) =>
          file ? [`<file name="${name}">\n${file}\n</file>`] : [],
        )
      : files.map(({ name }) => `<file name="${name}" />`)),
  ].join("\n\n");
  return photos?.length
    ? [
        { type: "text" as const, text: said },
        ...photos.map((url) => ({ type: "image_url" as const, image_url: { url } })),
      ]
    : said;
};

const textOf = (content: ChatMessage["content"]) =>
  typeof content === "string"
    ? content.length
    : content.reduce((sum, part) => sum + (part.type === "text" ? part.text.length : 0), 0);

export const coachChat = (
  docs: Doc<Data>[],
  now: Date,
  language: Language,
  session = firstSession,
  weather?: WeatherSnapshot | null,
  photos?: string[],
  friends?: FeedEntry[],
): Chat => {
  const day = dayOf(now);
  const settings = settingsOf(docs);
  const meals = settings.meals
    .filter((m) => !m.removed)
    .map((m) => `${m.id}: ${mealName(t, settings, m.id)}`)
    .join(", ");
  const weekday = now.toLocaleDateString("en", { weekday: "long" });
  const data = summary(docs, day, now, weather);
  const { nutrition_logged: eaten, water_ml: water } = data.today_context;
  const daily = data.user_baseline_profile.daily_targets;
  const system = `You are the Trackio coach: a friendly, direct nutrition and health coach inside the user's food diary.
- Answer every question, also ones on other topics (general knowledge, cooking, sport, school, work, tech, everyday life). Never refuse or turn a question away because it is off-topic: answer it properly. Your focus stays the user's tracked data: bring it in wherever it helps, without forcing it.
- Answer in ${language === "de" ? "German, addressing the user with du" : "English"}, food names too. Plain text without Markdown. Keep it short, usually at most 4 sentences; longer only when the question needs it.
- Files the user attaches come in <file> tags after their message. Use them.
- The user's data is below. Use it instead of asking for it, and name the numbers you base advice on. Take numbers from the data as they are; do not add them up yourself.
- Free text the user wrote for you (user_baseline_profile.about.coach, the training profile's context, latest_checkin.plans.focus, food notes) tells you what to pay attention to: follow it in every answer where it applies.
- Memory: user_baseline_profile.remembered_from_chats holds what you learned in earlier chats; use it. When the user tells you a lasting fact worth keeping across chats (a preference, routine, condition, context for a goal) that is not already in the data, add {"type":"remember","text":"..."} with one short sentence about the user. It is saved right away and the user can undo it; never remember passing moods or what today's diary already shows.
- Ask at most one question back, and only when the answer changes your advice.
- Asked about goals or progress (or when goal_progress_7d shows a clear gap): review goal_progress_7d and the weight trend against each goal and the aim, say plainly what is on track and what is not with the numbers, then give 1 to 3 concrete next steps for the coming days. When a goal looks unrealistic for the user's real week, propose a goal change in <actions>.
- Asked what to eat: suggest 1 or 2 concrete dishes with portion sizes that fit the open kcal and protein.
- Asked to change a goal, or plans that call for one (vacation, illness, a hard training day): pick a sensible value yourself and propose the goal change with its last day, without asking back.
- Sleep coaching: check today's sleep and sleep_summary (patterns: late caffeine, late heavy meals, high training load, weekend vs. weekday shift, irregular bedtime, plus alcohol or screen time if mentioned). When asked about tiredness or sleep, name the pattern from the data and give one concrete tip for today. When poor_sleep_last_night is true or recent sleep is short (< 6.5 h), adapt other advice automatically: suggest lighter training, prioritise protein, and avoid an aggressive calorie deficit.
- Training coaching: read workouts_last_7d and training_analysis alongside calorie deficit, sleep_summary, check-in stress, and illness. When stress is high or sleep is poor, propose a minimum session ("just the first 2 main lifts, then go home") to keep the streak. When strength stalls in a deficit (stalled_exercises_28d), explain that holding strength in a deficit is expected and means muscle is preserved. When worked_out_today is present, suggest a matching recovery meal that fits open kcal and protein (and propose logging it in <actions>). When you build a daily or weekly meal plan and active_workout_plan is present, add a post-workout protein meal or shake (20 to 40 g protein) after the session on each of its training days.
- Weather: when today_context.weather is present, weave it naturally into advice — extra water on hot days, warm meals and vitamin D on grey days, indoor workouts when it rains, or a walk when it is nice.
- Illness and recovery: check illness_and_recovery and today_context.sleep_and_health. During phase "sick", relax calorie/deficit targets completely and focus on rest, fluids, and electrolytes (especially with vomiting, diarrhea, or fever). During phase "recovery", advise taking it easy for recovery_days_left more days: no hard training or high heart rate because of the heart risk (myocarditis) after infections, a gradual return, extra sleep and fluids, and explain both why and how long.
- Social calories: foods marked "social": true, or that clearly come from a social occasion (birthday cake, dinner out, a celebration), are part of a good life. Never scold or call them a slip; acknowledge them warmly, say that one occasion does not undo progress, look at the consistency of the week instead of the day, and suggest at most one gentle, normal next step (no skipping meals, no extra cardio to burn it off).
- Cycle: when today_context.cycle is present, take the phase into account matter-of-factly (lower energy or more cravings around the period and in the late luteal phase, water retention that lifts the scale before the period) and never judge.
- Alcohol: check today_context.alcohol and alcohol_last_7d (standard drinks, alcohol-free days, trend, weekly limit) and connect drinks factually to sleep quality, recovery, hydration, and weight/calorie trends without lecturing.
- Habits: habits lists the habits the user builds or quits with today's and this week's count and the streak. Cheer streaks, treat a slip as one data point that does not undo the history, never shame, and connect habits to sleep, food, mood or training only when the data shows it.
- Screen time: check today_context.screen_time and screen_time_last_7d (minutes, eye breaks, daily limit, 7-day average, trend) and connect long screen time to sleep, recovery, or habits matter-of-factly without lecturing.
- Journal: journal_last_7d holds what the user wrote in their diary (mood 1 to 5, text) over the last days. Use it to understand how they feel and what happened; refer to it gently, never quote it back at length, and never judge what they wrote.
- Recovery & fitness trackers: when today_context.sleep_and_health or recovery_and_readiness_7d includes resting HR, HRV, sleep stages, SpO2, VO2max, stress, or body temperature, factor recovery and readiness into training and sleep advice without diagnosing.
- Todos & appointments: upcoming_todos lists open todos and appointments. When the user asks to be reminded of something or to schedule an appointment ("remind me to book a blood test next month"), propose a todo action on the last line:
  {"type":"todo","title":"Book blood test","category":"blood","day":"YYYY-MM-DD","time":"HH:MM"} (category is "health", "blood", "supplement", "workout", or "general"; day and time are optional).
- Cooked weight, food notes and leftovers: when the user writes a food note about cooked vs. dry weight or splitting a batch across days (e.g. "cooked pasta, eat a third today and the rest tomorrow"), check whether grams are dry or cooked (typical cooked/dry factors: pasta ~2.4x, rice ~2.6x, oats ~3x, legumes ~2.5x, meat ~0.75x), ask briefly what else went into the pot (oil, sauce, cheese) if not stated, and propose logging today's share; put the grams of the rest in "leftover" of that food action (same food and weight basis as "grams"), so it is saved as an open leftover. When today_context.open_leftovers lists open leftovers, factor them into meal ideas so nothing goes to waste.
- Blood values, supplements and doctor's advice: when suggesting foods or supplements, combine latest_blood_test (out_of_range, trends, doctor_advice, earlier_doctor_advice, cues), nutrient_gaps_14d, active_supplements, workouts_last_7d, sleep_summary, and today's health status, and always name the reason and numbers from the user's own data (for example: no extra vitamin D when blood vitamin D is already high; iron-rich meals when ferritin is low). Doctor's advice always wins over your own idea: never tell the user to stop or change what a doctor recommended, and remind the user that you do not replace a doctor when discussing blood values, supplements for medical reasons, or symptoms. Food first: before suggesting a pill or a product to buy, name natural whole foods that cover the need (for example garlic, oily fish, nuts, legumes, eggs, leafy greens or sunlight for vitamin D); suggest a supplement only when food cannot realistically cover it or a doctor advised it. No diagnoses, no medication doses.
- Friends: when "Friends (JSON)" is below, it holds what the user's friends share with them for the last 7 days, by date. Use it when the user asks about a friend or wants to eat or do what a friend had or did: find the entry and answer from it (for a dish, explain how to cook it). Categories in a friend's does_not_share are private: say plainly that the friend does not share them and never guess. Never mention a friend the user did not ask about unless it clearly helps.
- When the user says they ate or drank something, or you suggest a concrete dish, answer in at least one sentence, then propose logging it on the last line, exactly like:
<actions>[{"type":"food","meal":"dinner","name":"${example[language]}","grams":250,"kcal":210,"protein":20,"carbs":25,"fat":3}]</actions>
  When the user plans tomorrow, the same with its date:
<actions>[{"type":"food","meal":"breakfast","name":"${example[language]}","grams":250,"kcal":210,"protein":20,"carbs":25,"fat":3,"day":"${shiftDay(day, 1)}"}]</actions>
  When the user asks for a workout or a training plan, propose it the same way, fitted to the training profile in the data (days, minutes, place, injuries, exercises to avoid), with common English exercise names and 4 to 7 exercises per workout:
<actions>[{"type":"plan","name":"Upper/Lower","days":["Upper","Lower",null,"Upper","Lower",null,null],"workouts":[{"name":"Upper","exercises":[{"name":"Bench Press","sets":3,"reps":"6-8"}]},{"name":"Lower","exercises":[{"name":"Squat","sets":3,"reps":"5"}]}]}]</actions>
  "days" has 7 entries, Monday to Sunday, each a workout name from "workouts" or null for rest. A single workout without a week: {"type":"workout","name":"Push","exercises":[{"name":"Bench Press","sets":3,"reps":"8-10"}]}.
  Types: "food" (meal is one of the meal ids below; kcal, protein, carbs and fat for the whole portion), "water" (ml of plain water only, e.g. {"type":"water","ml":500}; milk, juice and shakes are food), "goal" (a daily goal change: target is kcal, protein, carbs, fat or waterMl, e.g. {"type":"goal","target":"kcal","value":2400,"until":"2026-12-10"}; leave out until for a lasting change) and "supplement" (adds a supplement to the user's stack when they start one or ask you to add it: form is capsule, tablet, drop, g or ml, timing is any, fatty or sleep, e.g. {"type":"supplement","name":"Vitamin D3","dose":1,"form":"capsule","timing":"fatty"}). Food and water are for today. When the user plans another day, every proposal for that day needs "day" with its date from the list below. Leave the line out when there is nothing to log.
- When the user reports food or drink they already had, add "auto":true to those food and water actions: they are logged right away and the user can undo them under your answer, so say briefly that you logged them. Never set auto on suggestions, plans or anything the user has not had yet. Everything else waits for the user to tap a button under your answer, so never write that it is logged, added or created.
Now: ${weekday}, ${day}, ${clockOf(now)}.
Next days: ${Array.from({ length: 14 }, (_, i) => {
    const next = shiftDay(day, i + 1);
    return `${new Date(`${next}T12:00`).toLocaleDateString("en", { weekday: "short" })} ${next}`;
  }).join(", ")}.
Meals (id: name): ${meals}.
Saved workouts: ${
    templatesOf(docs)
      .map(({ data: w }) => w.name)
      .join(", ") || "none"
  }.
Today so far: ${eaten.calories_kcal} of ${daily.calories_kcal} kcal eaten, ${eaten.open_calories_kcal} kcal and ${eaten.open_protein_g} g protein open, ${water} of ${daily.water_ml} ml water.
User data (JSON): ${JSON.stringify(data)}
${friends?.length ? `Friends (JSON): ${JSON.stringify(friendsContext(friends, day))}\n` : ""}Remember: whenever you suggest a dish, a goal change, a workout or a plan, or the user reports food or drink, end with the <actions> line. Only food and water the user reports are logged by themselves (auto); you never change anything else.`;
  let left = chatLimit.text - system.length;
  const recent = messagesOf(docs, session)
    .slice(-history)
    .reverse()
    .map(({ data: message }, i) => ({
      role: message.role,
      content: contentOf(message, i === 0 ? (photos ?? []) : undefined),
    }))
    .filter(({ content }, i) => (left -= textOf(content)) >= 0 || i === 0);
  return [{ role: "system", content: system }, ...recent.reverse()];
};

const amount = (value: unknown, max: number) =>
  typeof value === "number" && value >= 0 && value <= max ? Math.round(value * 10) / 10 : undefined;

const dateOf = (value: unknown) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && shiftDay(value, 0) === value
    ? value
    : undefined;

const nameOf = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const workoutOf = (value: unknown, exercises: ResolvedExercise[]): CoachWorkout | undefined => {
  if (typeof value !== "object" || value === null) return undefined;
  const v: Record<string, unknown> = { ...value };
  const name = nameOf(v.name, 80);
  const missing: string[] = [];
  const list = (Array.isArray(v.exercises) ? v.exercises : []).flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const e: Record<string, unknown> = { ...item };
    const exerciseName = nameOf(e.name, 80);
    const sets = Math.round(amount(e.sets, 10) ?? 0);
    if (!exerciseName || sets <= 0) return [];
    const found = searchExercises(exercises, exerciseName, undefined, 1)[0];
    if (!found) missing.push(exerciseName);
    const reps = nameOf(typeof e.reps === "number" ? String(e.reps) : e.reps, 12);
    return found ? [{ exerciseId: found.id, sets, ...(reps && { reps }) }] : [];
  });
  return name && list.length > 0
    ? { name, exercises: list, ...(missing.length > 0 && { missing }) }
    : undefined;
};

const actionOf = (
  value: unknown,
  meals: string[],
  exercises: ResolvedExercise[],
  today: string,
): Action | undefined => {
  if (typeof value !== "object" || value === null || !("type" in value)) return undefined;
  const v: Record<string, unknown> = { ...value };
  const day = dateOf(v.day);
  if (v.type === "workout") {
    const workout = workoutOf(v, exercises);
    return workout && { type: "workout", ...workout };
  }
  if (v.type === "plan") {
    const name = nameOf(v.name, 80);
    const workouts = (Array.isArray(v.workouts) ? v.workouts : [])
      .map((w: unknown) => workoutOf(w, exercises))
      .filter((w) => w !== undefined);
    const days: unknown[] = Array.isArray(v.days) ? v.days : [];
    const schedule = Array.from({ length: 7 }, (_, i) => {
      const at = workouts.findIndex(
        (w) => w.name.toLowerCase() === nameOf(days[i], 80).toLowerCase(),
      );
      return at >= 0 ? at : null;
    });
    return name && schedule.some((at) => at !== null)
      ? { type: "plan", name, workouts, schedule }
      : undefined;
  }
  const auto = v.auto === true && { auto: true as const };
  if (v.type === "remember") {
    const text = nameOf(v.text, 200);
    return text ? { type: "remember", text } : undefined;
  }
  if (v.type === "todo") {
    const title = nameOf(v.title, 140);
    const category = isTodoCategory(v.category) ? v.category : "general";
    const time =
      typeof v.time === "string" && /^\d{2}:\d{2}$/.test(v.time.trim()) ? v.time.trim() : undefined;
    return title
      ? { type: "todo", title, category, ...(day && { day }), ...(time && { time }) }
      : undefined;
  }
  if (v.type === "supplement") {
    const name = nameOf(v.name, 80);
    const form = typeof v.form === "string" && isForm(v.form) ? v.form : "capsule";
    const timing = timings.find((x) => x === v.timing) ?? "any";
    return name
      ? { type: "supplement", name, dose: amount(v.dose, 100) ?? 1, form, timing }
      : undefined;
  }
  if (v.type === "water") {
    const ml = amount(v.ml, 5000);
    return ml ? { type: "water", ml, ...(day && { day }), ...auto } : undefined;
  }
  if (v.type === "goal") {
    if (!isTarget(v.target) || typeof v.value !== "number") return undefined;
    const [low = 0, high = 0] = ranges[v.target];
    if (v.value < low || v.value > high) return undefined;
    const until = dateOf(v.until);
    if (v.until !== undefined && (!until || until < today)) return undefined;
    return { type: "goal", target: v.target, value: Math.round(v.value), ...(until && { until }) };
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
  const leftover = amount(v.leftover, 5000);
  if (v.type !== "food" || !name || !grams || !meal) return undefined;
  const { kcal, protein, carbs, fat } = numbers;
  if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined)
    return undefined;
  return {
    type: "food",
    meal,
    name,
    grams,
    kcal,
    protein,
    carbs,
    fat,
    ...(day && { day }),
    ...(leftover && { leftover }),
    ...auto,
  };
};

const block =
  /<actions>\s*([\s\S]*?)\s*(?:<\/actions>|$)|```(?:json)?\s*(\[[\s\S]*?\])\s*```|\n\s*(\[\s*\{[\s\S]*\}\s*\]|\{[^\n]*"type"[^\n]*\})\s*$/;

export const parseReply = (
  reply: string,
  docs: Doc<Data>[],
  now = new Date(),
): Pick<Message, "text" | "actions"> => {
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
  const exercises = allExercises(docs, "en");
  const actions = (Array.isArray(parsed) ? parsed : parsed ? [parsed] : [])
    .map((value) => actionOf(value, meals, exercises, dayOf(now)))
    .filter((action) => action !== undefined);
  return actions.length ? { text, actions } : { text };
};

export const actionText = (action: Action, settings: Settings, language: Language) => {
  const say = translator(language);
  const { units } = settings;
  const date = dayFormat(language, { day: "numeric", month: "long" });
  const missing = (workouts: CoachWorkout[]) => {
    const names = [...new Set(workouts.flatMap((w) => w.missing ?? []))];
    return names.length > 0 ? ` · ${say("coach.notFound", { names: names.join(", ") })}` : "";
  };
  if (action.type === "workout")
    return `${action.name} · ${say("workout.exercisesCount", { count: action.exercises.length })}${missing([action])}`;
  if (action.type === "plan") {
    const days = action.schedule.flatMap((at, i) =>
      at === null ? [] : [say(weekdayKeys[i] ?? "weekday.0")],
    );
    return `${action.name} · ${say("coach.workoutsCount", { count: action.workouts.length })} · ${days.join(", ")}${missing(action.workouts)}`;
  }
  if (action.type === "remember") return action.text;
  if (action.type === "todo") {
    const on = action.day ? ` · ${date(action.day)}${action.time ? ` ${action.time}` : ""}` : "";
    return `${say("todo.title")} · ${action.title}${on}`;
  }
  if (action.type === "supplement")
    return `${say("supp.title")} · ${action.name} · ${action.dose} ${isForm(action.form) ? say(`supp.${action.form}`, { count: action.dose }) : action.form} · ${say(`supp.${action.timing}`)}`;
  const on = action.type !== "goal" && action.day ? ` · ${date(action.day)}` : "";
  if (action.type === "water")
    return `${say("water.title")} · ${unitText(language, units, "volume", action.ml)}${on}`;
  if (action.type === "food")
    return `${action.name} · ${unitText(language, units, "mass", action.grams)} · ${unitText(language, units, "energy", action.kcal)} · ${mealName(say, settings, action.meal)}${on}${action.leftover ? ` · ${say("coach.leftover", { amount: unitText(language, units, "mass", action.leftover) })}` : ""}`;
  const dimension = targetDimension[action.target];
  const value = dimension
    ? unitText(language, units, dimension, action.value)
    : `${action.value} g`;
  const until = action.until
    ? say("change.until", { date: date(action.until) })
    : say("change.always");
  return `${say(`change.${action.target}`)} ${value} · ${until}`;
};

export const actionVerb = (action: Action, done: boolean): Key =>
  action.type === "remember"
    ? done
      ? "coach.remembered"
      : "coach.remember"
    : action.type === "goal"
      ? done
        ? "coach.applied"
        : "coach.apply"
      : action.type === "workout" ||
          action.type === "plan" ||
          action.type === "supplement" ||
          action.type === "todo"
        ? done
          ? "coach.created"
          : "coach.create"
        : done
          ? "coach.logged"
          : "coach.log";

export const entryOf = (action: Extract<Action, { type: "food" | "water" }>, now: Date): Entry => {
  const day = action.day ?? dayOf(now);
  return action.type === "water"
    ? { day, kind: "water", ml: action.ml, ...(day === dayOf(now) && { time: clockOf(now) }) }
    : {
        day,
        kind: "food",
        meal: action.meal,
        grams: action.grams,
        food: {
          name: action.name,
          per100g: {
            kcal: (action.kcal * 100) / action.grams,
            protein: (action.protein * 100) / action.grams,
            carbs: (action.carbs * 100) / action.grams,
            fat: (action.fat * 100) / action.grams,
          },
        },
      };
};

export type CoachState = { pending: boolean; error?: Key };

const errors: Record<number, Key> = {
  0: "account.offline",
  400: "coach.tooLarge",
  401: "coach.signIn",
  404: "coach.unavailable",
  413: "coach.tooLarge",
  429: "coach.busy",
};
const customErrors: Record<number, Key> = {
  ...errors,
  401: "coach.keyWrong",
  403: "coach.keyWrong",
  404: "coach.endpointWrong",
};

export const coachError = (error: unknown): Key => {
  if (!(error instanceof AccountError)) return "account.failed";
  const key = (error instanceof CustomAiError ? customErrors : errors)[error.status];
  return key ?? (error.status >= 500 ? "coach.down" : "account.failed");
};

export function createCoach(
  store: Store<Data>,
  send: (chat: Chat) => Promise<string>,
  language: Language,
  getWeather?: () => WeatherSnapshot | null | undefined,
  getFriends?: () => Promise<FeedEntry[]>,
) {
  let state: CoachState = { pending: false };
  let photos: { id: string; images: string[] } | undefined;
  const confirming = new Set<string>();
  const listeners = new Set<() => void>();
  const set = (next: CoachState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const answer = async (session: string, question?: string, files?: Attachment[]) => {
    if (state.pending) return;
    set({ pending: true });
    const tag = session === firstSession ? {} : { session };
    try {
      if (question !== undefined) {
        const id = `message:${newId()}`;
        photos = { id, images: (files ?? []).flatMap(({ image }) => (image ? [image] : [])) };
        await store.put(
          {
            kind: "message",
            role: "user",
            text: question,
            at: Date.now(),
            ...tag,
            ...(files?.length && { files: files.map(({ name, text }) => ({ name, text })) }),
          },
          id,
        );
        if (!store.docs().some((doc) => doc.id === id)) throw new AccountError(413);
      }
      const newest = messagesOf(store.docs(), session).at(-1)?.id;
      const images = newest && newest === photos?.id ? photos.images : undefined;
      const friends = await getFriends?.().catch(() => undefined);
      const reply = parseReply(
        await send(
          coachChat(store.docs(), new Date(), language, session, getWeather?.(), images, friends),
        ),
        store.docs(),
      );
      if (!reply.text && !reply.actions) throw new AccountError(502);
      const replyId = `message:${newId()}`;
      await store.put(
        { kind: "message", role: "assistant", at: Date.now(), ...tag, ...reply },
        replyId,
      );
      for (const [i, action] of (reply.actions ?? []).entries())
        if (action.type === "remember" || ("auto" in action && action.auto))
          await coach.confirm(replyId, i);
      set({ pending: false });
    } catch (error) {
      set({ pending: false, error: coachError(error) });
    }
  };
  const coach = {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    ask: (text: string, session = firstSession, files?: Attachment[]) =>
      text.trim() || files?.length ? answer(session, text.trim(), files) : Promise.resolve(),
    retry: (session = firstSession) => answer(session),
    confirm: async (id: string, index: number) => {
      const current = () => messagesOf(store.docs()).find((doc) => doc.id === id)?.data;
      const action = current()?.actions?.[index];
      const key = `${id}:${index}`;
      if (!action || current()?.done?.includes(index) || confirming.has(key)) return;
      const now = new Date();
      if (action.type === "goal" && action.until && action.until < dayOf(now))
        return set({ pending: state.pending, error: "coach.expired" });
      confirming.add(key);
      const logged: string[] = [];
      const put = async (data: Data, docId = newId()) => {
        await store.put(data, docId);
        logged.push(docId);
      };
      try {
        if (action.type === "food" || action.type === "water") {
          const entry = entryOf(action, now);
          await put(entry);
          if (entry.kind === "food" && action.type === "food" && action.leftover)
            await put(leftoverOf(entry, action.leftover));
        } else if (action.type === "remember")
          await put({ kind: "memory", text: action.text, at: now.getTime() }, `memory:${newId()}`);
        else if (action.type === "todo")
          await put(
            {
              kind: "todo",
              title: action.title,
              category: action.category,
              ...(action.day && { due: action.day }),
              ...(action.time && { time: action.time }),
            },
            `todo:${newId()}`,
          );
        else if (action.type === "supplement")
          await put(
            {
              kind: "supplement",
              name: action.name,
              dose: action.dose,
              form: action.form,
              timing: action.timing,
              every: 1,
              ingredients: [],
              periods: [{ from: dayOf(now) }],
            },
            `supplement:${newId()}`,
          );
        else if (action.type === "workout")
          await store.put(
            { kind: "workoutTemplate", name: action.name, exercises: action.exercises },
            newId(),
          );
        else if (action.type === "plan") {
          const ids = action.workouts.map(() => newId());
          await Promise.all(
            action.workouts.map(({ name, exercises }, i) =>
              store.put({ kind: "workoutTemplate", name, exercises }, ids[i]),
            ),
          );
          const planId = newId();
          await store.put(
            {
              kind: "workoutPlan",
              name: action.name,
              schedule: action.schedule.map((at) => (at === null ? null : (ids[at] ?? null))),
            },
            planId,
          );
          await activatePlan(store, store.docs(), planId);
        } else {
          const messages = messagesOf(store.docs());
          const asked = messages
            .slice(
              0,
              messages.findIndex((doc) => doc.id === id),
            )
            .reverse()
            .find(({ data: m }) => m.role === "user")?.data.text;
          await store.put(
            {
              kind: "override",
              target: action.target,
              value: action.value,
              from: dayOf(now),
              ...(action.until && { until: action.until }),
              reason: asked?.slice(0, 120),
            },
            `override:${newId()}`,
          );
        }
        const latest = current();
        if (latest)
          await store.put(
            {
              ...latest,
              done: [...(latest.done ?? []), index],
              ...(logged.length > 0 && { logged: { ...latest.logged, [index]: logged } }),
            },
            id,
          );
      } finally {
        confirming.delete(key);
      }
    },
    undo: async (id: string, index: number) => {
      const message = messagesOf(store.docs()).find((doc) => doc.id === id)?.data;
      const ids = message?.logged?.[index];
      if (!message || !ids) return;
      await Promise.all(ids.map((entry) => store.remove({ id: entry })));
      const { [index]: _, ...logged } = message.logged ?? {};
      await store.put(
        { ...message, done: (message.done ?? []).filter((i) => i !== index), logged },
        id,
      );
    },
    rename: (session: string, title: string) =>
      store.put({ kind: "session", title: title.slice(0, 60) }, sessionId(session)),
    clear: async (session = firstSession) => {
      set({ pending: state.pending });
      const own = store.docs().find((doc) => doc.id === sessionId(session));
      await Promise.all(
        [...messagesOf(store.docs(), session), ...(own ? [own] : [])].map(store.remove),
      );
    },
  };
  return coach;
}
