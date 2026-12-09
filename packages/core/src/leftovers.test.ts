import { describe, expect, it } from "vite-plus/test";
import {
  cookedFactorOf,
  discardLeftover,
  eatLeftover,
  inferCookedPreset,
  leftoverOf,
  noteMentionsCooked,
  openLeftovers,
  parseShareFromNote,
  splitBatch,
  toBaseGrams,
  toCookedGrams,
} from "./leftovers.ts";
import type { Data, Food } from "./diary.ts";
import type { Doc } from "./store.ts";

const pasta: Food = {
  name: "Pasta (dry)",
  per100g: { kcal: 360, protein: 12, carbs: 72, fat: 2 },
};

const doc = (id: string, data: Data, updatedAt = 1): Doc<Data> => ({
  id,
  data,
  updatedAt,
});

describe("leftovers", () => {
  it("converts cooked weight to dry/base grams and splits batches", () => {
    const factor = cookedFactorOf("pasta");
    expect(factor).toBe(2.4);
    expect(toBaseGrams(360, factor)).toBe(150);
    expect(toBaseGrams(150, undefined)).toBe(150);
    expect(toCookedGrams(150, 2.4)).toBe(360);

    expect(splitBatch(150, 1 / 3)).toEqual({ eatenGrams: 50, remainingGrams: 100 });
    expect(splitBatch(150, 1 / 2)).toEqual({ eatenGrams: 75, remainingGrams: 75 });
    expect(splitBatch(150, 1)).toEqual({ eatenGrams: 150, remainingGrams: 0 });
  });

  it("infers cooked preset, cooked state and portion share from food name and note", () => {
    expect(inferCookedPreset("Spaghetti", "")).toBe("pasta");
    expect(inferCookedPreset("Basmati Reis", "")).toBe("rice");
    expect(inferCookedPreset("Hähnchenbrust", "")).toBe("meat");
    expect(inferCookedPreset("Tomato soup", "")).toBeUndefined();

    expect(noteMentionsCooked("cooked pasta, eat a third today and the rest tomorrow")).toBe(true);
    expect(noteMentionsCooked("dry pasta weighed before cooking")).toBe(false);
    expect(noteMentionsCooked("gekochter Reis, Rest morgen")).toBe(true);

    expect(parseShareFromNote("cooked pasta, I eat a third today and the rest tomorrow")).toBe(
      "third",
    );
    expect(parseShareFromNote("Hälfte heute, Rest morgen")).toBe("half");
    expect(parseShareFromNote("eat 1/4 now")).toBe("quarter");
    expect(parseShareFromNote("übrig für später")).toBe("half");
    expect(parseShareFromNote("Hälfte")).toBe("half");
    expect(parseShareFromNote("halbes Glas Öl, nichts übrig")).toBe("half");
    expect(parseShareFromNote("überbacken")).toBeUndefined();
    expect(parseShareFromNote("with olive oil and parmesan")).toBeUndefined();
  });

  it("derives what is left from the entries eaten from a leftover, so deleting one gives grams back", () => {
    const dinner = {
      kind: "food" as const,
      day: "2026-04-10",
      meal: "dinner",
      food: pasta,
      grams: 50,
      note: "cooked pasta, rest tomorrow",
    };
    const open = leftoverOf(dinner, 100, 2.4);
    const docs: Doc<Data>[] = [
      doc("leftover:1", open, 10),
      doc("leftover:future", { ...open, createdDay: "2026-04-12" }, 20),
      doc("leftover:gone", discardLeftover(open), 30),
    ];

    const [item] = openLeftovers(docs, "2026-04-11");
    expect(item).toMatchObject({ grams: 100, cookedGrams: 240, kcal: 360, canHalve: true });
    expect(openLeftovers(docs, "2026-04-11")).toHaveLength(1);

    const half = eatLeftover(item!, 0.5, "2026-04-11", ["breakfast"]);
    expect(half).toMatchObject({ meal: "dinner", grams: 50, leftover: "leftover:1" });
    docs.push(doc("food:1", half));
    expect(openLeftovers(docs, "2026-04-11")[0]).toMatchObject({ grams: 50, canHalve: true });

    docs.push(
      doc("food:2", eatLeftover(openLeftovers(docs, "2026-04-11")[0]!, 1, "2026-04-11", [])),
    );
    expect(openLeftovers(docs, "2026-04-11")).toEqual([]);

    docs.pop();
    expect(openLeftovers(docs, "2026-04-11")[0]?.grams).toBe(50);
  });
});
