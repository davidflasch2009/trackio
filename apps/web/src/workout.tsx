import { useEffect, useState } from "react";
import type { Data } from "@trackio/core/diary";
import {
  allExercises,
  equipmentTypes,
  exerciseById,
  exerciseCategories,
  exerciseName,
  exerciseUnits,
  isSeedExercise,
  muscleGroups,
  searchExercises,
  type Equipment,
  type ExerciseCategory,
  type ExerciseUnit,
  type MuscleGroup,
  type ResolvedExercise,
} from "@trackio/core/exercises";
import { dayFormat, type Key, type Language } from "@trackio/core/i18n";
import { newId, type Doc } from "@trackio/core/store";
import { fromUnit, inUnit, unitText, type Units } from "@trackio/core/units";
import {
  activatePlan,
  activePlanOf,
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  defaultRestSec,
  estimateTemplateMinutes,
  finishDraft,
  formatDuration,
  formatTimerClock,
  nextScheduledWorkout,
  plansOf,
  removeDraftExercise,
  removeDraftSet,
  restRemainingSec,
  startDraft,
  startDraftFromTemplate,
  templatesOf,
  toggleDraftSetDone,
  updateDraftEntry,
  updateDraftSet,
  weekdayMon,
  weeklyWorkoutSummary,
  workoutsOf,
  workoutStats,
  type DraftEntry,
  type TemplateExercise,
  type Workout,
  type WorkoutDraft,
  type WorkoutPlan,
  type WorkoutTemplate,
} from "@trackio/core/workouts";
import { store, undo, workoutDraft } from "./store.ts";

type Say = (key: Key, vars?: Record<string, number | string>) => string;

const weekdayKeys = [
  "weekday.0",
  "weekday.1",
  "weekday.2",
  "weekday.3",
  "weekday.4",
  "weekday.5",
  "weekday.6",
] as const;

const launchTemplate = (
  tpl: Doc<WorkoutTemplate>,
  docs: Doc<Data>[],
  language: Language,
  planId?: string,
) => workoutDraft.set(startDraftFromTemplate(tpl, docs, language, Date.now(), planId));

const parseOptionalNumber = (raw: string) => {
  const cleaned = raw.replace(",", ".").trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

const weightDisplay = (kg: number | undefined, units: Units) =>
  kg === undefined ? "" : String(Number(inUnit(units, "weight", kg).toFixed(2)));

export function WorkoutView({
  docs,
  today,
  draft,
  units,
  language,
  t,
  onOpenLibrary,
  onPickExercise,
  onOpenWorkout,
  onEditTemplate,
  onEditPlan,
}: {
  docs: Doc<Data>[];
  today: string;
  draft: WorkoutDraft | null;
  units: Units;
  language: Language;
  t: Say;
  onOpenLibrary: () => void;
  onPickExercise: () => void;
  onOpenWorkout: (id: string) => void;
  onEditTemplate: (id?: string) => void;
  onEditPlan: (id?: string) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState("");
  const formatDay = dayFormat(language, { weekday: "short", day: "numeric", month: "short" });

  const hasDraft = Boolean(draft);
  useEffect(() => {
    if (!hasDraft) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasDraft]);

  const exercisesCount = allExercises(docs, language).length;

  if (draft) {
    const elapsedSec = Math.max(0, Math.floor((now - draft.startedAt) / 1000));
    const restSec = restRemainingSec(draft.rest, now);

    const onFinish = () => {
      const saved = finishDraft(draft, Date.now());
      if (!saved) {
        setNotice(t("workout.emptyDraft"));
        return;
      }
      setNotice("");
      void store.put(saved);
      workoutDraft.set(null);
    };

    const onDiscard = () => {
      setNotice("");
      workoutDraft.set(null);
    };

    return (
      <div className="space-y-6 pb-24">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-body font-semibold text-dim">{formatTimerClock(elapsedSec)}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDiscard}
                className="min-h-11 rounded-full bg-surface px-4 text-body text-danger"
              >
                {t("workout.discard")}
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="min-h-11 rounded-full bg-accent px-5 text-body font-semibold text-white"
              >
                {t("workout.finish")}
              </button>
            </div>
          </div>
          <input
            type="text"
            value={draft.name}
            aria-label={t("workout.name")}
            onChange={(e) => workoutDraft.update((d) => ({ ...d, name: e.target.value }))}
            className="w-full bg-transparent text-day font-bold tracking-[-0.03em] outline-none placeholder:text-dim"
            placeholder={t("workout.free")}
          />
        </div>

        {notice && (
          <p className="rounded-2xl bg-surface px-4 py-3 text-body text-danger">{notice}</p>
        )}

        {restSec > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <div className="flex items-baseline gap-2">
              <span className="text-caption font-medium text-dim">{t("workout.rest")}</span>
              <span className="text-heading font-bold text-accent">
                {formatTimerClock(restSec)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => workoutDraft.update((d) => adjustRestTimer(d, -15, Date.now()))}
                className="min-h-10 rounded-full bg-bg px-3 text-caption font-medium"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => workoutDraft.update((d) => adjustRestTimer(d, 15, Date.now()))}
                className="min-h-10 rounded-full bg-bg px-3 text-caption font-medium"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => workoutDraft.update(clearRestTimer)}
                className="min-h-10 rounded-full bg-bg px-3 text-caption text-dim"
              >
                {t("workout.restSkip")}
              </button>
            </div>
          </div>
        )}

        <textarea
          rows={2}
          value={draft.notes ?? ""}
          aria-label={t("workout.notes")}
          placeholder={t("workout.notes")}
          onChange={(e) =>
            workoutDraft.update((d) => {
              const next = { ...d };
              if (e.target.value) next.notes = e.target.value;
              else delete next.notes;
              return next;
            })
          }
          className="w-full rounded-2xl bg-surface px-4 py-3 text-body outline-none placeholder:text-dim"
        />

        <div className="space-y-4">
          {draft.entries.map((entry) => (
            <DraftExerciseCard
              key={entry.uid}
              entry={entry}
              docs={docs}
              units={units}
              language={language}
              t={t}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onPickExercise}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-body font-semibold text-white"
        >
          <span>+</span>
          <span>{t("workout.addExercise")}</span>
        </button>
      </div>
    );
  }

  const history = workoutsOf(docs);
  const week = weeklyWorkoutSummary(docs, today);
  const templates = templatesOf(docs);
  const templateMap = new Map(templates.map((tpl) => [tpl.id, tpl]));
  const plans = plansOf(docs);
  const activePlan = activePlanOf(docs);
  const otherPlans = plans.filter((p) => p.id !== activePlan?.id);
  const nextUp = nextScheduledWorkout(docs, today);
  const todayDow = weekdayMon(today);

  const whenLabel = (inDays: number, dow: number) =>
    inDays === 0
      ? t("day.today")
      : inDays === 1
        ? t("day.tomorrow")
        : t(weekdayKeys[dow] ?? "weekday.0");

  return (
    <div className="space-y-8 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-day font-bold tracking-[-0.03em]">{t("tab.workout")}</h1>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="min-h-11 rounded-full bg-surface px-4 text-body text-ink"
        >
          {t("workout.library")} <span className="text-caption text-dim">({exercisesCount})</span>
        </button>
      </div>

      {nextUp ? (
        <section className="space-y-3 rounded-2xl bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-caption font-medium text-accent">
                {t("workout.nextUp")} · {whenLabel(nextUp.inDays, nextUp.dow)}
              </p>
              <h2 className="mt-0.5 truncate text-heading font-bold">
                {nextUp.template.data.name}
              </h2>
              <p className="text-caption text-dim">
                {nextUp.plan.data.name} ·{" "}
                {t("workout.exercisesCount", { count: nextUp.template.data.exercises.length })}
                {estimateTemplateMinutes(nextUp.template.data) > 0
                  ? ` · ${t("workout.estMin", { min: estimateTemplateMinutes(nextUp.template.data) })}`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => launchTemplate(nextUp.template, docs, language, nextUp.plan.id)}
              className="min-h-11 shrink-0 rounded-full bg-accent px-5 text-body font-semibold text-white"
            >
              {t("workout.startNow")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => workoutDraft.set(startDraft(t("workout.free"), Date.now()))}
            className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-ink"
          >
            + {t("workout.free")}
          </button>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => workoutDraft.set(startDraft(t("workout.free"), Date.now()))}
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-6 text-body font-semibold text-white wide:w-auto"
        >
          {t("workout.start")}
        </button>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.plan")}
          </h2>
          <div className="flex items-center gap-3">
            {activePlan && (
              <button
                type="button"
                onClick={() => onEditPlan(activePlan.id)}
                className="text-caption font-medium text-accent"
              >
                {t("workout.editPlan")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onEditPlan(undefined)}
              className="text-caption font-medium text-accent"
            >
              + {t("workout.newPlan")}
            </button>
          </div>
        </div>

        {activePlan ? (
          <div className="space-y-3 rounded-2xl bg-surface p-4">
            <p className="font-semibold">{activePlan.data.name}</p>
            <div className="grid grid-cols-7 gap-1">
              {([0, 1, 2, 3, 4, 5, 6] as const).map((dow) => {
                const tpl = templateMap.get(activePlan.data.schedule[dow] ?? "");
                const isToday = dow === todayDow;
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() =>
                      tpl
                        ? launchTemplate(tpl, docs, language, activePlan.id)
                        : onEditPlan(activePlan.id)
                    }
                    className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-xl px-1 py-1.5 text-center ${isToday ? "bg-accent/15 ring-1 ring-accent" : "bg-bg"}`}
                  >
                    <span
                      className={`text-caption ${isToday ? "font-semibold text-accent" : "text-dim"}`}
                    >
                      {t(`weekday.${dow}`)}
                    </span>
                    <span className="w-full truncate text-caption font-medium text-ink">
                      {tpl ? tpl.data.name : "–"}
                    </span>
                  </button>
                );
              })}
            </div>
            {otherPlans.length > 0 && (
              <div className="divide-y divide-line border-t border-line pt-2">
                {otherPlans.map((plan) => (
                  <div key={plan.id} className="flex items-center justify-between gap-2 py-2">
                    <button
                      type="button"
                      onClick={() => onEditPlan(plan.id)}
                      className="min-w-0 flex-1 truncate text-left text-body"
                    >
                      {plan.data.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => void activatePlan(store, docs, plan.id)}
                      className="min-h-9 shrink-0 rounded-full bg-bg px-3 text-caption font-medium text-accent"
                    >
                      {t("workout.planActivate")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-body text-dim">{t("workout.planEmpty")}</p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.templates")}
          </h2>
          <button
            type="button"
            onClick={() => onEditTemplate(undefined)}
            className="text-caption font-medium text-accent"
          >
            + {t("workout.newTemplate")}
          </button>
        </div>

        {templates.length === 0 ? (
          <p className="text-body text-dim">{t("workout.templatesEmpty")}</p>
        ) : (
          <div className="space-y-2">
            {templates.map((tpl) => {
              const sets = tpl.data.exercises.reduce((s, e) => s + Math.max(1, e.sets), 0);
              const mins = estimateTemplateMinutes(tpl.data);
              return (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onEditTemplate(tpl.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate font-semibold">{tpl.data.name}</p>
                    <p className="truncate text-caption text-dim">
                      {t("workout.exercisesCount", { count: tpl.data.exercises.length })}
                      {sets > 0 ? ` · ${t("workout.setsCount", { count: sets })}` : ""}
                      {mins > 0 ? ` · ${t("workout.estMin", { min: mins })}` : ""}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => launchTemplate(tpl, docs, language, activePlan?.id)}
                    className="min-h-10 shrink-0 rounded-full bg-bg px-4 text-caption font-semibold text-accent"
                  >
                    {t("workout.startNow")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {week.sessions > 0 && (
        <section className="rounded-2xl bg-surface p-4">
          <p className="mb-2 text-caption font-medium text-dim">{t("workout.last7d")}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="min-w-0">
              <p className="truncate text-title font-bold">{week.sessions}</p>
              <p className="text-caption text-dim">
                {t("workout.sessions", { count: week.sessions })}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-title font-bold">{week.workingSets}</p>
              <p className="text-caption text-dim">
                {t("workout.setsCount", { count: week.workingSets })}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-title font-bold">
                {unitText(language, units, "weight", week.volumeKg)}
              </p>
              <p className="text-caption text-dim">{t("workout.volume")}</p>
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-caption font-medium tracking-[0.02em] text-dim uppercase">
          {t("workout.history")}
        </h2>
        {history.length === 0 ? (
          <p className="text-body text-dim">{t("workout.historyEmpty")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {history.map(({ id, data }) => {
              const stats = workoutStats(data);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onOpenWorkout(id)}
                    className="flex w-full items-center justify-between gap-4 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{data.name}</p>
                      <p className="truncate text-caption text-dim">
                        {formatDay(data.day)}
                        {stats.durationSec > 0 ? ` · ${formatDuration(stats.durationSec)}` : ""}
                        {stats.workingSets > 0
                          ? ` · ${t("workout.setsCount", { count: stats.workingSets })}`
                          : ""}
                      </p>
                    </div>
                    {stats.volumeKg > 0 && (
                      <span className="shrink-0 text-caption font-medium text-dim">
                        {unitText(language, units, "weight", stats.volumeKg)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function DraftExerciseCard({
  entry,
  docs,
  units,
  language,
  t,
}: {
  entry: DraftEntry;
  docs: Doc<Data>[];
  units: Units;
  language: Language;
  t: Say;
}) {
  const exercise = exerciseById(docs, entry.exerciseId, language);
  const unit: ExerciseUnit = exercise?.unit ?? "kg";
  const showWeight = unit === "kg" || unit === "reps";
  const showSec = unit === "sec" || unit === "cardio";

  return (
    <section className="rounded-2xl bg-surface p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-title font-semibold">
            {exercise?.name ?? entry.exerciseName}
          </h3>
          {(entry.targetReps || entry.suggestion) && (
            <p className="mt-0.5 text-caption text-accent">
              {entry.suggestion?.type === "up"
                ? t("workout.progUp", {
                    weight: unitText(language, units, "weight", entry.suggestion.weightKg),
                    reps: entry.suggestion.reps,
                  })
                : entry.suggestion?.type === "reps"
                  ? t("workout.progReps", {
                      reps: entry.suggestion.reps,
                      weight: unitText(language, units, "weight", entry.suggestion.weightKg),
                    })
                  : `${t("workout.targetReps")}: ${entry.targetReps}`}
            </p>
          )}
          {exercise?.note && <p className="mt-0.5 text-caption text-dim">{exercise.note}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={Boolean(entry.uni)}
            onClick={() =>
              workoutDraft.update((d) => updateDraftEntry(d, entry.uid, { uni: !entry.uni }))
            }
            className={`min-h-9 rounded-full px-3 text-caption font-medium ${entry.uni ? "bg-accent text-white" : "bg-bg text-dim"}`}
          >
            {t("workout.unilateral")}
          </button>
          <button
            type="button"
            aria-label={t("workout.removeExercise")}
            onClick={() => workoutDraft.update((d) => removeDraftExercise(d, entry.uid))}
            className="grid size-9 place-items-center rounded-full bg-bg text-dim"
          >
            ×
          </button>
        </div>
      </div>

      <input
        type="text"
        value={entry.note ?? ""}
        placeholder={t("workout.exerciseNote")}
        aria-label={t("workout.exerciseNote")}
        onChange={(e) =>
          workoutDraft.update((d) => updateDraftEntry(d, entry.uid, { note: e.target.value }))
        }
        className="mb-3 w-full rounded-xl bg-bg px-3 py-2 text-caption outline-none placeholder:text-dim"
      />

      <div className="space-y-2">
        <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_3.25rem_2.75rem] items-center gap-2 px-1 text-caption text-dim">
          <span className="text-center">{t("workout.set")}</span>
          <span>{showWeight ? `${t("workout.weight")} (${units.weight})` : t("workout.sec")}</span>
          <span>
            {showSec
              ? entry.uni
                ? `${t("workout.sec")} (${t("workout.right")})`
                : `${t("workout.weight")} (${units.weight})`
              : entry.uni
                ? `${t("workout.left")} / ${t("workout.right")}`
                : t("workout.reps")}
          </span>
          <span className="text-center">{t("workout.rpe")}</span>
          <span className="text-center">{t("workout.done")}</span>
        </div>

        {entry.sets.map((set, index) => (
          <div
            key={`${entry.uid}:${String(index + 1)}`}
            className={`grid grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)_3.25rem_2.75rem] items-center gap-2 rounded-xl p-1 ${set.done ? "bg-bg/70" : ""}`}
          >
            <button
              type="button"
              title={t("workout.warmup")}
              aria-pressed={Boolean(set.warmup)}
              onClick={() =>
                workoutDraft.update((d) =>
                  updateDraftSet(d, entry.uid, index, { warmup: !set.warmup }),
                )
              }
              className={`grid size-9 place-items-center rounded-xl text-caption font-semibold ${set.warmup ? "bg-accent/20 text-accent" : "bg-bg text-dim"}`}
            >
              {set.warmup ? t("workout.warmupShort") : index + 1}
            </button>

            {showWeight ? (
              <input
                type="text"
                inputMode="decimal"
                aria-label={`${t("workout.weight")} ${index + 1}`}
                value={weightDisplay(set.weightKg, units)}
                placeholder="0"
                onChange={(e) => {
                  const val = parseOptionalNumber(e.target.value);
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, {
                      weightKg: val === undefined ? undefined : fromUnit(units, "weight", val),
                    }),
                  );
                }}
                className="min-h-10 w-full rounded-xl bg-bg px-2.5 text-center text-body outline-none"
              />
            ) : (
              <input
                type="text"
                inputMode="numeric"
                aria-label={`${t("workout.sec")} ${index + 1}`}
                value={set.durationSec ?? ""}
                placeholder="0"
                onChange={(e) =>
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, {
                      durationSec: parseOptionalNumber(e.target.value),
                    }),
                  )
                }
                className="min-h-10 w-full rounded-xl bg-bg px-2.5 text-center text-body outline-none"
              />
            )}

            {showSec ? (
              entry.uni ? (
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`${t("workout.sec")} ${t("workout.right")} ${index + 1}`}
                  value={set.durationSecR ?? ""}
                  placeholder={String(set.durationSec ?? 0)}
                  onChange={(e) =>
                    workoutDraft.update((d) =>
                      updateDraftSet(d, entry.uid, index, {
                        durationSecR: parseOptionalNumber(e.target.value),
                      }),
                    )
                  }
                  className="min-h-10 w-full rounded-xl bg-bg px-2.5 text-center text-body outline-none"
                />
              ) : (
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${t("workout.weight")} ${index + 1}`}
                  value={weightDisplay(set.weightKg, units)}
                  placeholder="–"
                  onChange={(e) => {
                    const val = parseOptionalNumber(e.target.value);
                    workoutDraft.update((d) =>
                      updateDraftSet(d, entry.uid, index, {
                        weightKg: val === undefined ? undefined : fromUnit(units, "weight", val),
                      }),
                    );
                  }}
                  className="min-h-10 w-full rounded-xl bg-bg px-2.5 text-center text-body outline-none"
                />
              )
            ) : entry.uni ? (
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`${t("workout.left")} ${index + 1}`}
                  value={set.reps ?? ""}
                  placeholder={t("workout.left")}
                  onChange={(e) =>
                    workoutDraft.update((d) =>
                      updateDraftSet(d, entry.uid, index, {
                        reps: parseOptionalNumber(e.target.value),
                      }),
                    )
                  }
                  className="min-h-10 w-full rounded-xl bg-bg px-1.5 text-center text-body outline-none"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`${t("workout.right")} ${index + 1}`}
                  value={set.repsR ?? ""}
                  placeholder={t("workout.right")}
                  onChange={(e) =>
                    workoutDraft.update((d) =>
                      updateDraftSet(d, entry.uid, index, {
                        repsR: parseOptionalNumber(e.target.value),
                      }),
                    )
                  }
                  className="min-h-10 w-full rounded-xl bg-bg px-1.5 text-center text-body outline-none"
                />
              </div>
            ) : (
              <input
                type="text"
                inputMode="numeric"
                aria-label={`${t("workout.reps")} ${index + 1}`}
                value={set.reps ?? ""}
                placeholder="0"
                onChange={(e) =>
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, {
                      reps: parseOptionalNumber(e.target.value),
                    }),
                  )
                }
                className="min-h-10 w-full rounded-xl bg-bg px-2.5 text-center text-body outline-none"
              />
            )}

            <input
              type="text"
              inputMode="decimal"
              aria-label={`${t("workout.rpe")} ${index + 1}`}
              value={set.rpe ?? ""}
              placeholder="–"
              onChange={(e) =>
                workoutDraft.update((d) =>
                  updateDraftSet(d, entry.uid, index, {
                    rpe: parseOptionalNumber(e.target.value),
                  }),
                )
              }
              className="min-h-10 w-full rounded-xl bg-bg px-1.5 text-center text-caption outline-none"
            />

            <button
              type="button"
              aria-pressed={set.done}
              aria-label={`${t("workout.done")} ${index + 1}`}
              onClick={() =>
                workoutDraft.update((d) => toggleDraftSetDone(d, entry.uid, index, Date.now()))
              }
              className="grid size-11 place-items-center"
            >
              <span
                className={`grid size-7 place-items-center rounded-full text-caption font-bold ${set.done ? "bg-accent text-white" : "border-[1.5px] border-line text-transparent"}`}
              >
                ✓
              </span>
            </button>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => workoutDraft.update((d) => addDraftSet(d, entry.uid))}
          className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-accent"
        >
          + {t("workout.addSet")}
        </button>
        {entry.sets.length > 1 && (
          <button
            type="button"
            onClick={() =>
              workoutDraft.update((d) => removeDraftSet(d, entry.uid, entry.sets.length - 1))
            }
            className="min-h-10 rounded-full px-3 text-caption text-dim"
          >
            − {t("workout.removeSet")}
          </button>
        )}
      </div>
    </section>
  );
}

export function ExerciseLibrary({
  docs,
  language,
  t,
  mode,
  onPick,
  onNew,
  onEdit,
}: {
  docs: Doc<Data>[];
  language: Language;
  t: Say;
  mode: "browse" | "pick";
  onPick: (exercise: ResolvedExercise) => void;
  onNew: () => void;
  onEdit: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | "all" | "custom">("all");
  const all = allExercises(docs, language);
  const items = searchExercises(
    all,
    query,
    category === "all" ? undefined : category === "custom" ? { customOnly: true } : { category },
  );

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex min-w-0 items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("exercise.search")}
          aria-label={t("exercise.search")}
          className="min-h-11 min-w-0 flex-1 rounded-xl bg-surface px-4 text-body outline-none placeholder:text-dim"
        />
        <button
          type="button"
          onClick={onNew}
          className="min-h-11 shrink-0 rounded-full bg-accent px-4 text-caption font-semibold text-white"
        >
          + {t("exercise.new")}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["all", ...exerciseCategories, "custom"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-caption font-medium ${category === cat ? "bg-accent text-white" : "bg-surface text-dim"}`}
          >
            {cat === "all"
              ? t("exercise.all")
              : cat === "custom"
                ? t("exercise.custom")
                : t(`exercise.cat.${cat}`)}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-body text-dim">{t("exercise.empty")}</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((ex) => (
            <li key={ex.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (mode === "pick" ? onPick(ex) : onEdit(ex.id))}
                className="min-w-0 flex-1 py-3 text-left"
              >
                <p className="truncate font-medium">
                  {ex.name}
                  {ex.custom && (
                    <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-caption text-dim">
                      {t("exercise.custom")}
                    </span>
                  )}
                </p>
                <p className="truncate text-caption text-dim">
                  {ex.muscles.map((m) => t(`exercise.muscle.${m}`)).join(", ")} ·{" "}
                  {t(`exercise.eq.${ex.equipment}`)}
                </p>
                {ex.note && <p className="truncate text-caption text-accent">{ex.note}</p>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ExerciseForm({
  docs,
  id,
  language,
  t,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  language: Language;
  t: Say;
  onDone: (created?: ResolvedExercise) => void;
}) {
  const existing = id ? exerciseById(docs, id, language) : undefined;
  const seed = Boolean(id && isSeedExercise(id));

  const [name, setName] = useState(existing?.name ?? "");
  const [category, setCategory] = useState<ExerciseCategory>(existing?.category ?? "push");
  const [muscles, setMuscles] = useState<MuscleGroup[]>(
    existing ? [...existing.muscles] : ["chest"],
  );
  const [equipment, setEquipment] = useState<Equipment>(existing?.equipment ?? "barbell");
  const [unit, setUnit] = useState<ExerciseUnit>(existing?.unit ?? "kg");
  const [unilateral, setUnilateral] = useState(existing?.unilateral ?? false);
  const [note, setNote] = useState(existing?.note ?? "");

  const toggleMuscle = (m: MuscleGroup) =>
    setMuscles((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  const onSave = async () => {
    const trimmed = name.trim();
    if (!seed && !trimmed) return;
    const data = {
      kind: "exercise" as const,
      name: seed && existing && trimmed === existing.name ? "" : trimmed,
      category,
      muscles: muscles.length ? muscles : ["chest" as const],
      equipment,
      unit,
      ...(unilateral ? { unilateral: true } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    const targetId = id ?? newId();
    await store.put(data, targetId);
    onDone(exerciseById(store.docs(), targetId, language));
  };

  const onDelete = () => {
    if (!id || seed) return;
    const doc = docs.find((d) => d.id === id);
    if (doc) undo.change(doc);
    onDone();
  };

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-caption text-dim">{t("exercise.name")}</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={seed}
          className="min-h-11 w-full rounded-xl bg-surface px-4 text-body outline-none disabled:opacity-60"
        />
      </div>

      {!seed && (
        <>
          <div>
            <p className="mb-1.5 text-caption text-dim">{t("exercise.category")}</p>
            <div className="flex flex-wrap gap-1.5">
              {exerciseCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                  className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${category === cat ? "bg-accent text-white" : "bg-surface text-dim"}`}
                >
                  {t(`exercise.cat.${cat}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-caption text-dim">{t("exercise.equipment")}</p>
            <div className="flex flex-wrap gap-1.5">
              {equipmentTypes.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  aria-pressed={equipment === eq}
                  onClick={() => setEquipment(eq)}
                  className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${equipment === eq ? "bg-accent text-white" : "bg-surface text-dim"}`}
                >
                  {t(`exercise.eq.${eq}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-caption text-dim">{t("exercise.unit")}</p>
            <div className="flex flex-wrap gap-1.5">
              {exerciseUnits.map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${unit === u ? "bg-accent text-white" : "bg-surface text-dim"}`}
                >
                  {t(`exercise.unit.${u}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-caption text-dim">{t("exercise.muscles")}</p>
            <div className="flex flex-wrap gap-1.5">
              {muscleGroups.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={muscles.includes(m)}
                  onClick={() => toggleMuscle(m)}
                  className={`min-h-9 rounded-full px-3 text-caption font-medium ${muscles.includes(m) ? "bg-accent text-white" : "bg-surface text-dim"}`}
                >
                  {t(`exercise.muscle.${m}`)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={unilateral}
            onClick={() => setUnilateral((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between rounded-xl bg-surface px-4 text-body"
          >
            <span>{t("workout.unilateral")}</span>
            <span className={unilateral ? "font-semibold text-accent" : "text-dim"}>
              {unilateral ? "✓" : "–"}
            </span>
          </button>
        </>
      )}

      <div>
        <label className="mb-1.5 block text-caption text-dim">{t("exercise.note")}</label>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-xl bg-surface px-4 py-3 text-body outline-none"
        />
      </div>

      {id && !seed && (
        <button
          type="button"
          onClick={onDelete}
          className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-danger"
        >
          {t("exercise.delete")}
        </button>
      )}

      <button
        type="button"
        disabled={!seed && !name.trim()}
        onClick={() => void onSave()}
        className="min-h-12 w-full rounded-full bg-accent text-body font-semibold text-white disabled:opacity-40"
      >
        {t("food.save")}
      </button>
    </div>
  );
}

export function WorkoutDetail({
  doc,
  docs,
  units,
  language,
  t,
  onClose,
}: {
  doc: Doc<Workout>;
  docs: Doc<Data>[];
  units: Units;
  language: Language;
  t: Say;
  onClose: () => void;
}) {
  const workout = doc.data;
  const stats = workoutStats(workout);
  const formatDay = dayFormat(language, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-caption text-dim">{formatDay(workout.day)}</p>
        <div className="mt-2 flex flex-wrap gap-4 text-caption text-dim">
          {stats.durationSec > 0 && (
            <span>
              {t("workout.duration")}:{" "}
              <strong className="text-ink">{formatDuration(stats.durationSec)}</strong>
            </span>
          )}
          <span>{t("workout.setsCount", { count: stats.workingSets })}</span>
          {stats.volumeKg > 0 && (
            <span>
              {t("workout.volume")}:{" "}
              <strong className="text-ink">
                {unitText(language, units, "weight", stats.volumeKg)}
              </strong>
            </span>
          )}
        </div>
        {workout.notes && <p className="mt-3 text-body text-dim">{workout.notes}</p>}
      </div>

      <div className="space-y-3">
        {(workout.entries ?? []).map((entry, idx) => (
          <section
            key={`${entry.exerciseId}:${String(idx + 1)}`}
            className="rounded-2xl bg-surface p-4"
          >
            <h3 className="mb-2 font-semibold">
              {exerciseName(docs, entry.exerciseId, language, entry.exerciseName)}
            </h3>
            {entry.note && <p className="mb-2 text-caption text-dim">{entry.note}</p>}
            <ul className="space-y-1 text-body">
              {entry.sets.map((set, sIdx) => (
                <li
                  key={`${entry.exerciseId}:${String(idx + 1)}:${String(sIdx + 1)}`}
                  className="flex items-center justify-between text-caption"
                >
                  <span className="text-dim">
                    {set.warmup ? t("workout.warmup") : `${t("workout.set")} ${sIdx + 1}`}
                  </span>
                  <span className="font-medium text-ink">
                    {set.weightKg !== undefined && set.weightKg > 0
                      ? `${unitText(language, units, "weight", set.weightKg)} × `
                      : ""}
                    {set.durationSec !== undefined
                      ? set.durationSecR !== undefined
                        ? `${set.durationSec}s / ${set.durationSecR}s`
                        : `${set.durationSec}s`
                      : set.repsR !== undefined
                        ? `${set.reps ?? 0} / ${set.repsR}`
                        : `${set.reps ?? 0} ${t("workout.reps")}`}
                    {set.rpe !== undefined ? ` · RPE ${set.rpe}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          undo.change(doc);
          onClose();
        }}
        className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-danger"
      >
        {t("workout.delete")}
      </button>
    </div>
  );
}

export function TemplateForm({
  docs,
  id,
  language,
  t,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  language: Language;
  t: Say;
  onDone: () => void;
}) {
  const existing = id ? templatesOf(docs).find((doc) => doc.id === id) : undefined;
  const [name, setName] = useState(existing?.data.name ?? "");
  const [items, setItems] = useState<(TemplateExercise & { uid: string })[]>(() =>
    (existing?.data.exercises ?? []).map((ex) => Object.assign({ uid: newId() }, ex)),
  );
  const [picking, setPicking] = useState(false);

  const addEx = (ex: ResolvedExercise) => {
    setItems((cur) => [
      ...cur,
      {
        uid: newId(),
        exerciseId: ex.id,
        sets: ex.unit === "cardio" ? 1 : 3,
        reps: ex.unit === "kg" || ex.unit === "reps" ? "8-12" : "",
        restSec: defaultRestSec,
        ...(ex.unilateral ? { uni: true as const } : {}),
      },
    ]);
    setPicking(false);
  };

  const move = (idx: number, delta: number) =>
    setItems((cur) => {
      const target = idx + delta;
      if (target < 0 || target >= cur.length) return cur;
      const next = [...cur];
      const [moved] = next.splice(idx, 1);
      if (moved) next.splice(target, 0, moved);
      return next;
    });

  const patch = (
    uid: string,
    fn: (item: TemplateExercise & { uid: string }) => TemplateExercise & { uid: string },
  ) => setItems((cur) => cur.map((item) => (item.uid === uid ? fn(item) : item)));

  const onSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const exercises: TemplateExercise[] = items.map((item) => ({
      exerciseId: item.exerciseId,
      sets: Math.max(1, Math.round(item.sets || 3)),
      ...(item.reps?.trim() ? { reps: item.reps.trim() } : {}),
      ...(item.restSec !== undefined && item.restSec >= 0
        ? { restSec: Math.round(item.restSec) }
        : {}),
      ...(item.uni ? { uni: true as const } : {}),
      ...(item.note?.trim() ? { note: item.note.trim() } : {}),
    }));
    const data: WorkoutTemplate = { kind: "workoutTemplate", name: trimmed, exercises };
    await store.put(data, id ?? newId());
    onDone();
  };

  if (picking) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setPicking(false)}
          className="text-body font-medium text-accent"
        >
          ← {t("cancel")}
        </button>
        <ExerciseLibrary
          docs={docs}
          language={language}
          t={t}
          mode="pick"
          onPick={addEx}
          onNew={() => {}}
          onEdit={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-caption text-dim">{t("workout.templateName")}</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Push A"
          className="min-h-11 w-full rounded-xl bg-surface px-4 text-body outline-none placeholder:text-dim"
        />
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.uid} className="space-y-2 rounded-2xl bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 flex-1 truncate font-semibold">
                {exerciseName(docs, item.exerciseId, language)}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="grid size-8 place-items-center rounded-full bg-bg text-caption text-dim disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => move(idx, 1)}
                  className="grid size-8 place-items-center rounded-full bg-bg text-caption text-dim disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={t("workout.removeExercise")}
                  onClick={() => setItems((cur) => cur.filter((x) => x.uid !== item.uid))}
                  className="grid size-8 place-items-center rounded-full bg-bg text-dim"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-caption text-dim">
                  {t("workout.targetSets")}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={item.sets}
                  onChange={(e) => {
                    const n = parseOptionalNumber(e.target.value);
                    patch(item.uid, (cur) => ({
                      ...cur,
                      sets: n ? Math.max(1, Math.round(n)) : 1,
                    }));
                  }}
                  className="min-h-10 w-full rounded-xl bg-bg px-2 text-center text-body outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-caption text-dim">
                  {t("workout.targetReps")}
                </label>
                <input
                  type="text"
                  value={item.reps ?? ""}
                  placeholder="8-12"
                  onChange={(e) => patch(item.uid, (cur) => ({ ...cur, reps: e.target.value }))}
                  className="min-h-10 w-full rounded-xl bg-bg px-2 text-center text-body outline-none placeholder:text-dim"
                />
              </div>
              <div>
                <label className="mb-1 block text-caption text-dim">{t("workout.restSec")}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={item.restSec ?? ""}
                  placeholder="90"
                  onChange={(e) => {
                    const n = parseOptionalNumber(e.target.value);
                    patch(item.uid, (cur) => {
                      const next = { ...cur };
                      if (n === undefined) delete next.restSec;
                      else next.restSec = Math.round(n);
                      return next;
                    });
                  }}
                  className="min-h-10 w-full rounded-xl bg-bg px-2 text-center text-body outline-none placeholder:text-dim"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setPicking(true)}
        className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-accent"
      >
        + {t("workout.addExercise")}
      </button>

      {existing && (
        <button
          type="button"
          onClick={() => {
            undo.change(existing);
            onDone();
          }}
          className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-danger"
        >
          {t("workout.deleteTemplate")}
        </button>
      )}

      <button
        type="button"
        disabled={!name.trim()}
        onClick={() => void onSave()}
        className="min-h-12 w-full rounded-full bg-accent text-body font-semibold text-white disabled:opacity-40"
      >
        {t("food.save")}
      </button>
    </div>
  );
}

export function PlanForm({
  docs,
  id,
  t,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  t: Say;
  onDone: () => void;
}) {
  const existing = id ? plansOf(docs).find((doc) => doc.id === id) : undefined;
  const templates = templatesOf(docs);
  const [name, setName] = useState(existing?.data.name ?? "");
  const [schedule, setSchedule] = useState<(string | null)[]>(() =>
    Array.from({ length: 7 }, (_, i) => existing?.data.schedule[i] ?? null),
  );
  const [active, setActive] = useState(existing ? Boolean(existing.data.active) : true);

  const onSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const targetId = id ?? newId();
    const data: WorkoutPlan = {
      kind: "workoutPlan",
      name: trimmed,
      schedule,
      ...(active ? { active: true as const } : {}),
    };
    await store.put(data, targetId);
    if (active) await activatePlan(store, store.docs(), targetId);
    onDone();
  };

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-caption text-dim">{t("workout.planName")}</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Push / Pull / Legs"
          className="min-h-11 w-full rounded-xl bg-surface px-4 text-body outline-none placeholder:text-dim"
        />
      </div>

      <div className="space-y-2">
        {([0, 1, 2, 3, 4, 5, 6] as const).map((dow) => (
          <div
            key={dow}
            className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2"
          >
            <span className="w-10 shrink-0 font-semibold">{t(`weekday.${dow}`)}</span>
            <select
              aria-label={t(`weekday.${dow}`)}
              value={schedule[dow] ?? ""}
              onChange={(e) =>
                setSchedule((cur) =>
                  cur.map((val, i) => (i === dow ? e.target.value || null : val)),
                )
              }
              className="min-h-10 min-w-0 flex-1 rounded-lg bg-bg px-3 text-body text-ink outline-none"
            >
              <option value="">{t("workout.restDay")}</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.data.name}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <button
        type="button"
        aria-pressed={active}
        onClick={() => setActive((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between rounded-xl bg-surface px-4 text-body"
      >
        <span>{t("workout.planActive")}</span>
        <span className={active ? "font-semibold text-accent" : "text-dim"}>
          {active ? "✓" : "–"}
        </span>
      </button>

      {existing && (
        <button
          type="button"
          onClick={() => {
            undo.change(existing);
            onDone();
          }}
          className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-danger"
        >
          {t("workout.deletePlan")}
        </button>
      )}

      <button
        type="button"
        disabled={!name.trim()}
        onClick={() => void onSave()}
        className="min-h-12 w-full rounded-full bg-accent text-body font-semibold text-white disabled:opacity-40"
      >
        {t("food.save")}
      </button>
    </div>
  );
}
