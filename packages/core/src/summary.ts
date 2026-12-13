import { alcoholSummary } from "./alcohol.ts";
import {
  bloodCueText,
  bloodSummary,
  bloodTests,
  flagOf,
  markerName,
  type MarkerId,
} from "./blood.ts";
import { checkinsOf, followUps } from "./checkin.ts";
import { bowelsOn, onDay, shiftDay, total, waterMl, type Data } from "./diary.ts";
import { eatenOn, goalsOf, overridesFrom, targetKg } from "./goals.ts";
import {
  healthOn,
  illnessState,
  ratings,
  sickDayGoals,
  sleepSummary,
  sleepTip,
  sleptHours,
} from "./health.ts";
import { habitsOn } from "./habits.ts";
import { trackerSummary7d } from "./healthImport.ts";
import { screenSummary } from "./screentime.ts";
import { todosOf } from "./todos.ts";
import { openLeftovers } from "./leftovers.ts";
import { notesOn } from "./notes.ts";
import { memoriesOf } from "./memory.ts";
import { nutrients, references, type Extra } from "./nutrients.ts";
import { mealName, settingsOf } from "./settings.ts";
import { goalProgress } from "./progress.ts";
import { cycleOn } from "./cycle.ts";
import type { Doc } from "./store.ts";
import { translator } from "./i18n.ts";
import {
  fromSupplements,
  intakesOf,
  periodOn,
  supplementsOf,
  withSupplements,
} from "./supplements.ts";
import { latestWeight, weekTrend } from "./weight.ts";
import { metric } from "./units.ts";
import {
  derivedPace,
  weeklySportBreakdown,
  weeklyWorkoutSummary,
  workoutStats,
  activePlanOf,
} from "./workouts.ts";
import { trainingAnalysis, trainingNudges } from "./trainingCoach.ts";
import { weatherCue, type WeatherSnapshot } from "./weather.ts";
import { journalOn } from "./journal.ts";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const goal = { lose: "fat_loss", keep: "maintain", gain: "muscle_gain" } as const;
const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const journalChars = 600;
const t = translator("en");

const gapNutrients = [
  "fiber",
  "omega3",
  "iron",
  "calcium",
  "magnesium",
  "potassium",
  "zinc",
  "folate",
  "vitaminB12",
  "vitaminC",
  "vitaminD",
] as const satisfies readonly Extra[];

const bloodMarkerOf: Partial<Record<Extra, MarkerId>> = {
  vitaminD: "vitaminD",
  iron: "ferritin",
  calcium: "calcium",
  magnesium: "magnesium",
  potassium: "potassium",
  zinc: "zinc",
  vitaminB12: "vitaminB12",
  folate: "folate",
};

export type NutrientGap = {
  nutrient: Extra;
  avg: number;
  reference: number;
  unit: string;
  percent: number;
  days: number;
};

export const nutrientGaps = (docs: Doc<Data>[], day: string, windowDays = 14): NutrientGap[] => {
  const sums: Partial<Record<Extra, number>> = {};
  const counts: Partial<Record<Extra, number>> = {};
  for (let i = 0; i < windowDays; i++) {
    const d = shiftDay(day, -i);
    const foods = onDay(docs, d, "food");
    if (foods.length === 0) continue;
    const supp = fromSupplements(docs, d);
    const combined = withSupplements(total(foods), supp);
    for (const n of gapNutrients) {
      const recorded =
        foods.some(({ data }) => data.food.per100g[n] !== undefined) || supp[n] !== undefined;
      if (!recorded) continue;
      sums[n] = (sums[n] ?? 0) + (combined[n] ?? 0);
      counts[n] = (counts[n] ?? 0) + 1;
    }
  }
  const highBlood = new Set(
    bloodSummary(docs, day)
      .outOfRange.filter((r) => r.flag === "high")
      .map((r) => r.marker),
  );
  return gapNutrients
    .flatMap((n) => {
      const days = counts[n] ?? 0;
      if (days < 3) return [];
      const marker = bloodMarkerOf[n];
      if (marker && highBlood.has(marker)) return [];
      const avg = (sums[n] ?? 0) / days;
      const reference = references[n];
      const percent = Math.round((avg / reference) * 100);
      return percent < 70
        ? [{ nutrient: n, avg: round(avg, 1), reference, unit: nutrients[n].unit, percent, days }]
        : [];
    })
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 6);
};

export const summary = (
  docs: Doc<Data>[],
  day: string,
  now: Date,
  weather?: WeatherSnapshot | null,
) => {
  const illness = illnessState(docs, day);
  const { profile, goals: baseGoals } = goalsOf(docs, day);
  const goals = sickDayGoals(baseGoals, illness);
  const changes = overridesFrom(docs, day);
  const notes = notesOn(docs, day);
  const memories = memoriesOf(docs);
  const settings = settingsOf(docs);
  const progress = goalProgress(docs, day);
  const plan = activePlanOf(docs);
  const cycle = settings.cycleCoach ? cycleOn(docs, day) : undefined;
  const journal =
    settings.journalCoach === false
      ? []
      : Array.from({ length: 7 }, (_, i) => shiftDay(day, -i)).flatMap((date) => {
          const entry = journalOn(docs, date)?.data;
          const text = entry?.text?.trim().slice(0, journalChars);
          return entry?.mood || text
            ? [{ date, ...(entry?.mood && { mood_1_to_5: entry.mood }), ...(text && { text }) }]
            : [];
        });
  const foods = onDay(docs, day, "food");
  const eaten = eatenOn(docs, day);
  const alcohol = alcoholSummary(docs, day, settings.weeklyDrinkLimit);
  const screenTime = screenSummary(docs, day, settings.dailyScreenLimit);
  const leftovers = openLeftovers(docs, day);
  const latest = latestWeight(docs, day);
  const trend = weekTrend(docs, day);
  const before =
    trend.kg !== undefined && trend.delta !== undefined ? trend.kg - trend.delta : undefined;
  const bowelsWeek = Array.from({ length: 7 }, (_, i) => bowelsOn(docs, shiftDay(day, -i))).flat();
  const health = healthOn(docs, day);
  const sleep = health.sleepHours ?? sleptHours(health);
  const healthToday = {
    sleep_hours: sleep === undefined ? undefined : round(sleep, 1),
    sleep_score: health.sleepScore,
    [`rested_1_to_${ratings.length}`]: health.rested,
    steps: health.steps,
    status: health.status,
    fever_c: health.feverC === undefined ? undefined : round(health.feverC, 1),
    vomiting_at: health.vomiting?.length ? health.vomiting : undefined,
    diarrhea_count: health.diarrhea || undefined,
    doctor_visit: health.doctorVisit || undefined,
    doctor_note: health.doctorNote?.trim() || undefined,
    symptoms: health.symptoms,
    medication: health.medication,
    caffeine_at: health.caffeine?.length ? health.caffeine : undefined,
    ...(health.tracker && {
      resting_hr_bpm: health.tracker.restingHr,
      avg_hr_bpm: health.tracker.avgHr,
      hrv_ms: health.tracker.hrvMs,
      active_kcal: health.tracker.activeKcal,
      vo2_max: health.tracker.vo2Max,
      spo2_pct: health.tracker.spo2Pct,
      stress_0_to_100: health.tracker.stress,
      body_temp_c: health.tracker.bodyTempC,
      sleep_stages_min: health.tracker.sleepStages,
    }),
  };
  const tracker7d = trackerSummary7d(docs, day);
  const supplements = supplementsOf(docs);
  const active = supplements.filter(({ data }) => periodOn(data, day));
  const blood = bloodTests(docs).find(({ data }) => data.day <= day)?.data;
  const bloodInfo = bloodSummary(docs, day);
  const gaps = nutrientGaps(docs, day);
  const earlierAdvice = bloodInfo.doctorAdvice.filter(
    (entry) =>
      !(blood?.advice?.trim() && entry.day === blood.day && entry.advice === blood.advice.trim()),
  );
  const target = targetKg(profile);
  const about = Object.fromEntries(
    Object.entries(profile.about ?? {}).filter(([, text]) => text?.trim()),
  );
  const checkin = checkinsOf(docs)
    .reverse()
    .find((c) => c.status === "done" && c.day <= day);
  const checkinFollowUps = Object.fromEntries(
    followUps.flatMap((key) => {
      const answer = checkin?.followUps?.[key]?.trim();
      return answer ? [[t(`followup.${key}`), answer]] : [];
    }),
  );
  const habits = habitsOn(docs, day).filter(({ habit }) => habit.coach !== false);
  const openTodos = todosOf(docs).open.slice(0, 15);
  const training = weeklyWorkoutSummary(docs, day);
  const bySport = weeklySportBreakdown(docs, day, 7);
  const trainInfo = trainingAnalysis(docs, day);
  const trainNudges = trainingNudges(docs, day, "en");
  const sleep7 = sleepSummary(docs, day, 7);
  const sleep14 = sleepSummary(docs, day, 14);
  const dailySleepTip = sleepTip(docs, day, sleep14, sleep7);
  const todayWeather = weather && weather.day === day ? weather : undefined;
  const todayWeatherCue = todayWeather ? weatherCue(todayWeather) : undefined;
  return {
    export_meta: { app: "Trackio", schema_version: "1.0.0", generated_at: now.toISOString() },
    user_baseline_profile: {
      ...(profile.born && { age: Number(day.slice(0, 4)) - profile.born }),
      ...(profile.sex && { sex: profile.sex }),
      ...(profile.height && { height_cm: round(profile.height) }),
      activity: profile.activity,
      goal: goal[profile.aim],
      ...(target && { target_weight_kg: round(target, 2) }),
      ...(profile.diet && { diet: profile.diet }),
      ...(profile.pattern && { eating_pattern: profile.pattern }),
      ...(Object.keys(about).length > 0 && { about }),
      ...(changes.length > 0 && {
        goal_changes: changes.map(({ data }) => ({
          goal: data.target,
          value: data.value,
          from: data.from,
          until: data.until,
          reason: data.reason,
        })),
      }),
      ...(notes.length > 0 && {
        notes_from_user: notes.map(({ data }) =>
          data.until ? `${data.text} (until ${data.until})` : data.text,
        ),
      }),
      ...(memories.length > 0 && {
        remembered_from_chats: memories.slice(-30).map(({ data }) => data.text),
      }),
      daily_targets: {
        calories_kcal: round(goals.kcal),
        protein_g: round(goals.protein),
        carbs_g: round(goals.carbs),
        fat_g: round(goals.fat),
        water_ml: round(goals.waterMl),
      },
      ...(profile.training &&
        Object.keys(profile.training).length > 0 && {
          training: profile.training,
        }),
    },
    ...((progress.days_with_food_logged > 0 || progress.workouts > 0) && {
      goal_progress_7d: progress,
    }),
    ...((latest || bowelsWeek.length > 0) && {
      weight_and_digestion_summary: {
        ...(latest && { latest_weight_kg: round(latest.kg, 2), latest_weight_date: latest.day }),
        ...(trend.kg !== undefined && { rolling_7d_avg_kg: round(trend.kg, 2) }),
        ...(before !== undefined && { previous_7d_avg_kg: round(before, 2) }),
        ...(trend.delta !== undefined && { weekly_delta_kg: round(trend.delta, 2) }),
        ...(bowelsWeek.length > 0 && { bowel_movements_last_7d: bowelsWeek.length }),
      },
    }),
    today_context: {
      date: day,
      nutrition_logged: {
        calories_kcal: round(eaten.kcal),
        protein_g: round(eaten.protein),
        carbs_g: round(eaten.carbs),
        fat_g: round(eaten.fat),
        open_calories_kcal: round(goals.kcal - eaten.kcal),
        open_protein_g: round(goals.protein - eaten.protein),
        foods: foods.map(({ data }) => {
          const item: {
            meal: string;
            name: string;
            grams: number;
            calories_kcal: number;
            note?: string;
            social?: true;
          } = {
            meal: mealName(t, settings, data.meal),
            name: data.food.name,
            grams: round(data.grams),
            calories_kcal: round((data.food.per100g.kcal * data.grams) / 100),
          };
          if (data.note) item.note = data.note;
          if (data.social) item.social = true;
          return item;
        }),
      },
      water_ml: round(waterMl(onDay(docs, day, "water"))),
      ...(bowelsOn(docs, day).length > 0 && {
        bowel_movements: bowelsOn(docs, day).map(({ data }) => ({
          time: data.time,
          consistency: data.consistency,
          bristol: data.bristol,
        })),
      }),
      ...(onDay(docs, day, "urine").length > 0 && {
        urine: onDay(docs, day, "urine")
          .map(({ data }) => ({ time: data.time, amount: data.amount, color: data.color }))
          .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")),
      }),
      ...(Object.values(healthToday).some((v) => v !== undefined) && {
        sleep_and_health: healthToday,
      }),
      ...(cycle && {
        cycle: {
          day: cycle.day,
          phase: cycle.phase,
          average_length_days: cycle.length,
          next_period: cycle.next,
        },
      }),
      ...(todayWeather && {
        weather: {
          ...(todayWeather.location && { location: todayWeather.location }),
          condition: todayWeather.condition,
          temp_c: round(todayWeather.tempC, 1),
          high_c: round(todayWeather.highC, 1),
          low_c: round(todayWeather.lowC, 1),
          precipitation_mm: round(todayWeather.precipitationMm, 1),
          precipitation_prob_pct: Math.round(todayWeather.precipitationProb),
          ...(todayWeather.tomorrow && {
            tomorrow_condition: todayWeather.tomorrow.condition,
            tomorrow_high_c: round(todayWeather.tomorrow.highC, 1),
            tomorrow_low_c: round(todayWeather.tomorrow.lowC, 1),
            tomorrow_precipitation_prob_pct: Math.round(todayWeather.tomorrow.precipitationProb),
          }),
          ...(todayWeatherCue && { cue: todayWeatherCue }),
        },
      }),
      ...(alcohol.today.drinks > 0 && {
        alcohol: {
          drinks: alcohol.today.drinks,
          grams: alcohol.today.grams,
          standard_drinks: alcohol.today.standardDrinks,
          calories_kcal: alcohol.today.kcal,
        },
      }),
      ...(screenTime.today.minutes > 0 && {
        screen_time: {
          minutes: screenTime.today.minutes,
          ...(screenTime.today.breaks > 0 && { eye_breaks: screenTime.today.breaks }),
          ...(screenTime.dailyLimit !== undefined && {
            daily_limit_minutes: screenTime.dailyLimit,
            limit_reached: screenTime.limitReached,
          }),
        },
      }),
      ...(leftovers.length > 0 && {
        open_leftovers: leftovers.map(({ doc: { data }, grams, cookedGrams, kcal }) => {
          const item: {
            name: string;
            remaining_grams: number;
            remaining_cooked_grams?: number;
            calories_remaining_kcal: number;
            created_day: string;
            note?: string;
          } = {
            name: data.food.name,
            remaining_grams: grams,
            calories_remaining_kcal: kcal,
            created_day: data.createdDay,
          };
          if (cookedGrams) item.remaining_cooked_grams = cookedGrams;
          if (data.note) item.note = data.note;
          return item;
        }),
      }),
    },
    ...(active.length > 0 && {
      active_supplements: {
        list: active.map(({ id, data }) => ({
          name: data.name,
          taken_today_doses: intakesOf(docs, id).find((i) => i.day === day)?.doses ?? 0,
          dose: data.dose,
          form: data.form,
          timing: data.timing,
          every_days: data.every,
          ingredients: data.ingredients.map(({ name, amount, unit }) => ({ name, amount, unit })),
        })),
      },
    }),
    ...(blood && {
      latest_blood_test: {
        date: blood.day,
        ...(blood.lab && { lab: blood.lab }),
        ...(blood.advice && { doctor_advice: blood.advice }),
        ...(blood.nextCheck && { next_check: blood.nextCheck }),
        results: blood.results.flatMap((r) =>
          r.value === undefined
            ? []
            : [
                {
                  marker: markerName("en", r.marker),
                  value: r.value,
                  unit: r.unit,
                  low: r.low,
                  high: r.high,
                  flag: flagOf(r),
                },
              ],
        ),
        ...(bloodInfo.outOfRange.length > 0 && {
          out_of_range: bloodInfo.outOfRange.map((r) => ({
            marker: markerName("en", r.marker),
            date: r.day,
            value: r.value,
            unit: r.unit,
            low: r.low,
            high: r.high,
            flag: r.flag,
          })),
        }),
        ...(bloodInfo.trends.length > 0 && {
          trends: bloodInfo.trends.map((tr) => ({
            marker: markerName("en", tr.marker),
            date: tr.day,
            value: tr.value,
            unit: tr.unit,
            previous_date: tr.previousDay,
            previous_value: tr.previousValue,
            previous_unit: tr.previousUnit,
            direction: tr.direction,
          })),
        }),
        ...(earlierAdvice.length > 0 && {
          earlier_doctor_advice: earlierAdvice.map((a) => ({
            date: a.day,
            advice: a.advice,
            lab: a.lab,
          })),
        }),
        ...(bloodInfo.cues.length > 0 && {
          cues: bloodInfo.cues.map((cue) => bloodCueText(t, "en", cue)),
        }),
      },
    }),
    ...(gaps.length > 0 && {
      nutrient_gaps_14d: {
        list: gaps.map((g) => ({
          nutrient: g.nutrient,
          daily_avg: g.avg,
          reference: g.reference,
          unit: g.unit,
          percent_of_reference: g.percent,
          days_tracked: g.days,
        })),
      },
    }),
    ...(checkin && {
      latest_checkin: {
        date: checkin.day,
        [`scales_1_to_${ratings.length}`]: checkin.scales,
        plans: checkin.plan,
        ...(Object.keys(checkinFollowUps).length > 0 && { follow_ups: checkinFollowUps }),
      },
    }),
    ...(sleep7.nights > 0 && {
      sleep_summary: {
        nights_logged_7d: sleep7.nights,
        avg_hours_7d: sleep7.avgHours,
        min_hours_7d: sleep7.minHours,
        short_nights_under_6_5h_7d: sleep7.shortNights,
        ...(sleep7.avgRested !== undefined && { avg_rested_7d: sleep7.avgRested }),
        ...(sleep14.weekdayAvgHours !== undefined && {
          weekday_avg_hours_14d: sleep14.weekdayAvgHours,
        }),
        ...(sleep14.weekendAvgHours !== undefined && {
          weekend_avg_hours_14d: sleep14.weekendAvgHours,
        }),
        ...(sleep14.patterns.length > 0 && { patterns: sleep14.patterns }),
        ...(sleep14.poorLastNight && { poor_sleep_last_night: true }),
        ...(dailySleepTip && { suggested_tip_today: dailySleepTip.kind }),
      },
    }),
    ...((training.sessions > 0 || trainNudges.length > 0) && {
      training_analysis: {
        in_calorie_deficit: trainInfo.inDeficit,
        high_stress_or_poor_sleep: trainInfo.highStress || trainInfo.poorSleep,
        ...(trainInfo.illness && { illness: trainInfo.illness }),
        ...(trainInfo.stalledExercises.length > 0 && {
          stalled_exercises_28d: trainInfo.stalledExercises,
        }),
        ...(trainInfo.todayWorkout && {
          worked_out_today: {
            name: trainInfo.todayWorkout.name,
            sport: trainInfo.todayWorkout.sport,
            duration_min: trainInfo.todayWorkout.durationMin,
            working_sets: trainInfo.todayWorkout.workingSets,
          },
        }),
        ...(trainNudges.length > 0 && { suggested_nudges: trainNudges.map((n) => n.kind) }),
      },
    }),
    ...(plan && {
      active_workout_plan: {
        name: plan.data.name,
        training_days: Object.fromEntries(
          plan.data.schedule.flatMap((workout, i) => (workout ? [[weekdays[i], workout]] : [])),
        ),
      },
    }),
    ...(illness.phase !== "none" && {
      illness_and_recovery: {
        phase: illness.phase,
        sick_days_in_episode: illness.episodeDays,
        had_fever: illness.hadFever,
        ...(illness.fluidLoss && { fluid_loss_today: true }),
        ...(illness.lastSickDay && { last_sick_day: illness.lastSickDay }),
        recovery_days_total: illness.recoveryDaysTotal,
        recovery_days_left: illness.recoveryDaysLeft,
      },
    }),
    ...((alcohol.week.drinks > 0 ||
      alcohol.prevWeek.drinks > 0 ||
      alcohol.weeklyLimit !== undefined) && {
      alcohol_last_7d: {
        drinks: alcohol.week.drinks,
        grams: alcohol.week.grams,
        standard_drinks: alcohol.week.standardDrinks,
        calories_kcal: alcohol.week.kcal,
        alcohol_free_days: alcohol.week.alcoholFreeDays,
        previous_7d_standard_drinks: alcohol.prevWeek.standardDrinks,
        ...(alcohol.trend && { trend: alcohol.trend }),
        ...(alcohol.weeklyLimit !== undefined && {
          weekly_limit_drinks: alcohol.weeklyLimit,
          limit_reached: alcohol.limitReached,
        }),
      },
    }),
    ...((screenTime.loggedDays > 0 || screenTime.dailyLimit !== undefined) && {
      screen_time_last_7d: {
        days_logged: screenTime.loggedDays,
        ...(screenTime.weekAvg !== undefined && { daily_avg_minutes: screenTime.weekAvg }),
        ...(screenTime.prevWeekAvg !== undefined && {
          previous_7d_avg_minutes: screenTime.prevWeekAvg,
        }),
        ...(screenTime.trend && { trend: screenTime.trend }),
        ...(screenTime.dailyLimit !== undefined && {
          daily_limit_minutes: screenTime.dailyLimit,
          days_within_limit: screenTime.daysWithinLimit,
        }),
      },
    }),
    ...(openTodos.length > 0 && {
      upcoming_todos: {
        list: openTodos.map(({ data }) => {
          const item: { title: string; category: string; date?: string; time?: string } = {
            title: data.title,
            category: data.category,
          };
          if (data.due) item.date = data.due;
          if (data.time) item.time = data.time;
          return item;
        }),
      },
    }),
    ...(journal.length > 0 && {
      journal_last_7d: { entries: journal },
    }),
    ...(habits.length > 0 && {
      habits: {
        list: habits.map(({ habit, today, week, done, streak, unit }) => ({
          name: habit.name,
          goal: habit.goal,
          [habit.goal === "build" ? "target_days_per_week" : "max_times_per_week"]: habit.perWeek,
          today_count: today,
          this_week_count: week,
          on_track: done,
          [`streak_${unit}`]: streak,
        })),
      },
    }),
    ...(tracker7d && {
      recovery_and_readiness_7d: {
        days_tracked: tracker7d.days,
        ...(tracker7d.avgRestingHr !== undefined && {
          avg_resting_hr_bpm: tracker7d.avgRestingHr,
        }),
        ...(tracker7d.avgHrvMs !== undefined && { avg_hrv_ms: tracker7d.avgHrvMs }),
        ...(tracker7d.avgActiveKcal !== undefined && {
          avg_active_kcal: tracker7d.avgActiveKcal,
        }),
        ...(tracker7d.avgVo2Max !== undefined && { avg_vo2_max: tracker7d.avgVo2Max }),
        ...(tracker7d.avgSpo2Pct !== undefined && { avg_spo2_pct: tracker7d.avgSpo2Pct }),
        ...(tracker7d.avgStress !== undefined && { avg_stress: tracker7d.avgStress }),
      },
    }),
    ...(training.sessions > 0 && {
      workouts_last_7d: {
        sessions: training.sessions,
        working_sets: training.workingSets,
        volume_kg: training.volumeKg,
        duration_min: training.durationMin,
        ...(training.distanceM > 0 && { distance_km: round(training.distanceM / 1000, 2) }),
        ...(training.kcal > 0 && { calories_kcal: training.kcal }),
        ...(bySport.length > 0 && {
          by_sport: bySport.map((s) => {
            const row: {
              sport: string;
              sessions: number;
              duration_min: number;
              distance_km?: number;
            } = {
              sport: s.sport,
              sessions: s.sessions,
              duration_min: s.durationMin,
            };
            if (s.distanceM > 0) row.distance_km = round(s.distanceM / 1000, 2);
            return row;
          }),
        }),
        recent: training.recent.slice(0, 7).map(({ data }) => {
          const stats = workoutStats(data);
          const pace = derivedPace(data.sport, stats.durationSec, data.metrics?.distanceM, metric);
          const row: {
            date: string;
            sport: string;
            name: string;
            duration_min: number;
            working_sets?: number;
            volume_kg?: number;
            distance_km?: number;
            pace?: string;
            elevation_gain_m?: number;
            avg_hr?: number;
            calories_kcal?: number;
            exercises?: string;
            check_1_to_10?: { effort?: number; pump?: number; focus?: number };
            joint_pain?: string;
          } = {
            date: data.day,
            sport: data.sport,
            name: data.name,
            duration_min: Math.round(stats.durationSec / 60),
          };
          if (stats.workingSets > 0) row.working_sets = stats.workingSets;
          if (stats.volumeKg > 0) row.volume_kg = stats.volumeKg;
          if (data.metrics?.distanceM) row.distance_km = round(data.metrics.distanceM / 1000, 2);
          if (pace) row.pace = pace.label;
          if (data.metrics?.elevationGainM) {
            row.elevation_gain_m = Math.round(data.metrics.elevationGainM);
          }
          if (data.metrics?.avgHr) row.avg_hr = Math.round(data.metrics.avgHr);
          if (data.metrics?.kcal) row.calories_kcal = Math.round(data.metrics.kcal);
          if (data.entries?.length)
            row.exercises = data.entries.map((e) => e.exerciseName).join(", ");
          const { joints, ...scales } = data.check ?? {};
          if (Object.keys(scales).length > 0) row.check_1_to_10 = scales;
          if (joints) row.joint_pain = joints;
          return row;
        }),
      },
    }),
  };
};

type Value = string | number | boolean | undefined | Value[] | { [key: string]: Value };

const entries = (value: { [key: string]: Value }) =>
  Object.entries(value).filter(([, item]) => item !== undefined && item !== "");

const label = (key: string) => key.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase());

const inline = (value: Value): string =>
  Array.isArray(value)
    ? value.map(inline).join(", ")
    : typeof value === "object"
      ? entries(value)
          .map(([key, item]) => `${label(key)}: ${inline(item)}`)
          .join(", ")
      : String(value);

const lines = (value: { [key: string]: Value }, indent: string): string =>
  entries(value)
    .map(([key, item]) =>
      Array.isArray(item) && item.length === 0
        ? `${indent}- ${label(key)}: none`
        : Array.isArray(item)
          ? `${indent}- ${label(key)}:${item.map((entry) => `\n${indent}  - ${inline(entry)}`).join("")}`
          : typeof item === "object"
            ? `${indent}- ${label(key)}:\n${lines(item, `${indent}  `)}`
            : `${indent}- ${label(key)}: ${item}`,
    )
    .join("\n");

export const summaryMarkdown = ({ export_meta, ...sections }: ReturnType<typeof summary>) =>
  [
    "# Trackio summary",
    lines(export_meta, ""),
    ...Object.entries(sections).map(
      ([key, value]: [string, { [key: string]: Value }]) =>
        `## ${label(key)}\n\n${lines(value, "")}`,
    ),
  ].join("\n\n") + "\n";
