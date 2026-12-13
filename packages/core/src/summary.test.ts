import { expect, test } from "vite-plus/test";
import type { Data } from "./diary.ts";
import { profileId } from "./goals.ts";
import { settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { nutrientGaps, summary, summaryMarkdown } from "./summary.ts";
import { metric } from "./units.ts";

const doc = (id: string, data: Data): Doc<Data> => ({ id, updatedAt: 1, data });
const oats = { name: "Oats", per100g: { kcal: 370, protein: 13, carbs: 59, fat: 7 } };
const now = new Date("2026-12-04T16:15:00Z");

const basics = [
  doc(profileId, {
    kind: "profile",
    height: 182,
    born: 2002,
    sex: "male",
    activity: "medium",
    aim: "lose",
    targets: { protein: 170 },
    targetWeight: 76,
    diet: "vegetarian",
    pattern: "fasting",
    about: { allergies: "peanuts", dislikes: "" },
    training: { experience: "returning", days: 3, injuries: "left knee" },
  }),
  doc("w1", { day: "2026-11-26", kind: "weight", kg: 82 }),
  doc("w2", { day: "2026-12-01", kind: "weight", kg: 81.5 }),
  doc("w3", { day: "2026-12-03", kind: "weight", kg: 81.2 }),
  doc("f1", { day: "2026-12-04", kind: "food", meal: "lunch", food: oats, grams: 80 }),
  doc("f2", { day: "2026-12-03", kind: "food", meal: "lunch", food: oats, grams: 500 }),
  doc("h1", { day: "2026-12-04", kind: "water", ml: 500 }),
];

const extras = [
  doc("journal:2026-12-03", { kind: "journal", day: "2026-12-03", mood: 4, text: "First snow" }),
  doc("override:a", {
    kind: "override",
    target: "kcal",
    value: 2400,
    from: "2026-12-04",
    until: "2026-12-06",
    reason: "Vacation",
  }),
  doc("note:a", { kind: "note", text: "Knee hurts", until: "2026-12-06" }),
  doc("memory:a", { kind: "memory", text: "Works night shifts", at: 1 }),
  doc("b1", {
    day: "2026-12-04",
    kind: "bowel",
    time: "08:10",
    consistency: "normal",
    bristol: 4,
  }),
  doc("b2", { day: "2026-12-01", kind: "bowel", time: "09:00", consistency: "hard" }),
  doc("u1", { day: "2026-12-04", kind: "urine", time: "07:30", amount: "normal", color: "dark" }),
  doc("health:2026-12-04", {
    kind: "health",
    day: "2026-12-04",
    bed: "23:30",
    wake: "07:00",
    rested: 3,
    status: "cold",
    symptoms: "sore throat",
    caffeine: ["08:00"],
    sex: ["21:00"],
    sexNote: "with partner",
  }),
  doc("s1", {
    kind: "supplement",
    name: "Vitamin D",
    dose: 1,
    form: "capsule",
    timing: "fatty",
    every: 1,
    ingredients: [{ name: "D3", amount: 25, unit: "µg", nutrient: "vitaminD" }],
    periods: [{ from: "2026-11-01" }],
  }),
  doc("s2", {
    kind: "supplement",
    name: "Iron",
    dose: 1,
    form: "tablet",
    timing: "any",
    every: 2,
    ingredients: [],
    periods: [{ from: "2026-10-01", to: "2026-11-01" }],
  }),
  doc("intake:s1:2026-12-04", {
    kind: "intake",
    day: "2026-12-04",
    supplement: "s1",
    doses: 1,
    at: 1,
  }),
  doc("blood1", {
    kind: "blood",
    day: "2026-06-01",
    results: [{ marker: "ferritin", value: 10, unit: "µg/L", low: 30 }],
  }),
  doc("blood2", {
    kind: "blood",
    day: "2026-11-20",
    lab: "Lab X",
    advice: "Vitamin D 2000 IU daily",
    nextCheck: "2027-02-20",
    results: [
      { marker: "ferritin", value: 25, unit: "µg/L", low: 30, high: 400 },
      { marker: "ldl", unit: "mg/dL" },
    ],
  }),
  doc("checkin:2026-11-29", {
    kind: "checkin",
    day: "2026-11-29",
    status: "done",
    scales: { energy: 2, stress: 4 },
    plan: { travel: "Vienna on Friday" },
    followUps: { illness: "Fully recovered since Thursday" },
  }),
  doc("checkin:2026-11-22", {
    kind: "checkin",
    day: "2026-11-22",
    status: "skipped",
    scales: {},
    plan: {},
  }),
  doc("wo1", {
    kind: "workout",
    day: "2026-12-03",
    sport: "strength",
    name: "Push",
    startedAt: 1000,
    durationSec: 2700,
    entries: [
      {
        exerciseId: "ex_bankdruecken",
        exerciseName: "Bench Press",
        sets: [{ weightKg: 80, reps: 8, done: true }],
      },
    ],
    check: { effort: 8, focus: 6, joints: "knee" },
  }),
  doc("drink1", {
    kind: "drink",
    day: "2026-12-03",
    drinkType: "beer",
    name: "Beer",
    volumeMl: 500,
    abv: 5,
  }),
  doc("habit1", { kind: "habit", name: "Stretch", goal: "build", perWeek: 7, from: "2026-12-01" }),
  doc("habitDay:habit1:2026-12-04", {
    kind: "habitDay",
    habit: "habit1",
    day: "2026-12-04",
    count: 1,
  }),
  doc("screentime:2026-12-04", {
    kind: "screentime",
    day: "2026-12-04",
    entries: [{ minutes: 60, source: "manual" }],
  }),
  doc("todo:1", {
    kind: "todo",
    title: "Book blood test",
    category: "blood",
    due: "2026-12-20",
  }),
  doc("leftover1", {
    kind: "leftover",
    food: { name: "Pasta", per100g: { kcal: 360, protein: 12, carbs: 72, fat: 2 } },
    remainingGrams: 100,
    cookedFactor: 2.4,
    createdDay: "2026-12-03",
    note: "cooked pasta, rest tomorrow",
    status: "open",
  }),
];

const sectionOf: Record<Data["kind"], string | undefined> = {
  profile: "user_baseline_profile",
  weight: "weight_and_digestion_summary",
  bowel: "weight_and_digestion_summary",
  food: "today_context",
  water: "today_context",
  urine: "today_context",
  health: "today_context",
  supplement: "active_supplements",
  intake: "active_supplements",
  blood: "latest_blood_test",
  checkin: "latest_checkin",
  challenge: undefined,
  habit: "habits",
  habitDay: "habits",
  screentime: "screen_time_last_7d",
  photo: undefined,
  todo: "upcoming_todos",
  workout: "workouts_last_7d",
  drink: "alcohol_last_7d",
  leftover: "today_context",
  exercise: undefined,
  workoutTemplate: undefined,
  workoutPlan: undefined,
  settings: undefined,
  sharing: undefined,
  product: undefined,
  recipe: undefined,
  message: undefined,
  session: undefined,
  override: "user_baseline_profile",
  note: "user_baseline_profile",
  journal: "journal_last_7d",
  weather: undefined,
  memory: "user_baseline_profile",
};

test("summary leaves out what was never logged", () => {
  expect(summary([], "2026-12-04", now)).toEqual({
    export_meta: {
      app: "Trackio",
      schema_version: "1.0.0",
      generated_at: "2026-12-04T16:15:00.000Z",
    },
    user_baseline_profile: {
      activity: "light",
      goal: "maintain",
      daily_targets: {
        calories_kcal: 2000,
        protein_g: 100,
        carbs_g: 250,
        fat_g: 70,
        water_ml: 2500,
      },
    },
    today_context: {
      date: "2026-12-04",
      nutrition_logged: {
        calories_kcal: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        open_calories_kcal: 2000,
        open_protein_g: 100,
        foods: [],
      },
      water_ml: 0,
    },
  });
});

test("summary carries profile, goals, the weight trend and the day's food and water", () => {
  const docs = basics;
  const s = summary(docs, "2026-12-04", now);
  expect(s.user_baseline_profile).toMatchObject({
    age: 24,
    sex: "male",
    height_cm: 182,
    goal: "fat_loss",
    target_weight_kg: 76,
    diet: "vegetarian",
    eating_pattern: "fasting",
    daily_targets: { protein_g: 170 },
  });
  expect(s.user_baseline_profile.about).toEqual({ allergies: "peanuts" });
  expect(s.user_baseline_profile.training).toEqual({
    experience: "returning",
    days: 3,
    injuries: "left knee",
  });
  expect(s.weight_and_digestion_summary).toEqual({
    latest_weight_kg: 81.2,
    latest_weight_date: "2026-12-03",
    rolling_7d_avg_kg: 81.35,
    previous_7d_avg_kg: 82,
    weekly_delta_kg: -0.65,
  });
  expect(s.today_context.nutrition_logged).toMatchObject({
    calories_kcal: 296,
    protein_g: 10,
    foods: [{ meal: "Lunch", name: "Oats", grams: 80, calories_kcal: 296 }],
  });
  expect(s.today_context.water_ml).toBe(500);

  const markdown = summaryMarkdown(s);
  expect(markdown).toContain("## User baseline profile\n\n- Age: 24\n");
  expect(markdown).toContain("  - Protein g: 170\n");
  expect(markdown).toContain("- About:\n  - Allergies: peanuts\n- Daily targets");
  expect(markdown).toContain(
    "- Foods:\n    - Meal: Lunch, Name: Oats, Grams: 80, Calories kcal: 296\n",
  );
  expect(markdown).not.toContain("[object Object]");
  expect(summaryMarkdown(summary([], "2026-12-04", now))).toContain("  - Foods: none\n");
});

test("summary carries digestion, sleep and health, supplements, the latest blood test and check-in", () => {
  const docs = extras;
  const s = summary(docs, "2026-12-04", now);
  expect(JSON.stringify(s)).not.toMatch(/21:00|partner/);
  expect(s.today_context).toMatchObject({
    bowel_movements: [{ time: "08:10", consistency: "normal", bristol: 4 }],
    urine: [{ time: "07:30", amount: "normal", color: "dark" }],
    sleep_and_health: {
      sleep_hours: 7.5,
      rested_1_to_10: 3,
      status: "cold",
      symptoms: "sore throat",
      caffeine_at: ["08:00"],
    },
    open_leftovers: [
      {
        name: "Pasta",
        remaining_grams: 100,
        remaining_cooked_grams: 240,
        calories_remaining_kcal: 360,
        created_day: "2026-12-03",
        note: "cooked pasta, rest tomorrow",
      },
    ],
  });
  expect(s.weight_and_digestion_summary).toEqual({ bowel_movements_last_7d: 2 });
  expect(s.active_supplements?.list).toEqual([
    {
      name: "Vitamin D",
      taken_today_doses: 1,
      dose: 1,
      form: "capsule",
      timing: "fatty",
      every_days: 1,
      ingredients: [{ name: "D3", amount: 25, unit: "µg" }],
    },
  ]);
  expect(summaryMarkdown(s)).toContain("- List:\n  - Name: Vitamin D, Taken today doses: 1,");
  expect(s.latest_blood_test).toEqual({
    date: "2026-11-20",
    lab: "Lab X",
    doctor_advice: "Vitamin D 2000 IU daily",
    next_check: "2027-02-20",
    results: [{ marker: "Ferritin", value: 25, unit: "µg/L", low: 30, high: 400, flag: "low" }],
    out_of_range: [
      {
        marker: "Ferritin",
        date: "2026-11-20",
        value: 25,
        unit: "µg/L",
        low: 30,
        high: 400,
        flag: "low",
      },
    ],
    trends: [
      {
        marker: "Ferritin",
        date: "2026-11-20",
        value: 25,
        unit: "µg/L",
        previous_date: "2026-06-01",
        previous_value: 10,
        previous_unit: "µg/L",
        direction: "up",
      },
    ],
    cues: [
      "Ferritin is low (25 µg/L) — focus on iron-rich meals with vitamin C and discuss supplementation with your doctor.",
    ],
  });
  expect(s.latest_checkin).toEqual({
    date: "2026-11-29",
    scales_1_to_10: { energy: 2, stress: 4 },
    plans: { travel: "Vienna on Friday" },
    follow_ups: {
      "You were unwell this week — are you fully recovered before going back to full training?":
        "Fully recovered since Thursday",
    },
  });
  expect(s.sleep_summary).toMatchObject({
    nights_logged_7d: 1,
    avg_hours_7d: 7.5,
    poor_sleep_last_night: true,
    suggested_tip_today: "caffeineCutoff",
  });
  expect(s.training_analysis).toMatchObject({
    in_calorie_deficit: false,
    high_stress_or_poor_sleep: true,
    illness: "cold",
    suggested_nudges: ["illnessRest"],
  });
  expect(s.illness_and_recovery).toMatchObject({
    phase: "sick",
    sick_days_in_episode: 1,
    had_fever: false,
    last_sick_day: "2026-12-04",
  });
  expect(s.alcohol_last_7d).toMatchObject({
    drinks: 1,
    grams: 19.7,
    standard_drinks: 1.6,
    alcohol_free_days: 6,
    trend: "up",
  });
  expect(s.workouts_last_7d).toEqual({
    sessions: 1,
    working_sets: 1,
    volume_kg: 640,
    duration_min: 45,
    by_sport: [{ sport: "strength", sessions: 1, duration_min: 45 }],
    recent: [
      {
        date: "2026-12-03",
        sport: "strength",
        name: "Push",
        duration_min: 45,
        working_sets: 1,
        volume_kg: 640,
        exercises: "Bench Press",
        check_1_to_10: { effort: 8, focus: 6 },
        joint_pain: "knee",
      },
    ],
  });
  expect(summaryMarkdown(s)).toContain("## Latest blood test\n\n- Date: 2026-11-20\n");
  expect(summaryMarkdown(s)).not.toContain("undefined");
  expect(summary([], "2026-12-04", now)).not.toHaveProperty("latest_blood_test");
});

test("summary carries every kind of doc that sectionOf names", () => {
  const docs = [...basics, ...extras];
  const carried = Object.entries(sectionOf).flatMap(([kind, section]) =>
    section ? [{ kind, section }] : [],
  );
  const s = summary(docs, "2026-12-04", now);
  expect(new Set(docs.map(({ data }) => data.kind))).toEqual(new Set(carried.map((c) => c.kind)));
  for (const { section } of carried) expect(s).toHaveProperty(section);
});

test("summary carries the notes that still count", () => {
  const notes = [
    doc("note:a", { kind: "note", text: "Lactose intolerant" }),
    doc("note:b", { kind: "note", text: "Knee hurts", until: "2026-12-06" }),
    doc("note:c", { kind: "note", text: "Night shift", until: "2026-12-01" }),
  ];
  expect(summary(notes, "2026-12-04", now).user_baseline_profile.notes_from_user).toEqual([
    "Lactose intolerant",
    "Knee hurts (until 2026-12-06)",
  ]);
});

test("nutrientGaps flags 14-day gaps from tracked foods and skips nutrients already high in blood", () => {
  const lowIronFood = {
    name: "Toast",
    per100g: { kcal: 250, protein: 8, carbs: 48, fat: 3, iron: 2, vitaminD: 0.5 },
  };
  const docs: Doc<Data>[] = [
    doc("f1", {
      day: "2026-12-01",
      kind: "food",
      meal: "breakfast",
      food: lowIronFood,
      grams: 100,
    }),
    doc("f2", {
      day: "2026-12-02",
      kind: "food",
      meal: "breakfast",
      food: lowIronFood,
      grams: 100,
    }),
    doc("f3", {
      day: "2026-12-04",
      kind: "food",
      meal: "breakfast",
      food: lowIronFood,
      grams: 100,
    }),
    doc("b1", {
      kind: "blood",
      day: "2026-12-01",
      results: [{ marker: "vitaminD", value: 120, unit: "ng/mL", low: 30, high: 100 }],
    }),
  ];
  const gaps = nutrientGaps(docs, "2026-12-04");
  expect(gaps.map((g) => g.nutrient)).toEqual(["iron"]);
  expect(summary(docs, "2026-12-04", now).nutrient_gaps_14d).toEqual({
    list: [
      {
        nutrient: "iron",
        daily_avg: 2,
        reference: 14,
        unit: "mg",
        percent_of_reference: 14,
        days_tracked: 3,
      },
    ],
  });
});

test("summary includes today's weather only when it matches the requested day", () => {
  const weather = {
    day: "2026-12-04",
    fetchedAt: 1000,
    location: "Vienna, Austria",
    lat: 48.21,
    lon: 16.37,
    tempC: 9,
    highC: 11,
    lowC: 4,
    precipitationMm: 5.2,
    precipitationProb: 75,
    code: 61,
    condition: "rain" as const,
    tomorrow: { highC: 14, lowC: 6, precipitationProb: 15, condition: "clear" as const },
  };
  expect(summary([], "2026-12-04", now, weather).today_context.weather).toEqual({
    location: "Vienna, Austria",
    condition: "rain",
    temp_c: 9,
    high_c: 11,
    low_c: 4,
    precipitation_mm: 5.2,
    precipitation_prob_pct: 75,
    tomorrow_condition: "clear",
    tomorrow_high_c: 14,
    tomorrow_low_c: 6,
    tomorrow_precipitation_prob_pct: 15,
    cue: "rainIndoor",
  });
  expect(summary([], "2026-12-05", now, weather).today_context).not.toHaveProperty("weather");
});

test("summary marks foods eaten at a social occasion", () => {
  const cake = { name: "Birthday cake", per100g: { kcal: 400, protein: 5, carbs: 50, fat: 20 } };
  const docs = [
    doc("f1", {
      day: "2026-12-04",
      kind: "food",
      meal: "snack",
      food: cake,
      grams: 100,
      social: true,
    }),
  ];
  expect(summary(docs, "2026-12-04", now).today_context.nutrition_logged.foods).toMatchObject([
    { name: "Birthday cake", calories_kcal: 400, social: true },
  ]);
});

test("summary names the training days of the active workout plan", () => {
  const plan = doc("plan:a", {
    kind: "workoutPlan",
    name: "Upper/Lower",
    schedule: ["Upper", null, null, "Lower", null, null, null],
    active: true,
  });
  expect(summary([plan], "2026-12-04", now).active_workout_plan).toEqual({
    name: "Upper/Lower",
    training_days: { Monday: "Upper", Thursday: "Lower" },
  });
});

const quitHabit = (id: string, coach?: false) =>
  doc(id, { kind: "habit", name: id, goal: "quit", perWeek: 0, from: "2026-12-01", coach });

test("summary leaves out habits the coach may not see", () => {
  const s = summary([quitHabit("shown"), quitHabit("private", false)], "2026-12-04", now);
  expect(s.habits?.list).toEqual([
    {
      name: "shown",
      goal: "quit",
      max_times_per_week: 0,
      today_count: 0,
      this_week_count: 0,
      on_track: true,
      streak_days: 4,
    },
  ]);
  expect(summary([quitHabit("private", false)], "2026-12-04", now)).not.toHaveProperty("habits");
});

test("summary includes screen time today and 7-day trend", () => {
  const docs: Doc<Data>[] = [
    doc("settings", {
      kind: "settings",
      theme: "auto",
      accent: "#007aff",
      nutrients: [],
      units: metric,
      meals: [],
      urineCheck: false,
      checkinDay: 0,
      dailyScreenLimit: 120,
    }),
    doc("screentime:2026-11-26", {
      kind: "screentime",
      day: "2026-11-26",
      entries: [{ minutes: 180, source: "manual" }],
    }),
    doc("screentime:2026-12-04", {
      kind: "screentime",
      day: "2026-12-04",
      entries: [{ minutes: 140, source: "session", breaks: 2 }],
    }),
  ];
  const s = summary(docs, "2026-12-04", now);
  expect(s.today_context.screen_time).toEqual({
    minutes: 140,
    eye_breaks: 2,
    daily_limit_minutes: 120,
    limit_reached: true,
  });
  expect(s.screen_time_last_7d).toEqual({
    days_logged: 1,
    daily_avg_minutes: 140,
    previous_7d_avg_minutes: 180,
    trend: "down",
    daily_limit_minutes: 120,
    days_within_limit: 0,
  });
});

test("summary includes tracker recovery and readiness metrics", () => {
  const docs: Doc<Data>[] = [
    doc("health:2026-12-04", {
      kind: "health",
      day: "2026-12-04",
      tracker: {
        source: "apple_health",
        restingHr: 54,
        hrvMs: 72,
        vo2Max: 48.5,
        spo2Pct: 98,
        activeKcal: 610,
      },
    }),
  ];
  const s = summary(docs, "2026-12-04", now);
  expect(s.today_context.sleep_and_health).toMatchObject({
    resting_hr_bpm: 54,
    hrv_ms: 72,
    vo2_max: 48.5,
    spo2_pct: 98,
    active_kcal: 610,
  });
  expect(s.recovery_and_readiness_7d).toEqual({
    days_tracked: 1,
    avg_resting_hr_bpm: 54,
    avg_hrv_ms: 72,
    avg_active_kcal: 610,
    avg_vo2_max: 48.5,
    avg_spo2_pct: 98,
  });
});

test("summary carries the last 7 journal entries unless the coach may not read them", () => {
  const entry = (day: string, data: { mood?: 1 | 2 | 3 | 4 | 5; text?: string }) =>
    doc(`journal:${day}`, { kind: "journal", day, ...data });
  const docs = [
    entry("2026-12-04", { mood: 2, text: "  Tired  " }),
    entry("2026-12-02", { text: "x".repeat(700) }),
    entry("2026-12-01", { text: " " }),
    entry("2026-11-27", { mood: 5 }),
  ];
  expect(summary(docs, "2026-12-04", now).journal_last_7d).toEqual({
    entries: [
      { date: "2026-12-04", mood_1_to_5: 2, text: "Tired" },
      { date: "2026-12-02", text: "x".repeat(600) },
    ],
  });
  const off = doc("settings", { ...settingsOf([]), journalCoach: false });
  expect(summary([...docs, off], "2026-12-04", now)).not.toHaveProperty("journal_last_7d");
});
