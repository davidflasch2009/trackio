import { bloodTests, flagOf, markerName } from "./blood.ts";
import { checkinsOf, followUps } from "./checkin.ts";
import { bowelsOn, onDay, shiftDay, total, waterMl, type Data } from "./diary.ts";
import { goalsOf, overridesFrom, targetKg } from "./goals.ts";
import { healthOn, ratings, sleepSummary, sleepTip, sleptHours } from "./health.ts";
import { notesOn } from "./notes.ts";
import { mealName, settingsOf } from "./settings.ts";
import type { Doc } from "./store.ts";
import { translator } from "./i18n.ts";
import { intakesOf, periodOn, supplementsOf } from "./supplements.ts";
import { latestWeight, weekTrend } from "./weight.ts";
import { metric } from "./units.ts";
import {
  derivedPace,
  weeklySportBreakdown,
  weeklyWorkoutSummary,
  workoutStats,
} from "./workouts.ts";

const goal = { lose: "fat_loss", keep: "maintain", gain: "muscle_gain" } as const;
const round = (value: number, digits = 0) => Number(value.toFixed(digits));
const t = translator("en");

export const summary = (docs: Doc<Data>[], day: string, now: Date) => {
  const { profile, goals } = goalsOf(docs, day);
  const changes = overridesFrom(docs, day);
  const notes = notesOn(docs, day);
  const settings = settingsOf(docs);
  const foods = onDay(docs, day, "food");
  const eaten = total(foods);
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
    symptoms: health.symptoms,
    medication: health.medication,
    caffeine_at: health.caffeine?.length ? health.caffeine : undefined,
  };
  const supplements = supplementsOf(docs);
  const active = supplements.filter(({ data }) => periodOn(data, day));
  const blood = bloodTests(docs).find(({ data }) => data.day <= day)?.data;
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
  const training = weeklyWorkoutSummary(docs, day);
  const bySport = weeklySportBreakdown(docs, day, 7);
  const sleep7 = sleepSummary(docs, day, 7);
  const sleep14 = sleepSummary(docs, day, 14);
  const dailySleepTip = sleepTip(docs, day);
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
        foods: foods.map(({ data }) => ({
          meal: mealName(t, settings, data.meal),
          name: data.food.name,
          grams: round(data.grams),
          calories_kcal: round((data.food.per100g.kcal * data.grams) / 100),
        })),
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
