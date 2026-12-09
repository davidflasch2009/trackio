import { useEffect, useState } from "react";
import type { Data } from "@trackio/core/diary";
import {
  allExercises,
  equipmentTypes,
  exerciseById,
  exerciseCategories,
  exerciseCount,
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
import { dayFormat, weekdayKeys, type Key, type Language } from "@trackio/core/i18n";
import { newId, type Doc } from "@trackio/core/store";
import { importTrainioBackup } from "@trackio/core/trainio";
import { fromUnit, inUnit, unitText, type Units } from "@trackio/core/units";
import {
  activatePlan,
  activePlanOf,
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  defaultRestSec,
  derivedPace,
  detectWorkoutPRs,
  draftFromWorkout,
  estimateTemplateMinutes,
  exerciseChart,
  exerciseHistory,
  exercisePRs,
  finishDraft,
  formatDistance,
  formatDuration,
  formatTimerClock,
  isActivityWorkout,
  loggedActivitySports,
  nextScheduledWorkout,
  plansOf,
  popularSports,
  removeDraftExercise,
  removeDraftSet,
  repeatWorkout,
  restRemainingSec,
  sportGroups,
  sportMeta,
  sports,
  sportWeeklySeries,
  startDraft,
  startDraftFromTemplate,
  templatesOf,
  toggleDraftSetDone,
  trainedExercises,
  updateDraftEntry,
  updateDraftSet,
  weekdayMon,
  weeklyMuscleSets,
  weeklySportBreakdown,
  weeklyVolumeSeries,
  weeklyWorkoutSummary,
  workoutPRs,
  workoutsOf,
  workoutStats,
  type DraftEntry,
  type ProgressMetric,
  type Sport,
  type TemplateExercise,
  type Workout,
  type WorkoutDraft,
  type WorkoutMetrics,
  type WorkoutPlan,
  type WorkoutPR,
  type WorkoutTemplate,
  jointSpots,
  type WorkoutCheck,
} from "@trackio/core/workouts";
import { ratings } from "@trackio/core/health";
import { trainingNudges, trainingNudgeText } from "@trackio/core/trainingCoach";
import {
  experiences,
  profileId,
  profileOf,
  sessionMinutes,
  splits,
  trainingDays,
  trainingFocuses,
  trainingNotes,
  trainingPlaces,
  type Profile,
  type Training,
} from "@trackio/core/goals";
import {
  barbellPlates,
  defaultBarKg,
  estimatedMaxHr,
  heartZones,
  hiitPresets,
  hiitStateAt,
  hiitTotalSec,
  muscleSetMap,
  muscleZone,
  prependWarmupSets,
  trainingScore,
  warmupSets,
  workoutScore,
} from "@trackio/core/workoutExtras";
import { store, undo, workoutDraft } from "./store.ts";
import { Segmented, TextField } from "./main.tsx";

type Say = (key: Key, vars?: Record<string, number | string>) => string;

const progressMetrics: readonly ProgressMetric[] = ["e1rm", "weight", "volume", "reps"];
const oneDecimalFmt: Partial<Record<Language, Intl.NumberFormat>> = {};
const oneDecimalOf = (language: Language) =>
  (oneDecimalFmt[language] ??= new Intl.NumberFormat(language, { maximumFractionDigits: 1 }));

const launchTemplate = (
  tpl: Doc<WorkoutTemplate>,
  docs: Doc<Data>[],
  language: Language,
  planId?: string,
) => workoutDraft.set(startDraftFromTemplate(tpl, docs, language, Date.now(), planId));

const launchRepeat = (doc: Doc<Workout>, docs: Doc<Data>[], language: Language) =>
  workoutDraft.set(repeatWorkout(doc, docs, language, Date.now()));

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
  onOpenProgress,
  onOpenTools,
  onPickExercise,
  onOpenWorkout,
  onLogActivity,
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
  onOpenProgress: () => void;
  onOpenTools: () => void;
  onPickExercise: () => void;
  onOpenWorkout: (id: string) => void;
  onLogActivity: () => void;
  onEditTemplate: (id?: string) => void;
  onEditPlan: (id?: string) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState("");
  const [prBanner, setPrBanner] = useState<{
    workoutId: string;
    name: string;
    prs: WorkoutPR[];
  } | null>(null);
  const [importNote, setImportNote] = useState<{ text: string; failed?: true }>();
  const [checkId, setCheckId] = useState<string>();
  const [editingTraining, setEditingTraining] = useState(false);
  const profile = profileOf(docs);
  const checkDoc = checkId ? workoutsOf(docs).find((w) => w.id === checkId) : undefined;
  const formatDay = dayFormat(language, { weekday: "short", day: "numeric", month: "short" });

  const onImportTrainio = async (file: File) => {
    try {
      const res = await importTrainioBackup(store, await file.text(), language);
      setImportNote({
        text:
          res.total > 0
            ? t("data.trainioImported", {
                workouts: res.workouts,
                templates: res.templates,
                plans: res.plans,
              })
            : t("data.trainioNone"),
      });
    } catch {
      setImportNote({ text: t("data.invalid"), failed: true });
    }
  };

  const hasLiveDraft = Boolean(draft && !draft.editingId);
  useEffect(() => {
    if (!hasLiveDraft) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasLiveDraft]);

  if (!draft && (!profile.training || editingTraining)) {
    return (
      <TrainingForm
        profile={profile}
        t={t}
        onEdit={() => setEditingTraining(true)}
        onDone={() => setEditingTraining(false)}
      />
    );
  }

  if (draft) {
    const editing = Boolean(draft.editingId);
    const elapsedSec = Math.max(0, Math.floor((now - draft.startedAt) / 1000));
    const restSec = editing ? 0 : restRemainingSec(draft.rest, now);

    const onFinish = () => {
      const saved = finishDraft(draft, Date.now(), language);
      if (!saved) {
        setNotice(t("workout.emptyDraft"));
        return;
      }
      setNotice("");
      if (draft.editingId) {
        void store.put(saved, draft.editingId);
      } else {
        const id = newId();
        const prs = detectWorkoutPRs(docs, saved);
        void store.put(saved, id);
        if (prs.length > 0) setPrBanner({ workoutId: id, name: saved.name, prs });
        setCheckId(id);
      }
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
            <p className="text-body font-semibold text-dim">
              {editing ? t("workout.edit") : formatTimerClock(elapsedSec)}
            </p>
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
                {editing ? t("food.save") : t("workout.finish")}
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
                {t("workout.restLess")}
              </button>
              <button
                type="button"
                onClick={() => workoutDraft.update((d) => adjustRestTimer(d, 15, Date.now()))}
                className="min-h-10 rounded-full bg-bg px-3 text-caption font-medium"
              >
                {t("workout.restMore")}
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
  const exercisesCount = exerciseCount(docs);
  const week = weeklyWorkoutSummary(docs, today);
  const templates = templatesOf(docs);
  const templateMap = new Map(templates.map((tpl) => [tpl.id, tpl]));
  const plans = plansOf(docs);
  const activePlan = activePlanOf(docs);
  const otherPlans = plans.filter((p) => p.id !== activePlan?.id);
  const nextUp = nextScheduledWorkout(docs, today);
  const nudges = trainingNudges(docs, today, language);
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

      {prBanner && (
        <section className="flex items-start justify-between gap-3 rounded-2xl bg-accent/15 p-4 ring-1 ring-accent">
          <button
            type="button"
            onClick={() => {
              onOpenWorkout(prBanner.workoutId);
              setPrBanner(null);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <p className="font-semibold text-accent">
              {t("workout.prBanner", { count: prBanner.prs.length, name: prBanner.name })}
            </p>
            <p className="mt-0.5 truncate text-caption text-ink">
              {[...new Set(prBanner.prs.map((p) => p.exerciseName))].join(" · ")}
            </p>
          </button>
          <button
            type="button"
            aria-label={t("close")}
            onClick={() => setPrBanner(null)}
            className="min-h-9 min-w-9 shrink-0 rounded-full text-caption text-dim"
          >
            ×
          </button>
        </section>
      )}

      {checkDoc && (
        <section className="space-y-4 rounded-2xl p-4 ring-1 ring-line">
          <h2 className="text-heading font-semibold">{t("workout.check")}</h2>
          <WorkoutCheckForm doc={checkDoc} t={t} />
          <button
            type="button"
            onClick={() => setCheckId(undefined)}
            className="min-h-11 rounded-full bg-ink px-6 font-semibold text-bg"
          >
            {t(checkDoc.data.check ? "checkin.done" : "checkin.skip")}
          </button>
        </section>
      )}

      {nudges.length > 0 && (
        <div className="space-y-3">
          {nudges.map((nudge) => (
            <section key={nudge.kind} className="rounded-2xl border border-line p-4">
              <p className="text-caption text-dim">{t(`training.nudgeTitle.${nudge.kind}`)}</p>
              <p className="mt-1">{trainingNudgeText(t, nudge)}</p>
            </section>
          ))}
        </div>
      )}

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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => workoutDraft.set(startDraft(t("workout.free"), Date.now()))}
              className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-ink"
            >
              + {t("workout.free")}
            </button>
            <button
              type="button"
              onClick={onLogActivity}
              className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-accent"
            >
              + {t("workout.logActivity")}
            </button>
            <button
              type="button"
              onClick={onOpenTools}
              className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-dim"
            >
              {t("workout.tools")}
            </button>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => workoutDraft.set(startDraft(t("workout.free"), Date.now()))}
            className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-6 text-body font-semibold text-white wide:flex-none"
          >
            {t("workout.start")}
          </button>
          <button
            type="button"
            onClick={onLogActivity}
            className="flex min-h-12 items-center justify-center rounded-full bg-surface px-4 text-body font-semibold text-ink"
          >
            + {t("workout.logActivity")}
          </button>
          <button
            type="button"
            onClick={onOpenTools}
            className="flex min-h-12 items-center justify-center rounded-full bg-surface px-4 text-body font-medium text-dim"
          >
            {t("workout.tools")}
          </button>
        </div>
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

      {history.length > 0 && (
        <button
          type="button"
          onClick={onOpenProgress}
          className="block w-full rounded-2xl bg-surface p-4 text-left"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-caption font-medium text-dim">{t("workout.last7d")}</span>
            <span className="text-caption font-semibold text-accent">
              {t("workout.progress")} ›
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="min-w-0">
              <p className="truncate text-title font-bold">{week.sessions}</p>
              <p className="text-caption text-dim">
                {t("workout.sessions", { count: week.sessions })}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-title font-bold">
                {week.workingSets > 0
                  ? week.workingSets
                  : t("workout.min", { min: week.durationMin })}
              </p>
              <p className="text-caption text-dim">
                {week.workingSets > 0
                  ? t("workout.setsCount", { count: week.workingSets })
                  : t("workout.duration")}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-title font-bold">
                {week.volumeKg > 0
                  ? unitText(language, units, "weight", week.volumeKg)
                  : week.distanceM > 0
                    ? formatDistance(week.distanceM, units, language)
                    : unitText(language, units, "weight", 0)}
              </p>
              <p className="text-caption text-dim">
                {week.volumeKg > 0 || week.distanceM === 0
                  ? t("workout.volume")
                  : t("workout.distance")}
              </p>
            </div>
          </div>
        </button>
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
              const prs = workoutPRs(docs, id);
              const pace = derivedPace(
                data.sport,
                stats.durationSec,
                data.metrics?.distanceM,
                units,
              );
              const distLabel = data.metrics?.distanceM
                ? formatDistance(data.metrics.distanceM, units, language, data.sport)
                : "";
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onOpenWorkout(id)}
                    className="flex w-full items-center justify-between gap-4 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold">{data.name}</p>
                        {data.sport !== "strength" && (
                          <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-caption text-dim">
                            {t(`sport.${data.sport}`)}
                          </span>
                        )}
                        {prs.length > 0 && (
                          <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-caption font-semibold text-accent">
                            {t("workout.prBadge")}
                            {prs.length > 1 ? ` ×${prs.length}` : ""}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-caption text-dim">
                        {formatDay(data.day)}
                        {stats.durationSec > 0 ? ` · ${formatDuration(stats.durationSec)}` : ""}
                        {stats.workingSets > 0
                          ? ` · ${t("workout.setsCount", { count: stats.workingSets })}`
                          : ""}
                        {data.metrics?.avgHr ? ` · ${Math.round(data.metrics.avgHr)} bpm` : ""}
                      </p>
                    </div>
                    {distLabel ? (
                      <div className="shrink-0 text-right">
                        <p className="text-caption font-medium text-ink">{distLabel}</p>
                        {pace && <p className="text-caption text-dim">{pace.label}</p>}
                      </div>
                    ) : stats.volumeKg > 0 ? (
                      <span className="shrink-0 text-caption font-medium text-dim">
                        {unitText(language, units, "weight", stats.volumeKg)}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-wrap gap-2 pt-2">
        <button
          type="button"
          onClick={() => setEditingTraining(true)}
          className="min-h-11 rounded-full bg-surface px-4 text-caption font-medium text-dim"
        >
          {t("training.edit")}
        </button>
        <label className="relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-surface px-4 text-caption font-medium text-dim has-focus-visible:outline-2">
          {t("workout.importTrainio")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onImportTrainio(file);
            }}
          />
        </label>
        {importNote && (
          <p
            role="status"
            className={`w-full text-caption ${importNote.failed ? "text-danger" : "text-dim"}`}
          >
            {importNote.text}
          </p>
        )}
      </section>
    </div>
  );
}

function TrainingForm({
  profile,
  t,
  onEdit,
  onDone,
}: {
  profile: Profile;
  t: Say;
  onEdit: () => void;
  onDone: () => void;
}) {
  const training = profile.training ?? {};
  const save = (next: Training) => {
    onEdit();
    void store.put({ ...profile, training: next }, profileId);
  };
  const put = <K extends keyof Training>(key: K, value: Training[K]) => {
    const { [key]: old, ...rest } = training;
    save(old === value || value === undefined ? rest : { ...rest, [key]: value });
  };
  const row = <K extends "experience" | "focus" | "place" | "days" | "minutes" | "split">(
    key: K,
    options: readonly NonNullable<Training[K]>[],
    label: (option: NonNullable<Training[K]>) => string,
    cols?: number,
  ) => (
    <div>
      <p className="mb-1.5 text-body">{t(`training.${key}`)}</p>
      <Segmented<Training[K]>
        options={options}
        value={training[key]}
        name={t(`training.${key}`)}
        label={(option) => (option === undefined ? "" : label(option))}
        onPick={(option) => put(key, option)}
        {...(cols ? { cols } : {})}
      />
    </div>
  );
  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-day font-bold tracking-[-0.03em]">{t("training.title")}</h1>
        <p className="mt-2 text-dim">{t("training.intro")}</p>
      </div>
      <div className="flex flex-col gap-4">
        {row("experience", experiences, (x) => t(`experience.${x}`), 3)}
        {row("focus", trainingFocuses, (x) => t(`focus.${x}`), 2)}
        {row("place", trainingPlaces, (x) => t(`place.${x}`), 2)}
        {row("days", trainingDays, String, 7)}
        {row("minutes", sessionMinutes, (x) => t("workout.min", { min: x }))}
        {row("split", splits, (x) => t(`split.${x}`), 2)}
        {trainingNotes.map((key) => (
          <TextField
            key={key}
            label={t(`training.${key}`)}
            value={training[key]}
            parse={(text) => text.trim()}
            onChange={(text) => put(key, text)}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          if (!profile.training) save({});
          onDone();
        }}
        className="min-h-11 rounded-full bg-ink px-6 font-semibold text-bg"
      >
        {t(Object.keys(training).length > 0 ? "checkin.done" : "checkin.skip")}
      </button>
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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => workoutDraft.update((d) => addDraftSet(d, entry.uid))}
            className="min-h-10 rounded-full bg-bg px-4 text-caption font-medium text-accent"
          >
            + {t("workout.addSet")}
          </button>
          {unit === "kg" &&
            (() => {
              const workKg = Math.max(
                0,
                ...entry.sets.filter((s) => !s.warmup).map((s) => s.weightKg ?? 0),
              );
              return workKg > defaultBarKg ? (
                <button
                  type="button"
                  onClick={() =>
                    workoutDraft.update((d) => prependWarmupSets(d, entry.uid, workKg))
                  }
                  className="min-h-10 rounded-full bg-bg px-3.5 text-caption font-medium text-dim"
                >
                  {t("workout.addWarmup")}
                </button>
              ) : null;
            })()}
        </div>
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
  onProgress,
}: {
  docs: Doc<Data>[];
  language: Language;
  t: Say;
  mode: "browse" | "pick";
  onPick: (exercise: ResolvedExercise) => void;
  onNew: () => void;
  onEdit: (id: string) => void;
  onProgress?: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | "all" | "custom">("all");
  const all = allExercises(docs, language);
  const trainedIds =
    mode === "browse" && onProgress
      ? new Set(trainedExercises(docs, language).map((item) => item.exerciseId))
      : undefined;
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
              {mode === "browse" && onProgress && trainedIds?.has(ex.id) && (
                <button
                  type="button"
                  onClick={() => onProgress(ex.id)}
                  className="min-h-9 shrink-0 rounded-full bg-surface px-3 text-caption font-medium text-accent"
                >
                  {t("workout.progress")}
                </button>
              )}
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

function WorkoutCheckForm({ doc, t }: { doc: Doc<Workout>; t: Say }) {
  const check = doc.data.check ?? {};
  const put = <K extends keyof WorkoutCheck>(key: K, value: WorkoutCheck[K]) => {
    const { [key]: old, ...rest } = check;
    const next: WorkoutCheck = old === value ? rest : { ...rest, [key]: value };
    const { check: _, ...data } = doc.data;
    void store.put(Object.keys(next).length > 0 ? { ...data, check: next } : data, doc.id);
  };
  const scale = (key: "effort" | "pump" | "focus") => (
    <div>
      <p className="mb-1.5 text-body">{t(`workout.check.${key}`)}</p>
      <Segmented
        options={ratings}
        value={check[key]}
        cols={10}
        name={t(`workout.check.${key}`)}
        label={String}
        onPick={(n) => put(key, n)}
      />
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      {scale("effort")}
      {scale("pump")}
      <div>
        <p className="mb-1.5 text-body">{t("workout.check.joints")}</p>
        <Segmented
          options={jointSpots}
          value={check.joints}
          cols={2}
          name={t("workout.check.joints")}
          label={(spot) => t(`joint.${spot}`)}
          onPick={(spot) => put("joints", spot)}
        />
      </div>
      {scale("focus")}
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
  onOpenExercise,
  onEditActivity,
  onRepeatActivity,
}: {
  doc: Doc<Workout>;
  docs: Doc<Data>[];
  units: Units;
  language: Language;
  t: Say;
  onClose: () => void;
  onOpenExercise: (exerciseId: string) => void;
  onEditActivity: (id: string) => void;
  onRepeatActivity: (sport: Sport, name: string) => void;
}) {
  const workout = doc.data;
  const stats = workoutStats(workout);
  const score = workoutScore(docs, doc.id);
  const activity = isActivityWorkout(workout);
  const pace = derivedPace(workout.sport, stats.durationSec, workout.metrics?.distanceM, units);
  const prs = workoutPRs(docs, doc.id);
  const prsByExercise = new Map<string, WorkoutPR[]>();
  for (const pr of prs) {
    const list = prsByExercise.get(pr.exerciseId) ?? [];
    list.push(pr);
    prsByExercise.set(pr.exerciseId, list);
  }
  const formatDay = dayFormat(language, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-caption text-dim">{formatDay(workout.day)}</p>
          {workout.sport !== "strength" && (
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-caption text-ink">
              {t(`sport.${workout.sport}`)}
            </span>
          )}
          {score && (
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-accent">
              {t("workout.score")} {score.score} · {score.grade}
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-caption text-dim">
          {stats.durationSec > 0 && (
            <span>
              {t("workout.duration")}:{" "}
              <strong className="text-ink">{formatDuration(stats.durationSec)}</strong>
            </span>
          )}
          {stats.workingSets > 0 && (
            <span>{t("workout.setsCount", { count: stats.workingSets })}</span>
          )}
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

      {workout.metrics && (
        <section className="grid grid-cols-2 gap-3 rounded-2xl bg-surface p-4">
          {workout.metrics.distanceM !== undefined && workout.metrics.distanceM > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.distance")}</p>
              <p className="text-heading font-bold">
                {formatDistance(workout.metrics.distanceM, units, language, workout.sport)}
              </p>
            </div>
          )}
          {pace && (
            <div>
              <p className="text-caption text-dim">
                {sportMeta(workout.sport).paceMode === "speed"
                  ? t("workout.speed")
                  : t("workout.pace")}
              </p>
              <p className="text-heading font-bold whitespace-nowrap text-accent">{pace.label}</p>
            </div>
          )}
          {workout.metrics.elevationGainM !== undefined && workout.metrics.elevationGainM > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.elevation")}</p>
              <p className="text-heading font-bold">
                {Math.round(workout.metrics.elevationGainM)} m
              </p>
            </div>
          )}
          {workout.metrics.avgHr !== undefined && workout.metrics.avgHr > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.avgHr")}</p>
              <p className="text-heading font-bold">{Math.round(workout.metrics.avgHr)} bpm</p>
            </div>
          )}
          {workout.metrics.maxHr !== undefined && workout.metrics.maxHr > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.maxHr")}</p>
              <p className="text-heading font-bold">{Math.round(workout.metrics.maxHr)} bpm</p>
            </div>
          )}
          {workout.metrics.kcal !== undefined && workout.metrics.kcal > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.kcal")}</p>
              <p className="text-heading font-bold">{Math.round(workout.metrics.kcal)} kcal</p>
            </div>
          )}
          {workout.metrics.avgPowerW !== undefined && workout.metrics.avgPowerW > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.powerW")}</p>
              <p className="text-heading font-bold">{Math.round(workout.metrics.avgPowerW)} W</p>
            </div>
          )}
          {workout.metrics.avgCadence !== undefined && workout.metrics.avgCadence > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.cadence")}</p>
              <p className="text-heading font-bold">{Math.round(workout.metrics.avgCadence)}</p>
            </div>
          )}
          {workout.metrics.laps !== undefined && workout.metrics.laps > 0 && (
            <div>
              <p className="text-caption text-dim">{t("workout.laps")}</p>
              <p className="text-heading font-bold">
                {workout.metrics.laps}
                {workout.metrics.poolLengthM ? ` × ${workout.metrics.poolLengthM} m` : ""}
              </p>
            </div>
          )}
        </section>
      )}

      <div className="space-y-3">
        {(workout.entries ?? []).map((entry, idx) => {
          const entryPrs = prsByExercise.get(entry.exerciseId) ?? [];
          return (
            <section
              key={`${entry.exerciseId}:${String(idx + 1)}`}
              className="rounded-2xl bg-surface p-4"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenExercise(entry.exerciseId)}
                  className="min-w-0 flex-1 text-left font-semibold text-ink"
                >
                  <span className="truncate">
                    {exerciseName(docs, entry.exerciseId, language, entry.exerciseName)}
                  </span>
                  <span className="ml-1 text-dim">›</span>
                </button>
              </div>
              {entryPrs.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {entryPrs.map((pr) => (
                    <span
                      key={pr.kind}
                      className="rounded-full bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-accent"
                    >
                      {t("workout.prBadge")} · {t(`workout.pr.${pr.kind}`)}
                    </span>
                  ))}
                </div>
              )}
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
          );
        })}
      </div>

      {!activity && (
        <section className="space-y-4">
          <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.check")}
          </h3>
          <WorkoutCheckForm doc={doc} t={t} />
        </section>
      )}

      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (activity) onRepeatActivity(workout.sport, workout.name);
              else {
                launchRepeat(doc, docs, language);
                onClose();
              }
            }}
            className="min-h-11 flex-1 rounded-full bg-accent px-4 text-body font-semibold whitespace-nowrap text-white"
          >
            {t("workout.repeat")}
          </button>
          <button
            type="button"
            onClick={() => {
              if (activity) onEditActivity(doc.id);
              else {
                workoutDraft.set(draftFromWorkout(doc));
                onClose();
              }
            }}
            className="min-h-11 flex-1 rounded-full bg-surface px-4 text-body font-semibold whitespace-nowrap text-ink"
          >
            {t("workout.edit")}
          </button>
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
    </div>
  );
}

export function WorkoutProgress({
  docs,
  today,
  units,
  language,
  t,
  onOpenExercise,
}: {
  docs: Doc<Data>[];
  today: string;
  units: Units;
  language: Language;
  t: Say;
  onOpenExercise: (exerciseId: string) => void;
}) {
  const weeks = weeklyVolumeSeries(docs, today, 8);
  const maxVolume = Math.max(1, ...weeks.map((w) => w.volumeKg));
  const hasVolume = weeks.some((w) => w.volumeKg > 0);
  const muscles = weeklyMuscleSets(docs, today, language, 7);
  const maxMuscle = Math.max(1, ...muscles.map((m) => m.sets));
  const trained = trainedExercises(docs, language);
  const bySport = weeklySportBreakdown(docs, today, 7);
  const score = trainingScore(docs, today, language);
  const muscleMap = muscleSetMap(docs, today, language, 7);
  const activitySports = loggedActivitySports(docs);
  const [pickedSport, setPickedSport] = useState<Sport | undefined>(() => activitySports[0]);
  const activeSport =
    pickedSport && activitySports.includes(pickedSport) ? pickedSport : activitySports[0];
  const sportWeeks = activeSport ? sportWeeklySeries(docs, activeSport, today, 8) : [];
  const sportUsesDist = activeSport ? Boolean(sportMeta(activeSport).distance) : false;
  const maxSportVal = Math.max(
    1,
    ...sportWeeks.map((w) => (sportUsesDist ? w.distanceM : w.durationMin)),
  );
  const shortDay = dayFormat(language, { day: "numeric", month: "short" });
  const weekLabel = dayFormat(language, { day: "numeric", month: "numeric" });

  if (trained.length === 0 && weeks.every((w) => w.sessions === 0) && activitySports.length === 0) {
    return <p className="text-body text-dim">{t("workout.progressEmpty")}</p>;
  }

  return (
    <div className="space-y-6">
      {score && (
        <section className="space-y-3 rounded-2xl bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
              {t("workout.trainingScore")}
            </h3>
            <span className="shrink-0 text-title font-bold whitespace-nowrap text-accent">
              {score.score} / 100
            </span>
          </div>
          <div className="space-y-2">
            {(
              [
                ["workout.scoreConsistency", score.consistency, 40],
                ["workout.scoreProgression", score.progression, 35],
                ["workout.scoreBalance", score.balance, 25],
              ] as const
            ).map(([labelKey, val, max]) => (
              <div key={labelKey} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-caption">
                  <span className="truncate text-dim">{t(labelKey)}</span>
                  <span className="shrink-0 font-semibold text-ink">
                    {val} / {max}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-bg">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.round((val / max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {muscles.length > 0 && <WebBodyMap counts={muscleMap} t={t} />}

      {bySport.length > 0 && (
        <section className="space-y-2.5 rounded-2xl bg-surface p-4">
          <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.bySport")}
          </h3>
          <div className="divide-y divide-line">
            {bySport.map((row) => (
              <div key={row.sport} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{t(`sport.${row.sport}`)}</p>
                  <p className="text-caption text-dim">
                    {t("workout.sessions", { count: row.sessions })}
                    {row.durationMin > 0 ? ` · ${formatDuration(row.durationMin * 60)}` : ""}
                  </p>
                </div>
                {row.distanceM > 0 && (
                  <span className="shrink-0 text-caption font-semibold text-accent">
                    {formatDistance(row.distanceM, units, language, row.sport)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeSport && sportWeeks.length > 0 && (
        <section className="space-y-3 rounded-2xl bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
              {t("workout.sportWeekly")}
            </h3>
            {sportWeeks.at(-1) && (
              <span className="text-caption font-semibold text-ink">
                {sportUsesDist
                  ? formatDistance(sportWeeks.at(-1)!.distanceM, units, language, activeSport) ||
                    "0"
                  : formatDuration(sportWeeks.at(-1)!.durationMin * 60)}
              </span>
            )}
          </div>
          {activitySports.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {activitySports.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  aria-pressed={activeSport === sp}
                  onClick={() => setPickedSport(sp)}
                  className={`min-h-8 rounded-full px-3 text-caption font-medium ${activeSport === sp ? "bg-accent text-white" : "bg-bg text-dim"}`}
                >
                  {t(`sport.${sp}`)}
                </button>
              ))}
            </div>
          )}
          <div className="grid h-36 grid-cols-8 items-end gap-1.5 pt-2">
            {sportWeeks.map((w) => {
              const v = sportUsesDist ? w.distanceM : w.durationMin;
              const pct = v > 0 ? Math.max(10, Math.round((v / maxSportVal) * 100)) : 4;
              return (
                <div key={w.weekStart} className="flex h-full min-w-0 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-lg ${v > 0 ? "bg-accent" : "bg-line"}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] text-dim">
                    {weekLabel(w.weekStart)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {hasVolume && (
        <section className="space-y-3 rounded-2xl bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
              {t("workout.weeklyVolume")}
            </h3>
            {weeks.at(-1) && (
              <span className="text-caption font-semibold text-ink">
                {unitText(language, units, "weight", weeks.at(-1)!.volumeKg)}
              </span>
            )}
          </div>
          <div className="grid h-36 grid-cols-8 items-end gap-1.5 pt-2">
            {weeks.map((w) => {
              const pct =
                w.volumeKg > 0 ? Math.max(10, Math.round((w.volumeKg / maxVolume) * 100)) : 4;
              return (
                <div key={w.weekStart} className="flex h-full min-w-0 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-lg ${w.volumeKg > 0 ? "bg-accent" : "bg-line"}`}
                      style={{ height: `${pct}%` }}
                      title={`${shortDay(w.weekStart)}: ${unitText(language, units, "weight", w.volumeKg)}`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] text-dim">
                    {weekLabel(w.weekStart)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {muscles.length > 0 && (
        <section className="space-y-2.5 rounded-2xl bg-surface p-4">
          <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.muscleSets")}
          </h3>
          <div className="space-y-2">
            {muscles.map((m) => {
              const zone = muscleZone(m.sets);
              return (
                <div key={m.muscle} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-caption">
                    <span className="font-medium text-ink">{t(`exercise.muscle.${m.muscle}`)}</span>
                    <div className="flex items-center gap-2">
                      {zone !== "none" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${zone === "optimal" ? "bg-accent/15 text-accent" : "bg-bg text-dim"}`}
                        >
                          {t(`workout.zone.${zone}`)}
                        </span>
                      )}
                      <span className="text-dim">{t("workout.setsCount", { count: m.sets })}</span>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-bg">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${Math.round((m.sets / maxMuscle) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {trained.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
            {t("workout.exerciseProgress")}
          </h3>
          <ul className="divide-y divide-line">
            {trained.map((item) => (
              <li key={item.exerciseId}>
                <button
                  type="button"
                  onClick={() => onOpenExercise(item.exerciseId)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="truncate text-caption text-dim">
                      {t("workout.sessions", { count: item.sessions })} · {shortDay(item.lastDay)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {item.bestE1rmKg > 0 ? (
                      <p className="text-caption font-semibold text-accent">
                        {t("workout.metric.e1rm")}{" "}
                        {unitText(language, units, "weight", item.bestE1rmKg)}
                      </p>
                    ) : item.bestReps > 0 ? (
                      <p className="text-caption font-semibold text-accent">
                        {item.bestReps} {t("workout.reps")}
                      </p>
                    ) : null}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function ExerciseProgress({
  docs,
  exerciseId,
  units,
  language,
  t,
  onOpenWorkout,
}: {
  docs: Doc<Data>[];
  exerciseId: string;
  units: Units;
  language: Language;
  t: Say;
  onOpenWorkout: (workoutId: string) => void;
}) {
  const sessions = exerciseHistory(docs, exerciseId);
  const prs = exercisePRs(docs, exerciseId);
  const hasWeight = sessions.some((s) => s.bestWeightKg > 0);
  const [metric, setMetric] = useState<ProgressMetric>(hasWeight ? "e1rm" : "reps");
  const activeMetric = !hasWeight && metric !== "reps" ? "reps" : metric;
  const chartData = exerciseChart(sessions, activeMetric, units);
  const formatDay = dayFormat(language, { day: "numeric", month: "short", year: "numeric" });
  const fmt = oneDecimalOf(language);

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl bg-surface p-4">
        <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
          {t("workout.bestRecords")}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {prs.bestE1rmKg && (
            <div>
              <p className="text-caption text-dim">{t("workout.pr.e1rm")}</p>
              <p className="text-heading font-bold">
                {unitText(language, units, "weight", prs.bestE1rmKg.value)}
              </p>
            </div>
          )}
          {prs.bestWeightKg && (
            <div>
              <p className="text-caption text-dim">{t("workout.pr.weight")}</p>
              <p className="text-heading font-bold whitespace-nowrap">
                {unitText(language, units, "weight", prs.bestWeightKg.value)} ×{" "}
                {prs.bestWeightKg.reps}
              </p>
            </div>
          )}
          {prs.bestReps && (
            <div>
              <p className="text-caption text-dim">{t("workout.pr.reps")}</p>
              <p className="text-heading font-bold">
                {prs.bestReps.value} {t("workout.reps")}
              </p>
            </div>
          )}
          {prs.bestVolumeKg && (
            <div>
              <p className="text-caption text-dim">{t("workout.pr.volume")}</p>
              <p className="text-heading font-bold">
                {unitText(language, units, "weight", prs.bestVolumeKg.value)}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3">
        {hasWeight && (
          <div className="grid grid-cols-4 gap-1 rounded-full bg-surface p-1">
            {progressMetrics.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={activeMetric === m}
                onClick={() => setMetric(m)}
                className={`min-h-9 rounded-full px-2 text-caption font-medium ${activeMetric === m ? "bg-accent text-white" : "text-dim"}`}
              >
                {t(`workout.metric.${m}`)}
              </button>
            ))}
          </div>
        )}

        {chartData ? (
          <div className="relative mt-2 mr-14 h-40 border-y border-line">
            <span className="absolute -top-2.5 -right-14 text-caption text-dim">
              {fmt.format(chartData.hi)}
            </span>
            <span className="absolute -right-14 -bottom-2.5 text-caption text-dim">
              {fmt.format(chartData.lo)}
            </span>
            {chartData.points.length > 1 && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="h-full w-full overflow-visible"
              >
                <polyline
                  fill="none"
                  className="stroke-accent"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  points={chartData.points.map((p) => `${p.x * 100},${(1 - p.y) * 100}`).join(" ")}
                />
              </svg>
            )}
            {chartData.points.map((p) => (
              <i
                key={p.workoutId}
                className={`absolute size-2.5 -translate-1/2 rounded-full ${p.isPr ? "bg-accent ring-2 ring-accent/30" : "bg-accent"}`}
                style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%` }}
                title={`${formatDay(p.day)}: ${fmt.format(p.value)}`}
              />
            ))}
          </div>
        ) : (
          <p className="text-body text-dim">{t("workout.noChartData")}</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
          {t("workout.history")}
        </h3>
        <ul className="divide-y divide-line">
          {sessions.toReversed().map((s) => (
            <li key={s.workoutId}>
              <button
                type="button"
                onClick={() => onOpenWorkout(s.workoutId)}
                className="w-full py-3 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{formatDay(s.day)}</p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {s.prs.length > 0 && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-caption font-semibold text-accent">
                        {t("workout.prBadge")}
                      </span>
                    )}
                    {s.bestE1rmKg > 0 && (
                      <span className="text-caption text-dim">
                        {unitText(language, units, "weight", s.bestE1rmKg)}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-0.5 truncate text-caption text-dim">
                  {s.sets
                    .filter((set) => set.done && !set.warmup)
                    .map((set) =>
                      set.weightKg
                        ? `${unitText(language, units, "weight", set.weightKg)} × ${set.reps ?? 0}`
                        : `${set.reps ?? 0} ${t("workout.reps")}`,
                    )
                    .join(" · ")}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </section>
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
          placeholder={t("workout.planNameHint")}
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

export function ActivityForm({
  docs,
  today,
  id,
  initialSport,
  initialName,
  units,
  t,
  onDone,
}: {
  docs: Doc<Data>[];
  today: string;
  id?: string;
  initialSport?: Sport;
  initialName?: string;
  units: Units;
  t: Say;
  onDone: () => void;
}) {
  const existing = id ? workoutsOf(docs).find((w) => w.id === id) : undefined;
  const imperialDist = units.height === "in";
  const [sport, setSport] = useState<Sport>(existing?.data.sport ?? initialSport ?? "running");
  const [showAllSports, setShowAllSports] = useState(
    () => !popularSports.includes(existing?.data.sport ?? initialSport ?? "running"),
  );
  const [name, setName] = useState(existing?.data.name ?? initialName ?? "");
  const [day, setDay] = useState(existing?.data.day ?? today);
  const [durationMin, setDurationMin] = useState(() => {
    const sec = existing ? workoutStats(existing.data).durationSec : 0;
    return sec > 0 ? String(Math.round(sec / 60)) : "";
  });
  const [distance, setDistance] = useState(() => {
    const m = existing?.data.metrics?.distanceM;
    if (!m) return "";
    if ((existing?.data.sport ?? initialSport) === "swimming") return String(Math.round(m));
    return String(Number((imperialDist ? m / 1609.344 : m / 1000).toFixed(2)));
  });
  const [elevation, setElevation] = useState(() =>
    existing?.data.metrics?.elevationGainM
      ? String(Math.round(existing.data.metrics.elevationGainM))
      : "",
  );
  const [avgHr, setAvgHr] = useState(() =>
    existing?.data.metrics?.avgHr ? String(Math.round(existing.data.metrics.avgHr)) : "",
  );
  const [maxHr, setMaxHr] = useState(() =>
    existing?.data.metrics?.maxHr ? String(Math.round(existing.data.metrics.maxHr)) : "",
  );
  const [kcal, setKcal] = useState(() =>
    existing?.data.metrics?.kcal ? String(Math.round(existing.data.metrics.kcal)) : "",
  );
  const [cadence, setCadence] = useState(() =>
    existing?.data.metrics?.avgCadence ? String(Math.round(existing.data.metrics.avgCadence)) : "",
  );
  const [powerW, setPowerW] = useState(() =>
    existing?.data.metrics?.avgPowerW ? String(Math.round(existing.data.metrics.avgPowerW)) : "",
  );
  const [laps, setLaps] = useState(() =>
    existing?.data.metrics?.laps ? String(existing.data.metrics.laps) : "",
  );
  const [poolLengthM, setPoolLengthM] = useState(() =>
    existing?.data.metrics?.poolLengthM ? String(existing.data.metrics.poolLengthM) : "25",
  );
  const [notes, setNotes] = useState(existing?.data.notes ?? "");

  const meta = sportMeta(sport);
  const durMinNum = parseOptionalNumber(durationMin) ?? 0;
  const durSec = Math.round(durMinNum * 60);
  const distNum = parseOptionalNumber(distance);
  const lapsNum = parseOptionalNumber(laps);
  const poolNum = parseOptionalNumber(poolLengthM);
  const distanceM =
    distNum !== undefined && distNum > 0
      ? Math.round(meta.swimming ? distNum : imperialDist ? distNum * 1609.344 : distNum * 1000)
      : meta.swimming && lapsNum && poolNum
        ? Math.round(lapsNum * poolNum)
        : undefined;
  const pace = derivedPace(sport, durSec, distanceM, units);
  const canSave = durSec > 0 || (distanceM !== undefined && distanceM > 0);

  const onSave = async () => {
    if (!canSave) return;
    const metrics: WorkoutMetrics = {};
    if (distanceM !== undefined && distanceM > 0) metrics.distanceM = distanceM;
    const elevNum = parseOptionalNumber(elevation);
    if (meta.elevation && elevNum && elevNum > 0) metrics.elevationGainM = Math.round(elevNum);
    const avgHrNum = parseOptionalNumber(avgHr);
    if (avgHrNum && avgHrNum > 0) metrics.avgHr = Math.round(avgHrNum);
    const maxHrNum = parseOptionalNumber(maxHr);
    if (maxHrNum && maxHrNum > 0) metrics.maxHr = Math.round(maxHrNum);
    const kcalNum = parseOptionalNumber(kcal);
    if (kcalNum && kcalNum > 0) metrics.kcal = Math.round(kcalNum);
    const cadNum = parseOptionalNumber(cadence);
    if (meta.cadence && cadNum && cadNum > 0) metrics.avgCadence = Math.round(cadNum);
    const powNum = parseOptionalNumber(powerW);
    if (meta.power && powNum && powNum > 0) metrics.avgPowerW = Math.round(powNum);
    if (meta.swimming && lapsNum && lapsNum > 0) {
      metrics.laps = Math.round(lapsNum);
      if (poolNum && poolNum > 0) metrics.poolLengthM = Math.round(poolNum);
    }

    const startedAt =
      existing && existing.data.day === day
        ? existing.data.startedAt
        : day === today
          ? Date.now()
          : new Date(`${day}T12:00:00`).getTime();
    const endedAt = startedAt + durSec * 1000;
    const data: Workout = {
      kind: "workout",
      day,
      sport,
      name: name.trim() || t(`sport.${sport}`),
      startedAt,
      endedAt,
      ...(durSec > 0 ? { durationSec: durSec } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(Object.keys(metrics).length > 0 ? { metrics } : {}),
      ...(existing?.data.source ? { source: existing.data.source } : {}),
    };
    await store.put(data, existing?.id);
    onDone();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-caption text-dim">{t("workout.sport")}</p>
          <button
            type="button"
            onClick={() => setShowAllSports((v) => !v)}
            className="text-caption font-medium text-accent"
          >
            {t("workout.allSports")} ({sports.length})
          </button>
        </div>

        {showAllSports ? (
          <div className="space-y-3">
            {sportGroups.map((group) => {
              const items = sports.filter(
                (sp) => sportMeta(sp).group === group && !sportMeta(sp).strength,
              );
              if (items.length === 0) return null;
              return (
                <div key={group} className="space-y-1.5">
                  <p className="text-caption text-dim">{t(`sportGroup.${group}`)}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        aria-pressed={sport === sp}
                        onClick={() => setSport(sp)}
                        className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${sport === sp ? "bg-accent text-white" : "bg-surface text-dim"}`}
                      >
                        {t(`sport.${sp}`)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {popularSports.map((sp) => (
              <button
                key={sp}
                type="button"
                aria-pressed={sport === sp}
                onClick={() => setSport(sp)}
                className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${sport === sp ? "bg-accent text-white" : "bg-surface text-dim"}`}
              >
                {t(`sport.${sp}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.name")}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(`sport.${sport}`)}
            aria-label={t("workout.name")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.date")}</label>
          <input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            aria-label={t("workout.date")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.durationMin")}</label>
          <input
            type="text"
            inputMode="decimal"
            value={durationMin}
            onChange={(e) => setDurationMin(e.target.value)}
            placeholder="30"
            aria-label={t("workout.durationMin")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
          />
        </div>
        {meta.distance && (
          <div>
            <label className="mb-1.5 block text-caption text-dim">
              {meta.swimming
                ? t("workout.distanceM")
                : imperialDist
                  ? t("workout.distanceMi")
                  : t("workout.distanceKm")}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              placeholder={meta.swimming ? "1000" : "5"}
              aria-label={t("workout.distance")}
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
        )}
      </div>

      {pace && (
        <div className="flex items-center justify-between rounded-2xl bg-accent/15 px-4 py-2.5">
          <span className="text-caption font-medium text-accent">
            {meta.paceMode === "speed" ? t("workout.speed") : t("workout.pace")}
          </span>
          <span className="text-body font-bold text-accent">{pace.label}</span>
        </div>
      )}

      {meta.swimming && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.laps")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={laps}
              onChange={(e) => setLaps(e.target.value)}
              placeholder="40"
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.poolLengthM")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={poolLengthM}
              onChange={(e) => setPoolLengthM(e.target.value)}
              placeholder="25"
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.avgHr")}</label>
          <input
            type="text"
            inputMode="numeric"
            value={avgHr}
            onChange={(e) => setAvgHr(e.target.value)}
            placeholder="148"
            aria-label={t("workout.avgHr")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.maxHr")}</label>
          <input
            type="text"
            inputMode="numeric"
            value={maxHr}
            onChange={(e) => setMaxHr(e.target.value)}
            placeholder="172"
            aria-label={t("workout.maxHr")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-caption text-dim">{t("workout.kcal")}</label>
          <input
            type="text"
            inputMode="numeric"
            value={kcal}
            onChange={(e) => setKcal(e.target.value)}
            placeholder="350"
            aria-label={t("workout.kcal")}
            className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
          />
        </div>
        {meta.elevation && (
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.elevationM")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={elevation}
              onChange={(e) => setElevation(e.target.value)}
              placeholder="120"
              aria-label={t("workout.elevationM")}
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
        )}
        {meta.cadence && (
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.cadence")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={cadence}
              onChange={(e) => setCadence(e.target.value)}
              placeholder="170"
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
        )}
        {meta.power && (
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.powerW")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={powerW}
              onChange={(e) => setPowerW(e.target.value)}
              placeholder="190"
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none placeholder:text-dim"
            />
          </div>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-caption text-dim">{t("workout.notes")}</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-xl bg-surface px-3.5 py-2.5 text-body outline-none"
        />
      </div>

      {existing && (
        <button
          type="button"
          onClick={() => {
            undo.change(existing);
            onDone();
          }}
          className="min-h-11 w-full rounded-full bg-surface text-body font-medium text-danger"
        >
          {t("workout.delete")}
        </button>
      )}

      <button
        type="button"
        disabled={!canSave}
        onClick={() => void onSave()}
        className="min-h-12 w-full rounded-full bg-accent text-body font-semibold text-white disabled:opacity-40"
      >
        {t("food.save")}
      </button>
    </div>
  );
}

const zoneOpacity = (zone: ReturnType<typeof muscleZone>) =>
  zone === "optimal" ? 0.95 : zone === "good" ? 0.65 : zone === "low" ? 0.35 : 0.9;

const muscleFill = (sets: number) => {
  const zone = muscleZone(sets);
  if (zone === "none") return { fill: "var(--line)", fillOpacity: 0.75 };
  if (zone === "high") return { fill: "var(--danger)", fillOpacity: 0.85 };
  return { fill: "var(--accent)", fillOpacity: zoneOpacity(zone) };
};

function WebBodyMap({ counts, t }: { counts: Partial<Record<MuscleGroup, number>>; t: Say }) {
  const fillOf = (m: MuscleGroup) => muscleFill(counts[m] ?? 0);
  const labelOf = (m: MuscleGroup) => `${t(`exercise.muscle.${m}`)}: ${counts[m] ?? 0}`;

  return (
    <section className="space-y-3 rounded-2xl bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-caption font-medium tracking-[0.02em] text-dim uppercase">
          {t("workout.bodyMap")}
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-dim">
          {(["low", "good", "optimal", "high"] as const).map((z) => (
            <span key={z} className="flex items-center gap-1">
              <span
                className="inline-block size-2 rounded-full"
                style={{
                  background: z === "high" ? "var(--danger)" : "var(--accent)",
                  opacity: zoneOpacity(z),
                }}
              />
              {t(`workout.zone.${z}`)}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <figure className="flex flex-col items-center gap-1.5">
          <svg
            viewBox="0 0 120 220"
            className="h-48 w-full max-w-32"
            role="img"
            aria-label={t("workout.front")}
          >
            <circle cx="60" cy="18" r="11" fill="var(--line)" fillOpacity={0.6} />
            <rect x="54" y="29" width="12" height="8" rx="3" fill="var(--line)" fillOpacity={0.6} />

            <g {...fillOf("shoulders")}>
              <title>{labelOf("shoulders")}</title>
              <ellipse cx="32" cy="48" rx="10" ry="8" />
              <ellipse cx="88" cy="48" rx="10" ry="8" />
            </g>
            <g {...fillOf("chest")}>
              <title>{labelOf("chest")}</title>
              <rect x="40" y="40" width="19" height="22" rx="6" />
              <rect x="61" y="40" width="19" height="22" rx="6" />
            </g>
            <g {...fillOf("biceps")}>
              <title>{labelOf("biceps")}</title>
              <rect x="22" y="56" width="11" height="28" rx="5" />
              <rect x="87" y="56" width="11" height="28" rx="5" />
            </g>
            <g {...fillOf("forearms")}>
              <title>{labelOf("forearms")}</title>
              <rect x="19" y="86" width="10" height="28" rx="4.5" />
              <rect x="91" y="86" width="10" height="28" rx="4.5" />
            </g>
            <g {...fillOf("abs")}>
              <title>{labelOf("abs")}</title>
              <rect x="44" y="65" width="32" height="39" rx="7" />
            </g>
            <g {...fillOf("abductors")}>
              <title>{labelOf("abductors")}</title>
              <rect x="37" y="106" width="8" height="20" rx="4" />
              <rect x="75" y="106" width="8" height="20" rx="4" />
            </g>
            <g {...fillOf("adductors")}>
              <title>{labelOf("adductors")}</title>
              <rect x="55" y="110" width="4.5" height="32" rx="2" />
              <rect x="60.5" y="110" width="4.5" height="32" rx="2" />
            </g>
            <g {...fillOf("quads")}>
              <title>{labelOf("quads")}</title>
              <rect x="41" y="108" width="14" height="50" rx="6" />
              <rect x="65" y="108" width="14" height="50" rx="6" />
            </g>
            <g {...fillOf("calves")}>
              <title>{labelOf("calves")}</title>
              <rect x="43" y="162" width="12" height="44" rx="5.5" />
              <rect x="65" y="162" width="12" height="44" rx="5.5" />
            </g>
          </svg>
          <figcaption className="text-caption text-dim">{t("workout.front")}</figcaption>
        </figure>

        <figure className="flex flex-col items-center gap-1.5">
          <svg
            viewBox="0 0 120 220"
            className="h-48 w-full max-w-32"
            role="img"
            aria-label={t("workout.back")}
          >
            <circle cx="60" cy="18" r="11" fill="var(--line)" fillOpacity={0.6} />
            <rect x="54" y="29" width="12" height="8" rx="3" fill="var(--line)" fillOpacity={0.6} />

            <g {...fillOf("traps")}>
              <title>{labelOf("traps")}</title>
              <path d="M44 37 L76 37 L84 48 L60 55 L36 48 Z" />
            </g>
            <g {...fillOf("rear_delts")}>
              <title>{labelOf("rear_delts")}</title>
              <ellipse cx="31" cy="49" rx="9" ry="7" />
              <ellipse cx="89" cy="49" rx="9" ry="7" />
            </g>
            <g {...fillOf("back")}>
              <title>{labelOf("back")}</title>
              <rect x="40" y="51" width="40" height="31" rx="7" />
            </g>
            <g {...fillOf("triceps")}>
              <title>{labelOf("triceps")}</title>
              <rect x="22" y="57" width="11" height="27" rx="5" />
              <rect x="87" y="57" width="11" height="27" rx="5" />
            </g>
            <g {...fillOf("forearms")}>
              <title>{labelOf("forearms")}</title>
              <rect x="19" y="86" width="10" height="28" rx="4.5" />
              <rect x="91" y="86" width="10" height="28" rx="4.5" />
            </g>
            <g {...fillOf("lower_back")}>
              <title>{labelOf("lower_back")}</title>
              <rect x="45" y="84" width="30" height="19" rx="5" />
            </g>
            <g {...fillOf("glutes")}>
              <title>{labelOf("glutes")}</title>
              <rect x="40" y="105" width="19" height="24" rx="8" />
              <rect x="61" y="105" width="19" height="24" rx="8" />
            </g>
            <g {...fillOf("hamstrings")}>
              <title>{labelOf("hamstrings")}</title>
              <rect x="41" y="131" width="15" height="30" rx="6" />
              <rect x="64" y="131" width="15" height="30" rx="6" />
            </g>
            <g {...fillOf("calves")}>
              <title>{labelOf("calves")}</title>
              <rect x="43" y="164" width="12" height="42" rx="5.5" />
              <rect x="65" y="164" width="12" height="42" rx="5.5" />
            </g>
          </svg>
          <figcaption className="text-caption text-dim">{t("workout.back")}</figcaption>
        </figure>
      </div>
    </section>
  );
}

type ToolTab = "hiit" | "plates" | "warmup" | "hr";

const hiitPresetKeys: Record<string, Key> = {
  tabata: "workout.hiitPreset.tabata",
  "30_30": "workout.hiitPreset.30_30",
  "4x4": "workout.hiitPreset.4x4",
  emom: "workout.hiitPreset.emom",
};

const plateHeightPct = (kg: number) =>
  kg >= 25 ? 92 : kg >= 20 ? 84 : kg >= 15 ? 74 : kg >= 10 ? 64 : kg >= 5 ? 52 : 42;

const saveHiitSession = (today: string, name: string, durationSec: number, notes: string) => {
  const endedAt = Date.now();
  const data: Workout = {
    kind: "workout",
    day: today,
    sport: "hiit",
    name,
    startedAt: endedAt - durationSec * 1000,
    endedAt,
    durationSec,
    notes,
  };
  return store.put(data);
};

export function WorkoutTools({
  docs,
  today,
  units,
  language,
  t,
  onDone,
}: {
  docs: Doc<Data>[];
  today: string;
  units: Units;
  language: Language;
  t: Say;
  onDone: () => void;
}) {
  const [tool, setTool] = useState<ToolTab>("hiit");

  // HIIT state
  const [workSec, setWorkSec] = useState("20");
  const [restSec, setRestSec] = useState("10");
  const [rounds, setRounds] = useState("8");
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const hiitConfig = {
    workSec: Math.max(5, Math.round(parseOptionalNumber(workSec) ?? 20)),
    restSec: Math.max(0, Math.round(parseOptionalNumber(restSec) ?? 10)),
    rounds: Math.max(1, Math.round(parseOptionalNumber(rounds) ?? 8)),
  };
  const hiitTotal = hiitTotalSec(hiitConfig);
  const hiitState = hiitStateAt(hiitConfig, elapsedSec);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= hiitTotal) {
          setRunning(false);
          return hiitTotal;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, hiitTotal]);

  const applyPreset = (p: (typeof hiitPresets)[number]) => {
    setRunning(false);
    setElapsedSec(0);
    setWorkSec(String(p.workSec));
    setRestSec(String(p.restSec));
    setRounds(String(p.rounds));
  };

  const saveHiitWorkout = async () => {
    const durationSec = elapsedSec > 0 ? elapsedSec : hiitTotal;
    await saveHiitSession(
      today,
      t("sport.hiit"),
      durationSec,
      `${hiitConfig.workSec}s / ${hiitConfig.restSec}s × ${hiitConfig.rounds}`,
    );
    onDone();
  };

  // Plate calculator state
  const [targetKgText, setTargetKgText] = useState("100");
  const [barKgText, setBarKgText] = useState(String(defaultBarKg));
  const targetKg = parseOptionalNumber(targetKgText) ?? 0;
  const barKg = parseOptionalNumber(barKgText) ?? defaultBarKg;
  const plates = barbellPlates(targetKg, barKg);
  const expandedPlates = plates.perSide.flatMap((p) =>
    Array.from({ length: p.count }, (_, idx) => ({ kg: p.plateKg, key: `${p.plateKg}-${idx}` })),
  );

  // Warmup state
  const [workKgText, setWorkKgText] = useState("100");
  const [warmupBarText, setWarmupBarText] = useState(String(defaultBarKg));
  const warmupList = warmupSets(
    parseOptionalNumber(workKgText) ?? 0,
    parseOptionalNumber(warmupBarText) ?? defaultBarKg,
  );

  // HR zones state
  const [maxHrText, setMaxHrText] = useState(() => String(estimatedMaxHr(docs, today)));
  const maxHrVal = parseOptionalNumber(maxHrText) ?? estimatedMaxHr(docs, today);
  const zones = heartZones(maxHrVal);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {(["hiit", "plates", "warmup", "hr"] as const).map((tabId) => (
          <button
            key={tabId}
            type="button"
            aria-pressed={tool === tabId}
            onClick={() => setTool(tabId)}
            className={`min-h-9 rounded-full px-3.5 text-caption font-medium whitespace-nowrap ${tool === tabId ? "bg-accent text-white" : "bg-surface text-dim"}`}
          >
            {t(`workout.tool.${tabId}`)}
          </button>
        ))}
      </div>

      {tool === "hiit" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {hiitPresets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="min-h-9 rounded-full bg-surface px-3 text-caption font-medium text-ink"
              >
                {t(hiitPresetKeys[p.id] ?? "workout.tool.hiit")}
              </button>
            ))}
          </div>

          <section className="space-y-3 rounded-2xl bg-surface p-5 text-center">
            <div className="flex items-center justify-between text-caption">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  hiitState.phase === "work"
                    ? "bg-accent/15 text-accent"
                    : hiitState.phase === "rest"
                      ? "bg-bg text-ink"
                      : "bg-bg text-dim"
                }`}
              >
                {hiitState.phase === "work"
                  ? t("workout.hiitWork")
                  : hiitState.phase === "rest"
                    ? t("workout.hiitRest")
                    : t("workout.hiitDone")}
              </span>
              <span className="text-dim">
                {t("workout.hiitRounds")}: {hiitState.round} / {hiitState.rounds}
              </span>
            </div>
            <p className="text-hero font-bold tabular-nums">
              {formatTimerClock(hiitState.remainingSec)}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-bg">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{
                  width: `${Math.round((hiitState.elapsedSec / Math.max(1, hiitTotal)) * 100)}%`,
                }}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (hiitState.phase === "done") {
                    setElapsedSec(0);
                    setRunning(true);
                  } else {
                    setRunning((r) => !r);
                  }
                }}
                className="min-h-11 flex-1 rounded-full bg-accent px-4 text-body font-semibold text-white"
              >
                {running ? t("workout.hiitPause") : t("workout.hiitStart")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setElapsedSec(0);
                }}
                className="min-h-11 rounded-full bg-bg px-4 text-body font-medium text-ink"
              >
                {t("workout.hiitReset")}
              </button>
            </div>
          </section>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-caption text-dim">{t("workout.hiitWorkSec")}</label>
              <input
                type="text"
                inputMode="numeric"
                value={workSec}
                onChange={(e) => {
                  setRunning(false);
                  setElapsedSec(0);
                  setWorkSec(e.target.value);
                }}
                aria-label={t("workout.hiitWorkSec")}
                className="min-h-11 w-full rounded-xl bg-surface px-3 text-body outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-caption text-dim">{t("workout.hiitRestSec")}</label>
              <input
                type="text"
                inputMode="numeric"
                value={restSec}
                onChange={(e) => {
                  setRunning(false);
                  setElapsedSec(0);
                  setRestSec(e.target.value);
                }}
                aria-label={t("workout.hiitRestSec")}
                className="min-h-11 w-full rounded-xl bg-surface px-3 text-body outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-caption text-dim">{t("workout.hiitRounds")}</label>
              <input
                type="text"
                inputMode="numeric"
                value={rounds}
                onChange={(e) => {
                  setRunning(false);
                  setElapsedSec(0);
                  setRounds(e.target.value);
                }}
                aria-label={t("workout.hiitRounds")}
                className="min-h-11 w-full rounded-xl bg-surface px-3 text-body outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => void saveHiitWorkout()}
            className="min-h-12 w-full rounded-full bg-surface text-body font-semibold text-accent"
          >
            {t("workout.hiitLog")} ({formatDuration(elapsedSec > 0 ? elapsedSec : hiitTotal)})
          </button>
        </div>
      )}

      {tool === "plates" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-caption text-dim">
                {t("workout.targetWeight")}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetKgText}
                onChange={(e) => setTargetKgText(e.target.value)}
                aria-label={t("workout.targetWeight")}
                className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-caption text-dim">{t("workout.barWeight")}</label>
              <input
                type="text"
                inputMode="decimal"
                value={barKgText}
                onChange={(e) => setBarKgText(e.target.value)}
                aria-label={t("workout.barWeight")}
                className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[60, 80, 100, 120, 140].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setTargetKgText(String(w))}
                className="min-h-8 rounded-full bg-surface px-3 text-caption font-medium text-ink"
              >
                {w} kg
              </button>
            ))}
          </div>

          <section className="space-y-3 rounded-2xl bg-surface p-4">
            <div className="flex h-20 items-center justify-center gap-0.5">
              <div className="h-2.5 w-6 rounded-l-full bg-line" />
              {[...expandedPlates].reverse().map((p) => (
                <div
                  key={`l-${p.key}`}
                  className="w-3 rounded-sm bg-accent"
                  style={{ height: `${plateHeightPct(p.kg)}%` }}
                  title={`${p.kg} kg`}
                />
              ))}
              <div className="h-2.5 w-20 bg-dim/40" />
              {expandedPlates.map((p) => (
                <div
                  key={`r-${p.key}`}
                  className="w-3 rounded-sm bg-accent"
                  style={{ height: `${plateHeightPct(p.kg)}%` }}
                  title={`${p.kg} kg`}
                />
              ))}
              <div className="h-2.5 w-6 rounded-r-full bg-line" />
            </div>

            <div className="flex items-baseline justify-between gap-2 text-caption">
              <span className="text-dim">{t("workout.perSide")}</span>
              <span className="font-semibold text-ink">
                {t("workout.achievedWeight", {
                  weight: unitText(language, units, "weight", plates.achievedKg),
                })}
              </span>
            </div>

            {plates.perSide.length === 0 ? (
              <p className="text-body text-dim">{t("workout.barOnly")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {plates.perSide.map((p) => (
                  <span
                    key={p.plateKg}
                    className="rounded-full bg-bg px-3 py-1 text-caption font-semibold text-ink"
                  >
                    {p.count} × {p.plateKg} kg
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tool === "warmup" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-caption text-dim">
                {t("workout.workWeight")}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={workKgText}
                onChange={(e) => setWorkKgText(e.target.value)}
                aria-label={t("workout.workWeight")}
                className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-caption text-dim">{t("workout.barWeight")}</label>
              <input
                type="text"
                inputMode="decimal"
                value={warmupBarText}
                onChange={(e) => setWarmupBarText(e.target.value)}
                aria-label={t("workout.barWeight")}
                className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
              />
            </div>
          </div>

          <section className="divide-y divide-line rounded-2xl bg-surface px-4">
            {warmupList.map((set, idx) => (
              <div
                key={`${set.weightKg ?? 0}-${set.reps ?? 0}`}
                className="flex items-center justify-between py-3"
              >
                <span className="text-caption text-dim">
                  {t("workout.warmup")} {idx + 1}
                </span>
                <span className="text-body font-semibold text-ink">
                  {unitText(language, units, "weight", set.weightKg ?? 0)} × {set.reps ?? 0}{" "}
                  {t("workout.reps")}
                </span>
              </div>
            ))}
          </section>
        </div>
      )}

      {tool === "hr" && (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-caption text-dim">{t("workout.hrMax")}</label>
            <input
              type="text"
              inputMode="numeric"
              value={maxHrText}
              onChange={(e) => setMaxHrText(e.target.value)}
              aria-label={t("workout.hrMax")}
              className="min-h-11 w-full rounded-xl bg-surface px-3.5 text-body outline-none"
            />
          </div>

          <section className="divide-y divide-line rounded-2xl bg-surface px-4">
            {zones.map((z) => (
              <div key={z.zone} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{t(`workout.hrZone.${z.zone}`)}</p>
                  <p className="text-caption text-dim">
                    {z.minPct}–{z.maxPct}%
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-accent tabular-nums">
                  {z.minBpm}–{z.maxBpm} bpm
                </span>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
