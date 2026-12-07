import { describe, expect, it } from "vite-plus/test";
import {
  cookedFactorOf,
  discardLeftover,
  inferCookedPreset,
  leftoverKcal,
  noteMentionsCooked,
  openLeftovers,
  parseShareFromNote,
  splitBatch,
  takeLeftover,
  toBaseGrams,
  toCookedGrams,
  type Leftover,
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
    expect(toBaseGrams(360, true, factor)).toBe(150);
    expect(toBaseGrams(150, false, factor)).toBe(150);
    expect(toCookedGrams(150, factor)).toBe(360);

    expect(splitBatch(150, 1 / 3)).toEqual({ eatenGrams: 50, remainingGrams: 100 });
    expect(splitBatch(150, 1 / 2)).toEqual({ eatenGrams: 75, remainingGrams: 75 });
    expect(splitBatch(150, 1)).toEqual({ eatenGrams: 150, remainingGrams: 0 });
  });

  it("infers cooked preset, cooked state and portion share from food name and note", () => {
    expect(inferCookedPreset("Spaghetti", "")).toBe("pasta");
    expect(inferCookedPreset("Basmati Reis", "")).toBe("rice");
    expect(inferCookedPreset("Hähnchenbrust", "")).toBe("meat");

    expect(noteMentionsCooked("cooked pasta, eat a third today and the rest tomorrow")).toBe(true);
    expect(noteMentionsCooked("dry pasta weighed before cooking")).toBe(false);
    expect(noteMentionsCooked("gekochter Reis, Rest morgen")).toBe(true);

    expect(parseShareFromNote("cooked pasta, I eat a third today and the rest tomorrow")).toBe(
      "third",
    );
    expect(parseShareFromNote("Hälfte heute, Rest morgen")).toBe("half");
    expect(parseShareFromNote("eat 1/4 now")).toBe("quarter");
    expect(parseShareFromNote("with olive oil and parmesan")).toBeUndefined();
  });

  it("tracks open leftovers across days, partial portions, completion and discard", () => {
    const open: Leftover = {
      kind: "leftover",
      food: pasta,
      totalGrams: 150,
      remainingGrams: 100,
      cookedFactor: 2.4,
      createdDay: "2026-04-10",
      meal: "dinner",
      note: "cooked pasta, rest tomorrow",
      status: "open",
    };
    const docs: Doc<Data>[] = [
      doc("leftover:1", open, 10),
      doc("leftover:future", { ...open, createdDay: "2026-04-12" }, 20),
      doc("leftover:done", { ...open, status: "done", remainingGrams: 0 }, 30),
    ];

    expect(openLeftovers(docs, "2026-04-11").map((d) => d.id)).toEqual(["leftover:1"]);
    expect(leftoverKcal(open)).toBe(360);

    const half = takeLeftover(open, 50);
    expect(half.eatenGrams).toBe(50);
    expect(half.next.remainingGrams).toBe(50);
    expect(half.next.status).toBe("open");

    const rest = takeLeftover(half.next, 50);
    expect(rest.eatenGrams).toBe(50);
    expect(rest.next.remainingGrams).toBe(0);
    expect(rest.next.status).toBe("done");

    const discarded = discardLeftover(open);
    expect(discarded.status).toBe("discarded");
    expect(discarded.remainingGrams).toBe(0);
  });
});
