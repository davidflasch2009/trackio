import { describe, expect, it } from "vite-plus/test";
import { mealEstimateChat, parseMealEstimate } from "./mealEstimate.ts";

describe("mealEstimate", () => {
  it("turns the model's totals into foods per 100 g and caps questions at 3", () => {
    const reply = `Sure:
\`\`\`json
{"items":[
  {"name":"Olive oil","grams":"14","kcal":124,"fat":14,"note":"extra virgin"},
  {"name":"","grams":100,"kcal":50},
  {"name":"Rice","grams":0,"kcal":50},
  {"name":"Rice","grams":200,"kcal":-5}
],
"questions":[
  {"id":"fat","question":"Which fat?","options":["None","Butter",3]},
  {"question":"Salt?"},{"id":"c","question":"C?"},{"id":"d","question":"D?"}
]}
\`\`\``;
    const { items, questions } = parseMealEstimate(reply);
    expect(items).toEqual([
      {
        food: { name: "Olive oil", per100g: { kcal: 885.7, protein: 0, carbs: 0, fat: 100 } },
        grams: 14,
        note: "extra virgin",
      },
    ]);
    expect(questions).toEqual([
      { id: "fat", question: "Which fat?", options: ["None", "Butter"] },
      { id: "q1", question: "Salt?", options: [] },
      { id: "c", question: "C?", options: [] },
    ]);
    expect(parseMealEstimate("no json here")).toEqual({ items: [], questions: [] });
  });

  it("sends the photo and, once answered, the previous items with the answers", () => {
    const [, first] = mealEstimateChat(
      { sentence: "", imageDataUrl: "data:image/jpeg;base64,AAA=" },
      "en",
    );
    expect(first?.content).toEqual([
      { type: "text", text: "Estimate the foods and amounts in this meal photo." },
      { type: "image_url", image_url: { url: "data:image/jpeg;base64,AAA=" } },
    ]);
    const previous = [
      {
        food: { name: "Rice", per100g: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 } },
        grams: 200,
      },
    ];
    const [system, user] = mealEstimateChat(
      {
        sentence: "rice",
        previous,
        answers: [{ question: "Which fat?", answer: "1 tbsp butter" }],
      },
      "de",
    );
    expect(system?.content).toContain("empty questions array");
    expect(user?.content).toContain("Which fat? 1 tbsp butter");
    expect(user?.content).toContain('"name":"Rice"');
  });
});

it("reads a recipe page as a dish name and its servings, kept in a sane range", () => {
  const reply = `{"name":"Chili con carne","servings":4,"items":[{"name":"Minced beef","grams":500,"kcal":1250,"protein":100,"carbs":0,"fat":95}],"questions":[]}`;
  expect(parseMealEstimate(reply)).toMatchObject({ name: "Chili con carne", servings: 4 });
  expect(parseMealEstimate(reply.replace('"servings":4', '"servings":0'))).not.toHaveProperty(
    "servings",
  );
  expect(parseMealEstimate(reply.replace('"servings":4', '"servings":"500"')).servings).toBe(50);
});
