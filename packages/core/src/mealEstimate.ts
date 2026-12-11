import type { Chat } from "./account.ts";
import { extractJsonBlock } from "./bloodReport.ts";
import type { Food } from "./diary.ts";
import type { Language } from "./i18n.ts";

export type MealItem = { food: Food; grams: number; note?: string };
export type MealQuestion = { id: string; question: string; options: string[] };
export type MealEstimate = {
  items: MealItem[];
  questions: MealQuestion[];
  name?: string;
  servings?: number;
};

const num = (value: unknown) => {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : value;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
};
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const round1 = (value: number) => Math.round(value * 10) / 10;
const fields = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === "object" && value !== null ? { ...value } : undefined;

export const mealEstimateChat = (
  input: {
    sentence: string;
    imageDataUrl?: string | undefined;
    previous?: MealItem[] | undefined;
    answers?: { question: string; answer: string }[] | undefined;
  },
  language: Language,
): Chat => {
  const answers = input.answers?.filter((a) => a.answer.trim()) ?? [];
  const refine = !!input.previous?.length && answers.length > 0;
  const system = `You estimate food diary entries from a meal description and/or photo.
Return ONLY JSON of this shape:
{"name":"Rice bowl","servings":1,"items":[{"name":"Cooked rice","grams":200,"kcal":260,"protein":5.4,"carbs":56,"fat":0.6,"note":"optional"}],"questions":[{"id":"fat","question":"Which fat, how much?","options":["None","1 tbsp olive oil"]}]}
Rules:
- Names, notes, questions and options in ${language === "de" ? "German (du)" : "English"}.
- Split the meal into components with realistic grams; kcal and macros are totals for those grams.
- "name" is a short dish name. When the text or photo is a recipe (for example a cookbook page), list every ingredient with its grams for the whole recipe and set "servings" to the servings it states, else 1.
- ${
    refine
      ? "The user answered your questions. Return the updated items (add cooking fat, sauce or cheese as own items; note iodised salt) and an empty questions array."
      : "Ask 1 to 3 short questions only about what hides calories or nutrients and is not stated: which cooking fat and how much, iodised salt or not, sauce or cheese included or extra. Give 2 to 4 short options each."
  }`;
  const lines = [
    input.sentence.trim() && `Meal: ${input.sentence.trim()}`,
    refine &&
      `Previous items: ${JSON.stringify(
        input.previous!.map(({ food, grams }) => ({
          name: food.name,
          grams,
          per100g: food.per100g,
        })),
      )}`,
    refine && `Answers:\n${answers.map((a) => `- ${a.question} ${a.answer}`).join("\n")}`,
  ].filter(Boolean);
  const prompt = lines.join("\n\n") || "Estimate the foods and amounts in this meal photo.";
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: input.imageDataUrl
        ? [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: input.imageDataUrl } },
          ]
        : prompt,
    },
  ];
};

export const parseMealEstimate = (reply: string): MealEstimate => {
  const record = fields(extractJsonBlock(reply)) ?? {};
  const list = (value: unknown) =>
    (Array.isArray(value) ? value : []).flatMap((entry: unknown) => {
      const found = fields(entry);
      return found ? [found] : [];
    });
  const items = list(record.items).flatMap((r) => {
    const name = text(r.name);
    const grams = num(r.grams);
    const kcal = num(r.kcal);
    if (!name || !grams || kcal === undefined) return [];
    const per = (value: unknown) => round1(((num(value) ?? 0) * 100) / grams);
    const note = text(r.note);
    return [
      {
        food: {
          name,
          per100g: {
            kcal: per(kcal),
            protein: per(r.protein),
            carbs: per(r.carbs),
            fat: per(r.fat),
          },
        },
        grams: Math.round(grams),
        ...(note && { note }),
      },
    ];
  });
  const questions = list(record.questions)
    .flatMap((r, index) => {
      const question = text(r.question);
      if (!question) return [];
      const options = (Array.isArray(r.options) ? r.options : []).map(text).filter(Boolean);
      return [{ id: text(r.id) || `q${index}`, question, options: options.slice(0, 4) }];
    })
    .slice(0, 3);
  const name = text(record.name);
  const servings = num(record.servings);
  return {
    items,
    questions,
    ...(name && { name: name.slice(0, 80) }),
    ...(servings && servings >= 1 && { servings: Math.round(Math.min(servings, 50)) }),
  };
};
