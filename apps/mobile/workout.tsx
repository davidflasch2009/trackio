import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { numberText, parseAmount, type Data } from "@trackio/core/diary";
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
import { dayFormat, numberFormat, weekdayKeys, type Key, type Language } from "@trackio/core/i18n";
import { newId, type Doc } from "@trackio/core/store";
import { colors, type palettes, type type as typeScale } from "@trackio/core/theme";
import { fromUnit, unitInput, unitText, type Units } from "@trackio/core/units";
import {
  activatePlan,
  activityWorkout,
  activePlanOf,
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  defaultRestSec,
  derivedPace,
  draftFromWorkout,
  estimateTemplateMinutes,
  exerciseChart,
  exerciseHistory,
  exercisePRs,
  finishDraft,
  formatDistance,
  formatElevation,
  distanceUnit,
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
  trainedExerciseIds,
  toggled,
  withCheck,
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
  withTrainingNotes,
  trainingPlaces,
  type Profile,
  type Training,
  type TrainingNote,
} from "@trackio/core/goals";
import {
  barbellPlates,
  defaultBarKg,
  estimatedMaxHr,
  muscleZoneOpacity,
  plateHeight,
  zoneMinutes,
  heartZones,
  hiitPresets,
  hiitState,
  hiitWorkout,
  plateSets,
  toggleHiit,
  type HiitConfig,
  type HiitRun,
  muscleSetMap,
  muscleZone,
  prependWarmupSets,
  trainingScore,
  warmupSets,
  workoutScore,
} from "@trackio/core/workoutExtras";
import { store, undo, workoutDraft } from "./store";

export type MobilePalette = (typeof palettes)["light"] & {
  accent: string;
  scheme: "light" | "dark";
};
type Say = (key: Key, vars?: Record<string, number | string>) => string;
type FontFn = (name: keyof typeof typeScale) => TextStyle;

export type WorkoutPrimitives = {
  Tap: (props: PressableProps & { style?: StyleProp<ViewStyle> }) => ReactNode;
  Button: (props: {
    label: string;
    c: MobilePalette;
    kind?: "primary" | "secondary" | "danger";
    disabled?: boolean;
    onPress: () => void;
  }) => ReactNode;
  Chip: (props: {
    label: string;
    pressed: boolean;
    c: MobilePalette;
    onPress: () => void;
  }) => ReactNode;
  Prominent: (props: { label: string; c: MobilePalette; onPress: () => void }) => ReactNode;
  Line: (props: { points: { x: number; y: number }[]; color: string }) => ReactNode;
  Segmented: <T>(props: {
    options: readonly T[];
    value: T | undefined;
    label: (option: T) => string;
    onPick: (option: T) => void;
    c: MobilePalette;
    cols?: number;
    name?: string;
  }) => ReactNode;
  TextField: (props: {
    label: string;
    value: string | undefined;
    parse: (text: string) => string | undefined;
    c: MobilePalette;
    onChange: (value: string | undefined) => void;
    onBlur?: () => void;
  }) => ReactNode;
  font: FontFn;
};

const progressMetrics: readonly ProgressMetric[] = ["e1rm", "weight", "volume", "reps"];

function NumberInput({
  value,
  onValue,
  ...props
}: Omit<ComponentProps<typeof TextInput>, "value" | "onChangeText"> & {
  value: string;
  onValue: (value: number | undefined) => void;
}) {
  const [typed, setTyped] = useState(value);
  return (
    <TextInput
      keyboardType="decimal-pad"
      {...props}
      value={numberText(typed, value)}
      onChangeText={(text) => {
        setTyped(text);
        onValue(parseAmount(text));
      }}
    />
  );
}

export function WorkoutScreen({
  docs,
  today,
  draft,
  units,
  language,
  t,
  c,
  topInset,
  bottomInset,
  ui,
  onOpenLibrary,
  onOpenProgress,
  onOpenTools,
  onPickExercise,
  onOpenWorkout,
  onLogActivity,
  onEditTemplate,
  onEditPlan,
  onImportTrainio,
}: {
  docs: Doc<Data>[];
  today: string;
  draft: WorkoutDraft | null;
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  topInset: number;
  bottomInset: number;
  ui: WorkoutPrimitives;
  onOpenLibrary: () => void;
  onOpenProgress: () => void;
  onOpenTools: () => void;
  onPickExercise: () => void;
  onOpenWorkout: (id: string) => void;
  onLogActivity: () => void;
  onEditTemplate: (id?: string) => void;
  onEditPlan: (id?: string) => void;
  onImportTrainio: () => Promise<{ text: string; failed?: true } | undefined>;
}) {
  const { Tap, Button, Prominent, font } = ui;
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState("");
  const [importNote, setImportNote] = useState<{ text: string; failed?: true }>();
  const [prBanner, setPrBanner] = useState<{ workoutId: string; name: string } | null>(null);
  const bannerPrs = prBanner ? workoutPRs(docs, prBanner.workoutId) : [];
  const [checkId, setCheckId] = useState<string>();
  const [historyLimit, setHistoryLimit] = useState(20);
  const [editingTraining, setEditingTraining] = useState(false);
  const profile = profileOf(docs);
  const checkDoc = checkId ? workoutsOf(docs).find((w) => w.id === checkId) : undefined;
  const formatDay = dayFormat(language, { weekday: "short", day: "numeric", month: "short" });
  const hasLiveDraft = Boolean(draft && !draft.editingId);

  useEffect(() => {
    if (!hasLiveDraft) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasLiveDraft]);

  if (!draft && (!profile.training || editingTraining)) {
    return (
      <MobileTrainingForm
        profile={profile}
        t={t}
        c={c}
        ui={ui}
        topInset={topInset}
        bottomInset={bottomInset}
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
        void store.put(saved, id);
        setPrBanner({ workoutId: id, name: saved.name });
        setCheckId(id);
      }
      workoutDraft.set(null);
    };

    const onDiscard = () => {
      setNotice("");
      workoutDraft.set(null);
      undo.offer(() => workoutDraft.set(draft));
    };

    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: topInset + 24,
            paddingBottom: bottomInset + 96,
            paddingHorizontal: 16,
            gap: 16,
          }}
        >
          <View style={{ gap: 8 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text style={[font("body"), { fontWeight: "600", color: c.dim }]}>
                {editing ? t("workout.edit") : formatTimerClock(elapsedSec)}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Tap
                  accessibilityRole="button"
                  onPress={onDiscard}
                  style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: "center" }}
                >
                  <Text style={[font("body"), { color: colors.danger, fontWeight: "600" }]}>
                    {t("workout.discard")}
                  </Text>
                </Tap>
                <Button
                  label={editing ? t("food.save") : t("workout.finish")}
                  kind="primary"
                  c={c}
                  onPress={onFinish}
                />
              </View>
            </View>
            <TextInput
              value={draft.name}
              accessibilityLabel={t("workout.name")}
              placeholder={t("workout.free")}
              placeholderTextColor={c.dim}
              onChangeText={(name) => workoutDraft.update((d) => ({ ...d, name }))}
              style={[font("day"), { fontWeight: "700", letterSpacing: -0.6, color: c.ink }]}
            />
          </View>

          {!!notice && (
            <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 12 }}>
              <Text style={[font("body"), { color: colors.danger }]}>{notice}</Text>
            </View>
          )}

          {restSec > 0 && (
            <View
              style={{
                backgroundColor: c.surface,
                borderRadius: 16,
                padding: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                <Text style={[font("caption"), { color: c.dim }]}>{t("workout.rest")}</Text>
                <Text style={[font("heading"), { fontWeight: "700", color: c.accent }]}>
                  {formatTimerClock(restSec)}
                </Text>
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Tap
                  onPress={() => workoutDraft.update((d) => adjustRestTimer(d, -15, Date.now()))}
                  style={{
                    minHeight: 36,
                    paddingHorizontal: 12,
                    borderRadius: 18,
                    backgroundColor: c.bg,
                    justifyContent: "center",
                  }}
                >
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                    {t("workout.restLess")}
                  </Text>
                </Tap>
                <Tap
                  onPress={() => workoutDraft.update((d) => adjustRestTimer(d, 15, Date.now()))}
                  style={{
                    minHeight: 36,
                    paddingHorizontal: 12,
                    borderRadius: 18,
                    backgroundColor: c.bg,
                    justifyContent: "center",
                  }}
                >
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                    {t("workout.restMore")}
                  </Text>
                </Tap>
                <Tap
                  onPress={() => workoutDraft.update(clearRestTimer)}
                  style={{
                    minHeight: 36,
                    paddingHorizontal: 12,
                    borderRadius: 18,
                    backgroundColor: c.bg,
                    justifyContent: "center",
                  }}
                >
                  <Text style={[font("caption"), { color: c.dim }]}>{t("workout.restSkip")}</Text>
                </Tap>
              </View>
            </View>
          )}

          <TextInput
            value={draft.notes ?? ""}
            accessibilityLabel={t("workout.notes")}
            placeholder={t("workout.notes")}
            placeholderTextColor={c.dim}
            multiline
            onChangeText={(text) =>
              workoutDraft.update((d) => {
                const next = { ...d };
                if (text) next.notes = text;
                else delete next.notes;
                return next;
              })
            }
            style={[
              font("body"),
              {
                backgroundColor: c.surface,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: c.ink,
                minHeight: 48,
              },
            ]}
          />

          {draft.entries.map((entry) => (
            <MobileDraftExerciseCard
              key={entry.uid}
              entry={entry}
              docs={docs}
              units={units}
              language={language}
              t={t}
              c={c}
              ui={ui}
            />
          ))}
        </ScrollView>

        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: bottomInset + 12,
          }}
        >
          <Prominent label={`+ ${t("workout.addExercise")}`} c={c} onPress={onPickExercise} />
        </View>
      </View>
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
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topInset + 24,
          paddingBottom: bottomInset + 96,
          paddingHorizontal: 16,
          gap: 20,
        }}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text style={[font("day"), { fontWeight: "700", letterSpacing: -0.6, color: c.ink }]}>
            {t("tab.workout")}
          </Text>
          <Button
            label={`${t("workout.library")} (${exercisesCount})`}
            kind="secondary"
            c={c}
            onPress={onOpenLibrary}
          />
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            label={`+ ${t("workout.logActivity")}`}
            kind="secondary"
            c={c}
            onPress={onLogActivity}
          />
          <Button label={t("workout.tools")} kind="secondary" c={c} onPress={onOpenTools} />
        </View>

        {nudges.map((nudge) => (
          <View
            key={nudge.kind}
            style={{
              padding: 16,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: c.line,
              gap: 4,
            }}
          >
            <Text style={[font("caption"), { color: c.dim }]}>
              {t(`training.nudgeTitle.${nudge.kind}`)}
            </Text>
            <Text style={[font("body"), { color: c.ink }]}>{trainingNudgeText(t, nudge)}</Text>
          </View>
        ))}

        {prBanner && bannerPrs.length > 0 && (
          <View
            style={{
              backgroundColor: `${c.accent}1f`,
              borderWidth: 1,
              borderColor: c.accent,
              borderRadius: 16,
              padding: 14,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Tap
              onPress={() => {
                onOpenWorkout(prBanner.workoutId);
                setPrBanner(null);
              }}
              style={{ flex: 1, gap: 2 }}
            >
              <Text style={[font("body"), { fontWeight: "600", color: c.accent }]}>
                {t("workout.prBanner", { count: bannerPrs.length, name: prBanner.name })}
              </Text>
              <Text numberOfLines={1} style={[font("caption"), { color: c.ink }]}>
                {[...new Set(bannerPrs.map((p) => p.exerciseName))].join(" · ")}
              </Text>
            </Tap>
            <Tap
              hitSlop={10}
              accessibilityLabel={t("close")}
              onPress={() => setPrBanner(null)}
              style={{
                minWidth: 32,
                minHeight: 32,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[font("body"), { color: c.dim }]}>×</Text>
            </Tap>
          </View>
        )}

        {checkDoc && (
          <MobileCheckCard
            doc={checkDoc}
            t={t}
            c={c}
            ui={ui}
            onDone={() => setCheckId(undefined)}
          />
        )}

        {nextUp && (
          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  {t("workout.nextUp")} · {whenLabel(nextUp.inDays, nextUp.dow)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[font("heading"), { fontWeight: "700", color: c.ink }]}
                >
                  {nextUp.template.data.name}
                </Text>
                <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                  {nextUp.plan.data.name} ·{" "}
                  {t("workout.exercisesCount", { count: nextUp.template.data.exercises.length })}
                  {estimateTemplateMinutes(nextUp.template.data) > 0
                    ? ` · ${t("workout.estMin", { min: estimateTemplateMinutes(nextUp.template.data) })}`
                    : ""}
                </Text>
              </View>
              <Button
                label={t("workout.startNow")}
                kind="primary"
                c={c}
                onPress={() =>
                  workoutDraft.set(
                    startDraftFromTemplate(
                      nextUp.template,
                      docs,
                      language,
                      Date.now(),
                      nextUp.plan.id,
                    ),
                  )
                }
              />
            </View>
          </View>
        )}

        <View style={{ gap: 10 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={[
                font("caption"),
                { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
              ]}
            >
              {t("workout.plan")}
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {activePlan && (
                <Tap hitSlop={10} onPress={() => onEditPlan(activePlan.id)}>
                  <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                    {t("workout.editPlan")}
                  </Text>
                </Tap>
              )}
              <Tap hitSlop={10} onPress={() => onEditPlan(undefined)}>
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  + {t("workout.newPlan")}
                </Text>
              </Tap>
            </View>
          </View>

          {activePlan ? (
            <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 12 }}>
              <Text style={[font("body"), { fontWeight: "600", color: c.ink }]}>
                {activePlan.data.name}
              </Text>
              <View style={{ flexDirection: "row", gap: 4 }}>
                {([0, 1, 2, 3, 4, 5, 6] as const).map((dow) => {
                  const tpl = templateMap.get(activePlan.data.schedule[dow] ?? "");
                  const isToday = dow === todayDow;
                  return (
                    <Tap
                      key={dow}
                      onPress={() =>
                        tpl
                          ? workoutDraft.set(
                              startDraftFromTemplate(
                                tpl,
                                docs,
                                language,
                                Date.now(),
                                activePlan.id,
                              ),
                            )
                          : onEditPlan(activePlan.id)
                      }
                      style={{
                        flex: 1,
                        minHeight: 54,
                        borderRadius: 12,
                        backgroundColor: isToday ? `${c.accent}1f` : c.bg,
                        borderWidth: isToday ? 1.5 : 0,
                        borderColor: c.accent,
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: 2,
                        gap: 2,
                      }}
                    >
                      <Text
                        style={[
                          font("caption"),
                          {
                            color: isToday ? c.accent : c.dim,
                            fontWeight: isToday ? "700" : "500",
                          },
                        ]}
                      >
                        {t(weekdayKeys[dow])}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[font("caption"), { color: c.ink, fontWeight: "600" }]}
                      >
                        {tpl ? tpl.data.name : "–"}
                      </Text>
                    </Tap>
                  );
                })}
              </View>

              {otherPlans.length > 0 && (
                <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8, gap: 6 }}>
                  {otherPlans.map((plan) => (
                    <View
                      key={plan.id}
                      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                    >
                      <Tap
                        onPress={() => onEditPlan(plan.id)}
                        style={{ flex: 1, paddingVertical: 6 }}
                      >
                        <Text numberOfLines={1} style={[font("body"), { color: c.ink }]}>
                          {plan.data.name}
                        </Text>
                      </Tap>
                      <Tap
                        onPress={() => void activatePlan(store, docs, plan.id)}
                        style={{
                          minHeight: 36,
                          paddingHorizontal: 12,
                          borderRadius: 18,
                          backgroundColor: c.bg,
                          justifyContent: "center",
                        }}
                      >
                        <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                          {t("workout.planActivate")}
                        </Text>
                      </Tap>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <Text style={[font("body"), { color: c.dim }]}>{t("workout.planEmpty")}</Text>
          )}
        </View>

        <View style={{ gap: 10 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text
              style={[
                font("caption"),
                { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
              ]}
            >
              {t("workout.templates")}
            </Text>
            <Tap hitSlop={10} onPress={() => onEditTemplate(undefined)}>
              <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                + {t("workout.newTemplate")}
              </Text>
            </Tap>
          </View>

          {templates.length === 0 ? (
            <Text style={[font("body"), { color: c.dim }]}>{t("workout.templatesEmpty")}</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {templates.map((tpl) => {
                const sets = tpl.data.exercises.reduce((s, e) => s + Math.max(1, e.sets), 0);
                const mins = estimateTemplateMinutes(tpl.data);
                return (
                  <View
                    key={tpl.id}
                    style={{
                      backgroundColor: c.surface,
                      borderRadius: 16,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <Tap onPress={() => onEditTemplate(tpl.id)} style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={[font("body"), { fontWeight: "600", color: c.ink }]}
                      >
                        {tpl.data.name}
                      </Text>
                      <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                        {t("workout.exercisesCount", { count: tpl.data.exercises.length })}
                        {sets > 0 ? ` · ${t("workout.setsCount", { count: sets })}` : ""}
                        {mins > 0 ? ` · ${t("workout.estMin", { min: mins })}` : ""}
                      </Text>
                    </Tap>
                    <Tap
                      onPress={() =>
                        workoutDraft.set(
                          startDraftFromTemplate(tpl, docs, language, Date.now(), activePlan?.id),
                        )
                      }
                      style={{
                        minHeight: 40,
                        paddingHorizontal: 16,
                        borderRadius: 20,
                        backgroundColor: c.bg,
                        justifyContent: "center",
                      }}
                    >
                      <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                        {t("workout.startNow")}
                      </Text>
                    </Tap>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {history.length > 0 && (
          <Tap
            onPress={onOpenProgress}
            style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 12 }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={[font("caption"), { color: c.dim, fontWeight: "600" }]}>
                {t("workout.last7d")}
              </Text>
              <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                {t("workout.progress")} ›
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[font("title"), { fontWeight: "700", color: c.ink }]}
                >
                  {week.sessions}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {t("workout.sessions", { count: week.sessions })}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[font("title"), { fontWeight: "700", color: c.ink }]}
                >
                  {week.workingSets > 0
                    ? week.workingSets
                    : t("workout.min", { min: week.durationMin })}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {week.workingSets > 0
                    ? t("workout.setsCount", { count: week.workingSets })
                    : t("workout.duration")}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[font("title"), { fontWeight: "700", color: c.ink }]}
                >
                  {week.volumeKg > 0
                    ? unitText(language, units, "weight", week.volumeKg)
                    : week.distanceM > 0
                      ? formatDistance(week.distanceM, units, language)
                      : unitText(language, units, "weight", 0)}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {week.volumeKg > 0 || week.distanceM === 0
                    ? t("workout.volume")
                    : t("workout.distance")}
                </Text>
              </View>
            </View>
          </Tap>
        )}

        <View style={{ gap: 8 }}>
          <Text
            style={[
              font("caption"),
              { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
            ]}
          >
            {t("workout.history")}
          </Text>
          {history.length === 0 ? (
            <Text style={[font("body"), { color: c.dim }]}>{t("workout.historyEmpty")}</Text>
          ) : (
            <View>
              {history.slice(0, historyLimit).map(({ id, data }) => {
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
                  <Tap
                    key={id}
                    onPress={() => onOpenWorkout(id)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderColor: c.line,
                      gap: 12,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text
                          numberOfLines={1}
                          style={[font("body"), { fontWeight: "600", color: c.ink, flexShrink: 1 }]}
                        >
                          {data.name}
                        </Text>
                        {data.sport !== "strength" && (
                          <View
                            style={{
                              backgroundColor: c.surface,
                              borderRadius: 10,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text style={[font("caption"), { color: c.dim }]}>
                              {t(`sport.${data.sport}`)}
                            </Text>
                          </View>
                        )}
                        {prs.length > 0 && (
                          <View
                            style={{
                              backgroundColor: `${c.accent}1f`,
                              borderRadius: 10,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text style={[font("caption"), { color: c.accent, fontWeight: "700" }]}>
                              {t("workout.prBadge")}
                              {prs.length > 1 ? ` ×${prs.length}` : ""}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                        {formatDay(data.day)}
                        {stats.durationSec > 0 ? ` · ${formatDuration(stats.durationSec)}` : ""}
                        {stats.workingSets > 0
                          ? ` · ${t("workout.setsCount", { count: stats.workingSets })}`
                          : ""}
                        {data.metrics?.avgHr
                          ? ` · ${String(Math.round(data.metrics.avgHr))} bpm`
                          : ""}
                      </Text>
                    </View>
                    {distLabel ? (
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                          {distLabel}
                        </Text>
                        {pace && (
                          <Text style={[font("caption"), { color: c.dim }]}>{pace.label}</Text>
                        )}
                      </View>
                    ) : stats.volumeKg > 0 ? (
                      <Text style={[font("caption"), { color: c.dim, fontWeight: "500" }]}>
                        {unitText(language, units, "weight", stats.volumeKg)}
                      </Text>
                    ) : null}
                  </Tap>
                );
              })}
              {history.length > historyLimit && (
                <View style={{ paddingTop: 16, alignItems: "center" }}>
                  <Button
                    label={t("exercise.showMore", { count: history.length - historyLimit })}
                    kind="secondary"
                    c={c}
                    onPress={() => setHistoryLimit((n) => n + 20)}
                  />
                </View>
              )}
            </View>
          )}
        </View>

        <View style={{ gap: 8, paddingTop: 4, alignItems: "flex-start" }}>
          <Button
            label={t("training.edit")}
            kind="secondary"
            c={c}
            onPress={() => setEditingTraining(true)}
          />
          <Button
            label={t("workout.importTrainio")}
            kind="secondary"
            c={c}
            onPress={() => {
              void onImportTrainio().then((res) => {
                if (res) setImportNote(res);
              });
            }}
          />
          {importNote && (
            <Text style={[font("caption"), { color: importNote.failed ? colors.danger : c.dim }]}>
              {importNote.text}
            </Text>
          )}
        </View>
      </ScrollView>

      <View
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: bottomInset + 12,
        }}
      >
        <Prominent
          label={t("workout.start")}
          c={c}
          onPress={() => workoutDraft.set(startDraft(t("workout.free"), Date.now()))}
        />
      </View>
    </View>
  );
}

function MobileDraftExerciseCard({
  entry,
  docs,
  units,
  language,
  t,
  c,
  ui,
}: {
  entry: DraftEntry;
  docs: Doc<Data>[];
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
}) {
  const { Tap, font } = ui;
  const exercise = exerciseById(docs, entry.exerciseId, language);
  const unit: ExerciseUnit = exercise?.unit ?? "kg";
  const showWeight = unit === "kg" || unit === "reps";
  const showSec = unit === "sec" || unit === "cardio";
  const workKg =
    entry.sets.find((s) => !s.warmup && (s.weightKg ?? 0) > 0)?.weightKg ??
    entry.suggestion?.weightKg ??
    0;

  const fieldStyle: TextStyle = {
    ...font("body"),
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: c.bg,
    color: c.ink,
    textAlign: "center",
    paddingHorizontal: 6,
  };

  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[font("title"), { fontWeight: "600", color: c.ink }]}>
            {exercise?.name ?? entry.exerciseName}
          </Text>
          {(entry.targetReps || entry.suggestion) && (
            <Text style={[font("caption"), { color: c.accent, fontWeight: "600", marginTop: 2 }]}>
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
            </Text>
          )}
          {!!exercise?.note && (
            <Text style={[font("caption"), { color: c.dim, marginTop: 2 }]}>{exercise.note}</Text>
          )}
        </View>
        <Tap
          onPress={() =>
            workoutDraft.update((d) => updateDraftEntry(d, entry.uid, { uni: !entry.uni }))
          }
          style={{
            minHeight: 36,
            paddingHorizontal: 10,
            borderRadius: 18,
            backgroundColor: entry.uni ? c.accent : c.bg,
            justifyContent: "center",
          }}
        >
          <Text
            style={[font("caption"), { fontWeight: "600", color: entry.uni ? "#ffffff" : c.dim }]}
          >
            {t("workout.unilateral")}
          </Text>
        </Tap>
        <Tap
          accessibilityLabel={t("workout.removeExercise")}
          onPress={() => workoutDraft.update((d) => removeDraftExercise(d, entry.uid))}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: c.bg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[font("body"), { color: c.dim, fontWeight: "600" }]}>×</Text>
        </Tap>
      </View>

      <TextInput
        value={entry.note ?? ""}
        placeholder={t("workout.exerciseNote")}
        placeholderTextColor={c.dim}
        onChangeText={(note) =>
          workoutDraft.update((d) => updateDraftEntry(d, entry.uid, { note }))
        }
        style={[
          font("caption"),
          {
            backgroundColor: c.bg,
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 8,
            color: c.ink,
          },
        ]}
      />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 2 }}>
        <Text style={[font("caption"), { width: 34, textAlign: "center", color: c.dim }]}>
          {t("workout.set")}
        </Text>
        <Text style={[font("caption"), { flex: 1, textAlign: "center", color: c.dim }]}>
          {showWeight ? `${t("workout.weight")} (${units.weight})` : t("workout.sec")}
        </Text>
        <Text style={[font("caption"), { flex: 1, textAlign: "center", color: c.dim }]}>
          {showSec
            ? entry.uni
              ? `${t("workout.sec")} (${t("workout.right")})`
              : `${t("workout.weight")} (${units.weight})`
            : entry.uni
              ? `${t("workout.left")} / ${t("workout.right")}`
              : t("workout.reps")}
        </Text>
        <Text style={[font("caption"), { width: 44, textAlign: "center", color: c.dim }]}>
          {t("workout.rpe")}
        </Text>
        <Text style={[font("caption"), { width: 44, textAlign: "center", color: c.dim }]}>
          {t("workout.done")}
        </Text>
      </View>

      {entry.sets.map((set, index) => (
        <View
          key={`${entry.uid}:${String(index + 1)}`}
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          <Tap
            accessibilityLabel={t("workout.warmup")}
            onPress={() =>
              workoutDraft.update((d) =>
                updateDraftSet(d, entry.uid, index, { warmup: !set.warmup }),
              )
            }
            style={{
              width: 34,
              height: 40,
              borderRadius: 10,
              backgroundColor: set.warmup ? `${c.accent}28` : c.bg,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={[font("caption"), { fontWeight: "700", color: set.warmup ? c.accent : c.dim }]}
            >
              {set.warmup ? t("workout.warmupShort") : String(index + 1)}
            </Text>
          </Tap>

          {showWeight ? (
            <NumberInput
              value={set.weightKg === undefined ? "" : unitInput(units, "weight", set.weightKg)}
              placeholder="0"
              placeholderTextColor={c.dim}
              onValue={(val) => {
                workoutDraft.update((d) =>
                  updateDraftSet(d, entry.uid, index, {
                    weightKg: val === undefined ? undefined : fromUnit(units, "weight", val),
                  }),
                );
              }}
              style={[fieldStyle, { flex: 1 }]}
            />
          ) : (
            <TextInput
              keyboardType="number-pad"
              value={set.durationSec === undefined ? "" : String(set.durationSec)}
              placeholder="0"
              placeholderTextColor={c.dim}
              onChangeText={(text) =>
                workoutDraft.update((d) =>
                  updateDraftSet(d, entry.uid, index, {
                    durationSec: parseAmount(text),
                  }),
                )
              }
              style={[fieldStyle, { flex: 1 }]}
            />
          )}

          {showSec ? (
            entry.uni ? (
              <TextInput
                keyboardType="number-pad"
                value={set.durationSecR === undefined ? "" : String(set.durationSecR)}
                placeholder={String(set.durationSec ?? 0)}
                placeholderTextColor={c.dim}
                onChangeText={(text) =>
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, {
                      durationSecR: parseAmount(text),
                    }),
                  )
                }
                style={[fieldStyle, { flex: 1 }]}
              />
            ) : (
              <NumberInput
                value={set.weightKg === undefined ? "" : unitInput(units, "weight", set.weightKg)}
                placeholder="–"
                placeholderTextColor={c.dim}
                onValue={(val) => {
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, {
                      weightKg: val === undefined ? undefined : fromUnit(units, "weight", val),
                    }),
                  );
                }}
                style={[fieldStyle, { flex: 1 }]}
              />
            )
          ) : entry.uni ? (
            <View style={{ flex: 1, flexDirection: "row", gap: 4 }}>
              <TextInput
                keyboardType="number-pad"
                value={set.reps === undefined ? "" : String(set.reps)}
                placeholder={t("workout.left")}
                placeholderTextColor={c.dim}
                onChangeText={(text) =>
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, { reps: parseAmount(text) }),
                  )
                }
                style={[fieldStyle, { flex: 1 }]}
              />
              <TextInput
                keyboardType="number-pad"
                value={set.repsR === undefined ? "" : String(set.repsR)}
                placeholder={t("workout.right")}
                placeholderTextColor={c.dim}
                onChangeText={(text) =>
                  workoutDraft.update((d) =>
                    updateDraftSet(d, entry.uid, index, { repsR: parseAmount(text) }),
                  )
                }
                style={[fieldStyle, { flex: 1 }]}
              />
            </View>
          ) : (
            <TextInput
              keyboardType="number-pad"
              value={set.reps === undefined ? "" : String(set.reps)}
              placeholder="0"
              placeholderTextColor={c.dim}
              onChangeText={(text) =>
                workoutDraft.update((d) =>
                  updateDraftSet(d, entry.uid, index, { reps: parseAmount(text) }),
                )
              }
              style={[fieldStyle, { flex: 1 }]}
            />
          )}

          <NumberInput
            value={set.rpe === undefined ? "" : String(set.rpe)}
            placeholder="–"
            placeholderTextColor={c.dim}
            onValue={(rpe) =>
              workoutDraft.update((d) => updateDraftSet(d, entry.uid, index, { rpe }))
            }
            style={[fieldStyle, { width: 44 }]}
          />

          <Tap
            accessibilityLabel={`${t("workout.done")} ${String(index + 1)}`}
            onPress={() =>
              workoutDraft.update((d) => toggleDraftSetDone(d, entry.uid, index, Date.now()))
            }
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: set.done ? c.accent : "transparent",
                borderWidth: set.done ? 0 : 1.5,
                borderColor: c.line,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {set.done && <Text style={{ color: "#ffffff", fontWeight: "700" }}>✓</Text>}
            </View>
          </Tap>
        </View>
      ))}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 8,
          marginTop: 4,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Tap
            onPress={() => workoutDraft.update((d) => addDraftSet(d, entry.uid))}
            style={{
              minHeight: 40,
              paddingHorizontal: 14,
              borderRadius: 20,
              backgroundColor: c.bg,
              justifyContent: "center",
            }}
          >
            <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
              + {t("workout.addSet")}
            </Text>
          </Tap>
          {unit === "kg" && workKg > defaultBarKg && (
            <Tap
              onPress={() =>
                workoutDraft.update((d) => prependWarmupSets(d, entry.uid, workKg, defaultBarKg))
              }
              style={{
                minHeight: 40,
                paddingHorizontal: 14,
                borderRadius: 20,
                backgroundColor: c.bg,
                justifyContent: "center",
              }}
            >
              <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                {t("workout.addWarmup")}
              </Text>
            </Tap>
          )}
        </View>
        {entry.sets.length > 1 && (
          <Tap
            onPress={() =>
              workoutDraft.update((d) => removeDraftSet(d, entry.uid, entry.sets.length - 1))
            }
            style={{ minHeight: 40, paddingHorizontal: 12, justifyContent: "center" }}
          >
            <Text style={[font("caption"), { color: c.dim }]}>− {t("workout.removeSet")}</Text>
          </Tap>
        )}
      </View>
    </View>
  );
}

export function MobileExerciseLibrary({
  docs,
  language,
  t,
  c,
  ui,
  mode,
  onPick,
  onNew,
  onEdit,
  onProgress,
}: {
  docs: Doc<Data>[];
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  mode: "browse" | "pick";
  onPick: (exercise: ResolvedExercise) => void;
  onNew: () => void;
  onEdit: (id: string) => void;
  onProgress?: (id: string) => void;
}) {
  const { Tap, Button, Chip, font } = ui;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | "all" | "custom">("all");
  const [limit, setLimit] = useState(40);
  const all = allExercises(docs, language);
  const trainedIds = mode === "browse" && onProgress ? trainedExerciseIds(docs) : undefined;
  const items = searchExercises(
    all,
    query,
    category === "all" ? undefined : category === "custom" ? { customOnly: true } : { category },
  );
  const visible = items.slice(0, limit);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TextInput
          value={query}
          onChangeText={(next) => {
            setQuery(next);
            setLimit(40);
          }}
          placeholder={t("exercise.search")}
          placeholderTextColor={c.dim}
          style={[
            font("body"),
            {
              flex: 1,
              minHeight: 44,
              borderRadius: 12,
              backgroundColor: c.surface,
              paddingHorizontal: 14,
              color: c.ink,
            },
          ]}
        />
        <Button label={`+ ${t("exercise.new")}`} kind="primary" c={c} onPress={onNew} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {(["all", ...exerciseCategories, "custom"] as const).map((cat) => (
          <Chip
            key={cat}
            label={
              cat === "all"
                ? t("exercise.all")
                : cat === "custom"
                  ? t("exercise.custom")
                  : t(`exercise.cat.${cat}`)
            }
            pressed={category === cat}
            c={c}
            onPress={() => {
              setCategory(cat);
              setLimit(40);
            }}
          />
        ))}
      </ScrollView>

      {items.length === 0 ? (
        <Text style={[font("body"), { color: c.dim, textAlign: "center", paddingVertical: 24 }]}>
          {t("exercise.empty")}
        </Text>
      ) : (
        <View>
          {visible.map((ex) => (
            <View
              key={ex.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                borderBottomWidth: 1,
                borderColor: c.line,
                gap: 8,
              }}
            >
              <Tap
                onPress={() => (mode === "pick" ? onPick(ex) : onEdit(ex.id))}
                style={{ flex: 1, paddingVertical: 12, gap: 2 }}
              >
                <Text numberOfLines={1} style={[font("body"), { fontWeight: "600", color: c.ink }]}>
                  {ex.name}
                </Text>
                <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                  {ex.muscles.map((m) => t(`exercise.muscle.${m}`)).join(", ")} ·{" "}
                  {t(`exercise.eq.${ex.equipment}`)}
                </Text>
                {!!ex.note && (
                  <Text numberOfLines={1} style={[font("caption"), { color: c.accent }]}>
                    {ex.note}
                  </Text>
                )}
              </Tap>
              {mode === "browse" && onProgress && trainedIds?.has(ex.id) && (
                <Tap
                  onPress={() => onProgress(ex.id)}
                  style={{
                    minHeight: 36,
                    paddingHorizontal: 12,
                    borderRadius: 18,
                    backgroundColor: c.surface,
                    justifyContent: "center",
                  }}
                >
                  <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                    {t("workout.progress")}
                  </Text>
                </Tap>
              )}
            </View>
          ))}
          {items.length > visible.length && (
            <View style={{ paddingTop: 16, alignItems: "center" }}>
              <Button
                label={t("exercise.showMore", { count: items.length - visible.length })}
                kind="secondary"
                c={c}
                onPress={() => setLimit((n) => n + 60)}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

export function MobileExerciseForm({
  docs,
  id,
  language,
  t,
  c,
  ui,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: (created?: ResolvedExercise) => void;
}) {
  const { Button, Chip, font } = ui;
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
      unilateral,
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    const targetId = id ?? newId();
    await store.put(data, targetId);
    onDone(exerciseById(store.docs(), targetId, language));
  };

  const saved = id ? docs.find((d) => d.id === id) : undefined;
  const onDelete = () => {
    if (saved) undo.change(saved);
    onDone();
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.name")}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          editable={!seed}
          style={[
            font("body"),
            {
              minHeight: 44,
              borderRadius: 12,
              backgroundColor: c.surface,
              paddingHorizontal: 14,
              color: c.ink,
              opacity: seed ? 0.6 : 1,
            },
          ]}
        />
      </View>

      {!seed && (
        <>
          <View style={{ gap: 8 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.category")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {exerciseCategories.map((cat) => (
                <Chip
                  key={cat}
                  label={t(`exercise.cat.${cat}`)}
                  pressed={category === cat}
                  c={c}
                  onPress={() => setCategory(cat)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.equipment")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {equipmentTypes.map((eq) => (
                <Chip
                  key={eq}
                  label={t(`exercise.eq.${eq}`)}
                  pressed={equipment === eq}
                  c={c}
                  onPress={() => setEquipment(eq)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.unit")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {exerciseUnits.map((u) => (
                <Chip
                  key={u}
                  label={t(`exercise.unit.${u}`)}
                  pressed={unit === u}
                  c={c}
                  onPress={() => setUnit(u)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.muscles")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {muscleGroups.map((m) => (
                <Chip
                  key={m}
                  label={t(`exercise.muscle.${m}`)}
                  pressed={muscles.includes(m)}
                  c={c}
                  onPress={() => toggleMuscle(m)}
                />
              ))}
            </View>
          </View>

          <Chip
            label={t("workout.unilateral")}
            pressed={unilateral}
            c={c}
            onPress={() => setUnilateral((v) => !v)}
          />
        </>
      )}

      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("exercise.note")}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          style={[
            font("body"),
            {
              minHeight: 72,
              borderRadius: 12,
              backgroundColor: c.surface,
              padding: 12,
              color: c.ink,
              textAlignVertical: "top",
            },
          ]}
        />
      </View>

      {saved && (
        <Button
          label={t(seed ? "exercise.reset" : "exercise.delete")}
          kind="danger"
          c={c}
          onPress={onDelete}
        />
      )}

      <Button
        label={t("food.save")}
        kind="primary"
        disabled={!seed && !name.trim()}
        c={c}
        onPress={() => void onSave()}
      />
    </View>
  );
}

function MobileTrainingForm({
  profile,
  t,
  c,
  ui,
  topInset,
  bottomInset,
  onEdit,
  onDone,
}: {
  profile: Profile;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  topInset: number;
  bottomInset: number;
  onEdit: () => void;
  onDone: () => void;
}) {
  const { Segmented, TextField, Button, font } = ui;
  const training = profile.training ?? {};
  const save = (next: Training) => {
    onEdit();
    void store.put({ ...profile, training: next }, profileId);
  };
  const [typed, setTyped] = useState<Partial<Record<TrainingNote, string | undefined>>>({});
  const commit = () => {
    if (Object.keys(typed).length === 0) return false;
    setTyped({});
    save(withTrainingNotes(training, typed));
    return true;
  };
  const put = <K extends keyof Training>(key: K, value: Training[K]) =>
    save(toggled(training, key, value));
  const row = <K extends "experience" | "focus" | "place" | "days" | "minutes" | "split">(
    key: K,
    options: readonly NonNullable<Training[K]>[],
    label: (option: NonNullable<Training[K]>) => string,
    cols?: number,
  ) => (
    <View style={{ gap: 6 }}>
      <Text style={[font("body"), { color: c.ink }]}>{t(`training.${key}`)}</Text>
      <Segmented<Training[K]>
        options={options}
        value={training[key]}
        name={t(`training.${key}`)}
        label={(option) => (option === undefined ? "" : label(option))}
        onPick={(option) => put(key, option)}
        c={c}
        {...(cols ? { cols } : {})}
      />
    </View>
  );
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: topInset + 24,
          paddingBottom: bottomInset + 96,
          paddingHorizontal: 16,
          gap: 16,
        }}
      >
        <View style={{ gap: 8 }}>
          <Text style={[font("day"), { fontWeight: "700", letterSpacing: -0.6, color: c.ink }]}>
            {t("training.title")}
          </Text>
          <Text style={[font("body"), { color: c.dim }]}>{t("training.intro")}</Text>
        </View>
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
            c={c}
            onChange={(text) => setTyped((prev) => ({ ...prev, [key]: text }))}
            onBlur={commit}
          />
        ))}
        <View style={{ alignItems: "flex-start", paddingTop: 8 }}>
          <Button
            label={t(Object.keys(training).length > 0 ? "checkin.done" : "checkin.skip")}
            kind="primary"
            c={c}
            onPress={() => {
              if (!commit() && !profile.training) save({});
              onDone();
            }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function MobileCheckCard({
  doc,
  t,
  c,
  ui,
  onDone,
}: {
  doc: Doc<Workout>;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: () => void;
}) {
  const { Button, font } = ui;
  return (
    <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 16, gap: 16 }}>
      <Text style={[font("heading"), { color: c.ink, fontWeight: "600" }]}>
        {t("workout.check")}
      </Text>
      <MobileWorkoutCheckForm doc={doc} t={t} c={c} ui={ui} />
      <Button
        label={t(doc.data.check ? "checkin.done" : "checkin.skip")}
        kind="primary"
        c={c}
        onPress={onDone}
      />
    </View>
  );
}

function MobileWorkoutCheckForm({
  doc,
  t,
  c,
  ui,
}: {
  doc: Doc<Workout>;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
}) {
  const { Segmented, font } = ui;
  const check = doc.data.check ?? {};
  const put = <K extends keyof WorkoutCheck>(key: K, value: WorkoutCheck[K]) =>
    void store.put(withCheck(doc.data, key, value), doc.id);
  const scale = (key: "effort" | "pump" | "focus") => (
    <View style={{ gap: 6 }}>
      <Text style={[font("body"), { color: c.ink }]}>{t(`workout.check.${key}`)}</Text>
      <Segmented
        options={ratings}
        value={check[key]}
        cols={10}
        name={t(`workout.check.${key}`)}
        label={String}
        onPick={(n) => put(key, n)}
        c={c}
      />
    </View>
  );
  return (
    <View style={{ gap: 16 }}>
      {scale("effort")}
      {!isActivityWorkout(doc.data) && scale("pump")}
      <View style={{ gap: 6 }}>
        <Text style={[font("body"), { color: c.ink }]}>{t("workout.check.joints")}</Text>
        <Segmented
          options={jointSpots}
          value={check.joints}
          cols={2}
          name={t("workout.check.joints")}
          label={(spot) => t(`joint.${spot}`)}
          onPick={(spot) => put("joints", spot)}
          c={c}
        />
      </View>
      {scale("focus")}
    </View>
  );
}

export function MobileWorkoutDetail({
  doc,
  docs,
  units,
  language,
  t,
  c,
  ui,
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
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onClose: () => void;
  onOpenExercise: (exerciseId: string) => void;
  onEditActivity: (id: string) => void;
  onRepeatActivity: (sport: Sport, name: string) => void;
}) {
  const { Tap, Button, font } = ui;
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
  const splitsOf = (workout.metrics?.splits ?? []).map((split, i) => ({ split, n: i + 1 }));
  const zoneMin = zoneMinutes(workout, estimatedMaxHr(docs, workout.day));
  const zoneTop = Math.max(...zoneMin.map((z) => z.min));
  const sectionLabel = [
    font("caption"),
    {
      color: c.dim,
      fontWeight: "600" as const,
      textTransform: "uppercase" as const,
      letterSpacing: 0.4,
    },
  ];

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{formatDay(workout.day)}</Text>
          {workout.sport !== "strength" && (
            <View
              style={{
                backgroundColor: c.surface,
                borderRadius: 10,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <Text style={[font("caption"), { color: c.ink }]}>{t(`sport.${workout.sport}`)}</Text>
            </View>
          )}
          {score && (
            <View
              style={{
                backgroundColor: `${c.accent}1f`,
                borderRadius: 10,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <Text style={[font("caption"), { color: c.accent, fontWeight: "700" }]}>
                {t("workout.score")} {String(score.score)} · {score.grade}
              </Text>
            </View>
          )}
        </View>
        <Text style={[font("caption"), { color: c.dim }]}>
          {[
            stats.durationSec > 0 ? formatDuration(stats.durationSec) : "",
            stats.workingSets > 0 ? t("workout.setsCount", { count: stats.workingSets }) : "",
            stats.volumeKg > 0 ? unitText(language, units, "weight", stats.volumeKg) : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        {!!workout.notes && <Text style={[font("body"), { color: c.dim }]}>{workout.notes}</Text>}
      </View>

      {workout.metrics && (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 16,
            padding: 14,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          {workout.metrics.distanceM !== undefined && workout.metrics.distanceM > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.distance")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {formatDistance(workout.metrics.distanceM, units, language, workout.sport)}
              </Text>
            </View>
          )}
          {pace && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>
                {sportMeta(workout.sport).paceMode === "speed"
                  ? t("workout.speed")
                  : t("workout.pace")}
              </Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.accent }]}>
                {pace.label}
              </Text>
            </View>
          )}
          {workout.metrics.elevationGainM !== undefined && workout.metrics.elevationGainM > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.elevation")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {formatElevation(workout.metrics.elevationGainM, units, language)}
              </Text>
            </View>
          )}
          {workout.metrics.avgHr !== undefined && workout.metrics.avgHr > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.avgHr")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {String(Math.round(workout.metrics.avgHr))} bpm
              </Text>
            </View>
          )}
          {workout.metrics.maxHr !== undefined && workout.metrics.maxHr > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.maxHr")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {String(Math.round(workout.metrics.maxHr))} bpm
              </Text>
            </View>
          )}
          {workout.metrics.kcal !== undefined && workout.metrics.kcal > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.kcal")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {String(Math.round(workout.metrics.kcal))} kcal
              </Text>
            </View>
          )}
          {workout.metrics.avgPowerW !== undefined && workout.metrics.avgPowerW > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.powerW")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {String(Math.round(workout.metrics.avgPowerW))} W
              </Text>
            </View>
          )}
          {workout.metrics.laps !== undefined && workout.metrics.laps > 0 && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.laps")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {String(workout.metrics.laps)}
                {workout.metrics.poolLengthM ? ` × ${String(workout.metrics.poolLengthM)} m` : ""}
              </Text>
            </View>
          )}
        </View>
      )}

      {splitsOf.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={sectionLabel}>{t("workout.splits")}</Text>
          <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 16 }}>
            {splitsOf.map(({ split, n }) => (
              <View
                key={n}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingVertical: 8,
                  borderTopWidth: n > 1 ? 1 : 0,
                  borderColor: c.line,
                }}
              >
                <Text style={[font("caption"), { width: 24, color: c.dim }]}>{String(n)}</Text>
                <Text style={[font("caption"), { flex: 1, color: c.ink }]}>
                  {split.distanceM
                    ? formatDistance(split.distanceM, units, language, workout.sport)
                    : formatTimerClock(split.durationSec)}
                </Text>
                <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                  {derivedPace(workout.sport, split.durationSec, split.distanceM, units)?.label ??
                    formatTimerClock(split.durationSec)}
                </Text>
                {split.avgHr ? (
                  <Text style={[font("caption"), { width: 64, textAlign: "right", color: c.dim }]}>
                    {String(Math.round(split.avgHr))} bpm
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      )}

      {zoneTop > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={sectionLabel}>{t("workout.timeInZone")}</Text>
          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 6 }}>
            {zoneMin.map(({ zone, min }) => (
              <View key={zone} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text numberOfLines={1} style={[font("caption"), { width: 128, color: c.dim }]}>
                  {t(`workout.hrZone.${zone}`)}
                </Text>
                <View
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: c.bg,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${Math.round((min / zoneTop) * 100)}%`,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: c.accent,
                    }}
                  />
                </View>
                <Text
                  style={[
                    font("caption"),
                    { width: 56, textAlign: "right", color: c.ink, fontWeight: "600" },
                  ]}
                >
                  {t("workout.min", { min })}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {(workout.entries ?? []).map((entry, idx) => {
        const entryPrs = prsByExercise.get(entry.exerciseId) ?? [];
        return (
          <View
            key={`${entry.exerciseId}:${String(idx + 1)}`}
            style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 6 }}
          >
            <Tap
              onPress={() => onOpenExercise(entry.exerciseId)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text
                numberOfLines={1}
                style={[font("body"), { fontWeight: "600", color: c.ink, flex: 1 }]}
              >
                {exerciseName(docs, entry.exerciseId, language, entry.exerciseName)}
              </Text>
              <Text style={[font("body"), { color: c.dim }]}>›</Text>
            </Tap>
            {entryPrs.length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {entryPrs.map((pr) => (
                  <View
                    key={pr.kind}
                    style={{
                      backgroundColor: `${c.accent}1f`,
                      borderRadius: 10,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={[font("caption"), { color: c.accent, fontWeight: "700" }]}>
                      {t("workout.prBadge")} · {t(`workout.pr.${pr.kind}`)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            {!!entry.note && <Text style={[font("caption"), { color: c.dim }]}>{entry.note}</Text>}
            {entry.sets.map((set, sIdx) => (
              <View
                key={`${entry.exerciseId}:${String(idx + 1)}:${String(sIdx + 1)}`}
                style={{ flexDirection: "row", justifyContent: "space-between" }}
              >
                <Text style={[font("caption"), { color: c.dim }]}>
                  {set.warmup ? t("workout.warmup") : `${t("workout.set")} ${String(sIdx + 1)}`}
                </Text>
                <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                  {set.weightKg !== undefined && set.weightKg > 0
                    ? `${unitText(language, units, "weight", set.weightKg)} × `
                    : ""}
                  {set.durationSec !== undefined
                    ? set.durationSecR !== undefined
                      ? `${String(set.durationSec)}s / ${String(set.durationSecR)}s`
                      : `${String(set.durationSec)}s`
                    : set.repsR !== undefined
                      ? `${String(set.reps ?? 0)} / ${String(set.repsR)}`
                      : `${String(set.reps ?? 0)} ${t("workout.reps")}`}
                  {set.rpe !== undefined ? ` · RPE ${String(set.rpe)}` : ""}
                </Text>
              </View>
            ))}
          </View>
        );
      })}

      <View style={{ gap: 16 }}>
        <Text style={sectionLabel}>{t("workout.check")}</Text>
        <MobileWorkoutCheckForm doc={doc} t={t} c={c} ui={ui} />
      </View>

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            label={t("workout.repeat")}
            kind="primary"
            c={c}
            onPress={() => {
              if (activity) onRepeatActivity(workout.sport, workout.name);
              else {
                workoutDraft.set(repeatWorkout(doc, docs, language, Date.now()));
                onClose();
              }
            }}
          />
          <Button
            label={t("workout.edit")}
            kind="secondary"
            c={c}
            onPress={() => {
              if (activity) onEditActivity(doc.id);
              else {
                workoutDraft.set(draftFromWorkout(doc));
                onClose();
              }
            }}
          />
        </View>
        <Button
          label={t("workout.delete")}
          kind="danger"
          c={c}
          onPress={() => {
            undo.change(doc);
            onClose();
          }}
        />
      </View>
    </View>
  );
}

export function MobileWorkoutProgress({
  docs,
  today,
  units,
  language,
  t,
  c,
  ui,
  onOpenExercise,
}: {
  docs: Doc<Data>[];
  today: string;
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onOpenExercise: (exerciseId: string) => void;
}) {
  const { Tap, Chip, font } = ui;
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
    return <Text style={[font("body"), { color: c.dim }]}>{t("workout.progressEmpty")}</Text>;
  }

  return (
    <View style={{ gap: 20 }}>
      {score && (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={[
                font("caption"),
                { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
              ]}
            >
              {t("workout.trainingScore")}
            </Text>
            <Text style={[font("title"), { fontWeight: "700", color: c.accent }]}>
              {String(score.score)} / 100
            </Text>
          </View>
          <View style={{ gap: 8 }}>
            {(
              [
                ["workout.scoreConsistency", score.consistency, 40],
                ["workout.scoreProgression", score.progression, 35],
                ["workout.scoreBalance", score.balance, 25],
              ] as const
            ).map(([labelKey, val, max]) => (
              <View key={labelKey} style={{ gap: 4 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text numberOfLines={1} style={[font("caption"), { color: c.dim, flex: 1 }]}>
                    {t(labelKey)}
                  </Text>
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                    {String(val)} / {String(max)}
                  </Text>
                </View>
                <View
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: c.bg,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      height: "100%",
                      borderRadius: 3,
                      backgroundColor: c.accent,
                      width: `${Math.round((val / max) * 100)}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {muscles.length > 0 && <MobileBodyMap counts={muscleMap} t={t} c={c} font={font} />}

      {bySport.length > 0 && (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 8 }}>
          <Text
            style={[
              font("caption"),
              { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
            ]}
          >
            {t("workout.bySport")}
          </Text>
          {bySport.map((row) => (
            <View
              key={row.sport}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 6,
                borderTopWidth: 1,
                borderColor: c.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[font("body"), { fontWeight: "600", color: c.ink }]}>
                  {t(`sport.${row.sport}`)}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {t("workout.sessions", { count: row.sessions })}
                  {row.durationMin > 0 ? ` · ${formatDuration(row.durationMin * 60)}` : ""}
                </Text>
              </View>
              {row.distanceM > 0 && (
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  {formatDistance(row.distanceM, units, language, row.sport)}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {activeSport && sportWeeks.length > 0 && (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={[
                font("caption"),
                {
                  color: c.dim,
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                },
              ]}
            >
              {t("workout.sportWeekly")}
            </Text>
            {sportWeeks.at(-1) && (
              <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                {sportUsesDist
                  ? formatDistance(sportWeeks.at(-1)!.distanceM, units, language, activeSport) ||
                    "0"
                  : formatDuration(sportWeeks.at(-1)!.durationMin * 60)}
              </Text>
            )}
          </View>
          {activitySports.length > 1 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {activitySports.map((sp) => (
                <Chip
                  key={sp}
                  label={t(`sport.${sp}`)}
                  pressed={activeSport === sp}
                  c={c}
                  onPress={() => setPickedSport(sp)}
                />
              ))}
            </View>
          )}
          <View style={{ flexDirection: "row", alignItems: "flex-end", height: 128, gap: 6 }}>
            {sportWeeks.map((w) => {
              const v = sportUsesDist ? w.distanceM : w.durationMin;
              const pct = v > 0 ? Math.max(10, Math.round((v / maxSportVal) * 100)) : 4;
              return (
                <View
                  key={w.weekStart}
                  style={{ flex: 1, height: "100%", alignItems: "center", gap: 4 }}
                >
                  <View style={{ flex: 1, width: "100%", justifyContent: "flex-end" }}>
                    <View
                      style={{
                        width: "100%",
                        height: `${pct}%`,
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                        backgroundColor: v > 0 ? c.accent : c.line,
                      }}
                    />
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 10, color: c.dim }}>
                    {weekLabel(w.weekStart)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {hasVolume && (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={[
                font("caption"),
                { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
              ]}
            >
              {t("workout.weeklyVolume")}
            </Text>
            {weeks.at(-1) && (
              <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                {unitText(language, units, "weight", weeks.at(-1)!.volumeKg)}
              </Text>
            )}
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-end", height: 128, gap: 6 }}>
            {weeks.map((w) => {
              const pct =
                w.volumeKg > 0 ? Math.max(10, Math.round((w.volumeKg / maxVolume) * 100)) : 4;
              return (
                <View
                  key={w.weekStart}
                  style={{ flex: 1, height: "100%", alignItems: "center", gap: 4 }}
                >
                  <View style={{ flex: 1, width: "100%", justifyContent: "flex-end" }}>
                    <View
                      style={{
                        width: "100%",
                        height: `${pct}%`,
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                        backgroundColor: w.volumeKg > 0 ? c.accent : c.line,
                      }}
                    />
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 10, color: c.dim }}>
                    {weekLabel(w.weekStart)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {muscles.length > 0 && (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10 }}>
          <Text
            style={[
              font("caption"),
              { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
            ]}
          >
            {t("workout.muscleSets")}
          </Text>
          {muscles.map((m) => {
            const zone = muscleZone(m.sets);
            return (
              <View key={m.muscle} style={{ gap: 4 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                    {t(`exercise.muscle.${m.muscle}`)}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {zone !== "none" && (
                      <Text
                        style={[
                          font("caption"),
                          {
                            color: zone === "high" ? colors.danger : c.accent,
                            fontWeight: "600",
                          },
                        ]}
                      >
                        {t(`workout.zone.${zone}`)}
                      </Text>
                    )}
                    <Text style={[font("caption"), { color: c.dim }]}>
                      {t("workout.setsCount", { count: m.sets })}
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: c.bg,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      height: "100%",
                      borderRadius: 4,
                      backgroundColor: zone === "high" ? colors.danger : c.accent,
                      width: `${Math.round((m.sets / maxMuscle) * 100)}%`,
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}

      {trained.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text
            style={[
              font("caption"),
              { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
            ]}
          >
            {t("workout.exerciseProgress")}
          </Text>
          {trained.map((item) => (
            <Tap
              key={item.exerciseId}
              onPress={() => onOpenExercise(item.exerciseId)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderColor: c.line,
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[font("body"), { fontWeight: "600", color: c.ink }]}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                  {t("workout.sessions", { count: item.sessions })} · {shortDay(item.lastDay)}
                </Text>
              </View>
              {item.bestE1rmKg > 0 ? (
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  {t("workout.metric.e1rm")} {unitText(language, units, "weight", item.bestE1rmKg)}
                </Text>
              ) : item.bestReps > 0 ? (
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  {item.bestReps} {t("workout.reps")}
                </Text>
              ) : null}
            </Tap>
          ))}
        </View>
      )}
    </View>
  );
}

export function MobileExerciseProgress({
  docs,
  exerciseId,
  units,
  language,
  t,
  c,
  ui,
  onOpenWorkout,
}: {
  docs: Doc<Data>[];
  exerciseId: string;
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onOpenWorkout: (workoutId: string) => void;
}) {
  const { Tap, Chip, Line, font } = ui;
  const sessions = exerciseHistory(docs, exerciseId);
  const prs = exercisePRs(docs, exerciseId);
  const hasWeight = sessions.some((s) => s.bestWeightKg > 0);
  const [metric, setMetric] = useState<ProgressMetric>(hasWeight ? "e1rm" : "reps");
  const activeMetric = !hasWeight && metric !== "reps" ? "reps" : metric;
  const chartData = exerciseChart(sessions, activeMetric, units);
  const formatDay = dayFormat(language, { day: "numeric", month: "short", year: "numeric" });
  const fmt = numberFormat(language, { maximumFractionDigits: 1 });

  return (
    <View style={{ gap: 20 }}>
      <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10 }}>
        <Text
          style={[
            font("caption"),
            { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
          ]}
        >
          {t("workout.bestRecords")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {prs.bestE1rmKg && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.pr.e1rm")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {unitText(language, units, "weight", prs.bestE1rmKg.value)}
              </Text>
            </View>
          )}
          {prs.bestWeightKg && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.pr.weight")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {unitText(language, units, "weight", prs.bestWeightKg.value)} ×{" "}
                {prs.bestWeightKg.reps}
              </Text>
            </View>
          )}
          {prs.bestReps && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.pr.reps")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {prs.bestReps.value} {t("workout.reps")}
              </Text>
            </View>
          )}
          {prs.bestVolumeKg && (
            <View style={{ minWidth: "42%" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.pr.volume")}</Text>
              <Text style={[font("heading"), { fontWeight: "700", color: c.ink }]}>
                {unitText(language, units, "weight", prs.bestVolumeKg.value)}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        {hasWeight && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {progressMetrics.map((m) => (
              <Chip
                key={m}
                label={t(`workout.metric.${m}`)}
                pressed={activeMetric === m}
                c={c}
                onPress={() => setMetric(m)}
              />
            ))}
          </View>
        )}

        {chartData ? (
          <View style={{ flexDirection: "row", gap: 8, height: 160 }}>
            <View style={{ flex: 1, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}>
              {chartData.points.length > 1 && <Line points={chartData.points} color={c.accent} />}
              {chartData.points.map((p) => (
                <View
                  key={p.workoutId}
                  style={{
                    position: "absolute",
                    left: `${p.x * 100}%`,
                    top: `${(1 - p.y) * 100}%`,
                    width: p.isPr ? 10 : 8,
                    height: p.isPr ? 10 : 8,
                    margin: p.isPr ? -5 : -4,
                    borderRadius: 5,
                    backgroundColor: c.accent,
                  }}
                />
              ))}
            </View>
            <View style={{ justifyContent: "space-between", marginVertical: -8 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{fmt.format(chartData.hi)}</Text>
              <Text style={[font("caption"), { color: c.dim }]}>{fmt.format(chartData.lo)}</Text>
            </View>
          </View>
        ) : (
          <Text style={[font("body"), { color: c.dim }]}>{t("workout.noChartData")}</Text>
        )}
      </View>

      <View style={{ gap: 6 }}>
        <Text
          style={[
            font("caption"),
            { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
          ]}
        >
          {t("workout.history")}
        </Text>
        {[...sessions].reverse().map((s) => (
          <Tap
            key={s.workoutId}
            onPress={() => onOpenWorkout(s.workoutId)}
            style={{
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderColor: c.line,
              gap: 4,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text style={[font("body"), { fontWeight: "600", color: c.ink }]}>
                {formatDay(s.day)}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {s.prs.length > 0 && (
                  <View
                    style={{
                      backgroundColor: `${c.accent}1f`,
                      borderRadius: 10,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={[font("caption"), { color: c.accent, fontWeight: "700" }]}>
                      {t("workout.prBadge")}
                    </Text>
                  </View>
                )}
                {s.bestE1rmKg > 0 && (
                  <Text style={[font("caption"), { color: c.dim }]}>
                    {unitText(language, units, "weight", s.bestE1rmKg)}
                  </Text>
                )}
              </View>
            </View>
            <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
              {s.sets
                .filter((set) => set.done && !set.warmup)
                .map((set) =>
                  set.weightKg
                    ? `${unitText(language, units, "weight", set.weightKg)} × ${set.reps ?? 0}`
                    : `${set.reps ?? 0} ${t("workout.reps")}`,
                )
                .join(" · ")}
            </Text>
          </Tap>
        ))}
      </View>
    </View>
  );
}

export function MobileTemplateForm({
  docs,
  id,
  language,
  t,
  c,
  ui,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: () => void;
}) {
  const { Tap, Button, font } = ui;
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
      <View style={{ gap: 12 }}>
        <Tap onPress={() => setPicking(false)} style={{ paddingVertical: 6 }}>
          <Text style={[font("body"), { color: c.accent, fontWeight: "600" }]}>
            ← {t("cancel")}
          </Text>
        </Tap>
        <MobileExerciseLibrary
          docs={docs}
          language={language}
          t={t}
          c={c}
          ui={ui}
          mode="pick"
          onPick={addEx}
          onNew={() => {}}
          onEdit={() => {}}
        />
      </View>
    );
  }

  const fieldStyle: TextStyle = {
    ...font("body"),
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: c.bg,
    color: c.ink,
    textAlign: "center",
    paddingHorizontal: 8,
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("workout.templateName")}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Push A"
          placeholderTextColor={c.dim}
          style={[
            font("body"),
            {
              minHeight: 44,
              borderRadius: 12,
              backgroundColor: c.surface,
              paddingHorizontal: 14,
              color: c.ink,
            },
          ]}
        />
      </View>

      {items.map((item, idx) => (
        <View
          key={item.uid}
          style={{ backgroundColor: c.surface, borderRadius: 16, padding: 12, gap: 10 }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text
              numberOfLines={1}
              style={[font("body"), { flex: 1, fontWeight: "600", color: c.ink }]}
            >
              {exerciseName(docs, item.exerciseId, language)}
            </Text>
            <Tap
              disabled={idx === 0}
              onPress={() => move(idx, -1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: c.bg,
                alignItems: "center",
                justifyContent: "center",
                opacity: idx === 0 ? 0.35 : 1,
              }}
            >
              <Text style={[font("caption"), { color: c.dim }]}>↑</Text>
            </Tap>
            <Tap
              disabled={idx === items.length - 1}
              onPress={() => move(idx, 1)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: c.bg,
                alignItems: "center",
                justifyContent: "center",
                opacity: idx === items.length - 1 ? 0.35 : 1,
              }}
            >
              <Text style={[font("caption"), { color: c.dim }]}>↓</Text>
            </Tap>
            <Tap
              accessibilityLabel={t("workout.removeExercise")}
              onPress={() => setItems((cur) => cur.filter((x) => x.uid !== item.uid))}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: c.bg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[font("body"), { color: c.dim }]}>×</Text>
            </Tap>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.targetSets")}</Text>
              <TextInput
                keyboardType="number-pad"
                value={String(item.sets)}
                onChangeText={(text) => {
                  const n = parseAmount(text);
                  patch(item.uid, (cur) => ({ ...cur, sets: n ? Math.max(1, Math.round(n)) : 1 }));
                }}
                style={fieldStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.targetReps")}</Text>
              <TextInput
                value={item.reps ?? ""}
                placeholder="8-12"
                placeholderTextColor={c.dim}
                onChangeText={(text) => patch(item.uid, (cur) => ({ ...cur, reps: text }))}
                style={fieldStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.restSec")}</Text>
              <TextInput
                keyboardType="number-pad"
                value={item.restSec === undefined ? "" : String(item.restSec)}
                placeholder="90"
                placeholderTextColor={c.dim}
                onChangeText={(text) => {
                  const n = parseAmount(text);
                  patch(item.uid, (cur) => {
                    const next = { ...cur };
                    if (n === undefined) delete next.restSec;
                    else next.restSec = Math.round(n);
                    return next;
                  });
                }}
                style={fieldStyle}
              />
            </View>
          </View>
        </View>
      ))}

      <Button
        label={`+ ${t("workout.addExercise")}`}
        kind="secondary"
        c={c}
        onPress={() => setPicking(true)}
      />

      {existing && (
        <Button
          label={t("workout.deleteTemplate")}
          kind="danger"
          c={c}
          onPress={() => {
            undo.change(existing);
            onDone();
          }}
        />
      )}

      <Button
        label={t("food.save")}
        kind="primary"
        disabled={!name.trim()}
        c={c}
        onPress={() => void onSave()}
      />
    </View>
  );
}

export function MobilePlanForm({
  docs,
  id,
  t,
  c,
  ui,
  onDone,
}: {
  docs: Doc<Data>[];
  id?: string;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: () => void;
}) {
  const { Tap, Button, Chip, font } = ui;
  const existing = id ? plansOf(docs).find((doc) => doc.id === id) : undefined;
  const templates = templatesOf(docs);
  const templateMap = new Map(templates.map((tpl) => [tpl.id, tpl.data.name]));
  const [name, setName] = useState(existing?.data.name ?? "");
  const [schedule, setSchedule] = useState<(string | null)[]>(() =>
    Array.from({ length: 7 }, (_, i) => existing?.data.schedule[i] ?? null),
  );
  const [active, setActive] = useState(existing ? Boolean(existing.data.active) : true);
  const [editingDow, setEditingDow] = useState<number | null>(null);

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
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("workout.planName")}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t("workout.planNameHint")}
          placeholderTextColor={c.dim}
          style={[
            font("body"),
            {
              minHeight: 44,
              borderRadius: 12,
              backgroundColor: c.surface,
              paddingHorizontal: 14,
              color: c.ink,
            },
          ]}
        />
      </View>

      <View style={{ gap: 8 }}>
        {([0, 1, 2, 3, 4, 5, 6] as const).map((dow) => {
          const pickedId = schedule[dow] ?? null;
          const expanded = editingDow === dow;
          return (
            <View
              key={dow}
              style={{ backgroundColor: c.surface, borderRadius: 14, padding: 12, gap: 10 }}
            >
              <Tap
                onPress={() => setEditingDow(expanded ? null : dow)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text style={[font("body"), { fontWeight: "600", color: c.ink, width: 44 }]}>
                  {t(weekdayKeys[dow])}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    font("body"),
                    { flex: 1, textAlign: "right", color: pickedId ? c.accent : c.dim },
                  ]}
                >
                  {pickedId
                    ? (templateMap.get(pickedId) ?? t("workout.restDay"))
                    : t("workout.restDay")}
                </Text>
              </Tap>
              {expanded && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Chip
                    label={t("workout.restDay")}
                    pressed={pickedId === null}
                    c={c}
                    onPress={() => {
                      setSchedule((cur) => cur.map((val, i) => (i === dow ? null : val)));
                      setEditingDow(null);
                    }}
                  />
                  {templates.map((tpl) => (
                    <Chip
                      key={tpl.id}
                      label={tpl.data.name}
                      pressed={pickedId === tpl.id}
                      c={c}
                      onPress={() => {
                        setSchedule((cur) => cur.map((val, i) => (i === dow ? tpl.id : val)));
                        setEditingDow(null);
                      }}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>

      <Chip
        label={t("workout.planActive")}
        pressed={active}
        c={c}
        onPress={() => setActive((v) => !v)}
      />

      {existing && (
        <Button
          label={t("workout.deletePlan")}
          kind="danger"
          c={c}
          onPress={() => {
            undo.change(existing);
            onDone();
          }}
        />
      )}

      <Button
        label={t("food.save")}
        kind="primary"
        disabled={!name.trim()}
        c={c}
        onPress={() => void onSave()}
      />
    </View>
  );
}

export function MobileActivityForm({
  docs,
  today,
  id,
  initialSport,
  initialName,
  units,
  t,
  c,
  ui,
  onDone,
}: {
  docs: Doc<Data>[];
  today: string;
  id?: string;
  initialSport?: Sport;
  initialName?: string;
  units: Units;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: () => void;
}) {
  const { Tap, Button, Chip, font } = ui;
  const existing = id ? workoutsOf(docs).find((w) => w.id === id) : undefined;
  const dist = distanceUnit(units);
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
    return String(Number((m / dist.longM).toFixed(2)));
  });
  const [elevation, setElevation] = useState(() =>
    existing?.data.metrics?.elevationGainM
      ? String(Math.round(existing.data.metrics.elevationGainM / dist.shortM))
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
  const [openedAt] = useState(Date.now);
  const [checkId, setCheckId] = useState<string>();
  const checkDoc = checkId ? workoutsOf(docs).find((w) => w.id === checkId) : undefined;

  const meta = sportMeta(sport);
  const saved = activityWorkout(
    existing?.data,
    {
      sport,
      name,
      defaultName: t(`sport.${sport}`),
      day,
      durationMin,
      distance,
      elevation,
      avgHr,
      maxHr,
      kcal,
      cadence,
      powerW,
      laps,
      poolLengthM,
      notes,
    },
    today,
    openedAt,
    units,
  );
  const pace = saved && derivedPace(sport, saved.durationSec ?? 0, saved.metrics?.distanceM, units);
  const canSave = saved !== undefined;
  const inputStyle = [
    font("body"),
    {
      minHeight: 44,
      borderRadius: 12,
      backgroundColor: c.surface,
      paddingHorizontal: 14,
      color: c.ink,
    },
  ];

  const onSave = async () => {
    if (!saved) return;
    if (existing) {
      await store.put(saved, existing.id);
      onDone();
      return;
    }
    const savedId = newId();
    await store.put(saved, savedId);
    setCheckId(savedId);
  };

  if (checkDoc) return <MobileCheckCard doc={checkDoc} t={t} c={c} ui={ui} onDone={onDone} />;

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <View
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.sport")}</Text>
          <Tap hitSlop={10} onPress={() => setShowAllSports((v) => !v)}>
            <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
              {t("workout.allSports")} ({String(sports.length)})
            </Text>
          </Tap>
        </View>
        {showAllSports ? (
          <View style={{ gap: 10 }}>
            {sportGroups.map((group) => {
              const items = sports.filter(
                (sp) => sportMeta(sp).group === group && !sportMeta(sp).strength,
              );
              if (items.length === 0) return null;
              return (
                <View key={group} style={{ gap: 6 }}>
                  <Text style={[font("caption"), { color: c.dim }]}>
                    {t(`sportGroup.${group}`)}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {items.map((sp) => (
                      <Chip
                        key={sp}
                        label={t(`sport.${sp}`)}
                        pressed={sport === sp}
                        c={c}
                        onPress={() => setSport(sp)}
                      />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {popularSports.map((sp) => (
              <Chip
                key={sp}
                label={t(`sport.${sp}`)}
                pressed={sport === sp}
                c={c}
                onPress={() => setSport(sp)}
              />
            ))}
          </View>
        )}
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.name")}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t(`sport.${sport}`)}
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.date")}</Text>
          <TextInput
            value={day}
            onChangeText={setDay}
            placeholder={today}
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.durationMin")}</Text>
          <TextInput
            value={durationMin}
            onChangeText={setDurationMin}
            keyboardType="decimal-pad"
            placeholder="30"
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
        {meta.distance && (
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[font("caption"), { color: c.dim }]}>
              {meta.swimming
                ? t("workout.distanceM")
                : dist.long === "mi"
                  ? t("workout.distanceMi")
                  : t("workout.distanceKm")}
            </Text>
            <TextInput
              value={distance}
              onChangeText={setDistance}
              keyboardType="decimal-pad"
              placeholder={meta.swimming ? "1000" : "5"}
              placeholderTextColor={c.dim}
              style={inputStyle}
            />
          </View>
        )}
      </View>

      {pace && (
        <View
          style={{
            backgroundColor: `${c.accent}1f`,
            borderRadius: 16,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
            {meta.paceMode === "speed" ? t("workout.speed") : t("workout.pace")}
          </Text>
          <Text style={[font("body"), { color: c.accent, fontWeight: "700" }]}>{pace.label}</Text>
        </View>
      )}

      {meta.swimming && (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("workout.laps")}</Text>
            <TextInput
              value={laps}
              onChangeText={setLaps}
              keyboardType="number-pad"
              placeholder="40"
              placeholderTextColor={c.dim}
              style={inputStyle}
            />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("workout.poolLengthM")}</Text>
            <TextInput
              value={poolLengthM}
              onChangeText={setPoolLengthM}
              keyboardType="number-pad"
              placeholder="25"
              placeholderTextColor={c.dim}
              style={inputStyle}
            />
          </View>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.avgHr")}</Text>
          <TextInput
            value={avgHr}
            onChangeText={setAvgHr}
            keyboardType="number-pad"
            placeholder="148"
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.maxHr")}</Text>
          <TextInput
            value={maxHr}
            onChangeText={setMaxHr}
            keyboardType="number-pad"
            placeholder="172"
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.kcal")}</Text>
          <TextInput
            value={kcal}
            onChangeText={setKcal}
            keyboardType="number-pad"
            placeholder="350"
            placeholderTextColor={c.dim}
            style={inputStyle}
          />
        </View>
        {meta.elevation && (
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("workout.elevationGain", { unit: dist.short })}
            </Text>
            <TextInput
              value={elevation}
              onChangeText={setElevation}
              keyboardType="number-pad"
              placeholder="120"
              placeholderTextColor={c.dim}
              style={inputStyle}
            />
          </View>
        )}
      </View>

      {(meta.cadence || meta.power) && (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {meta.cadence && (
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.cadence")}</Text>
              <TextInput
                value={cadence}
                onChangeText={setCadence}
                keyboardType="number-pad"
                placeholder="170"
                placeholderTextColor={c.dim}
                style={inputStyle}
              />
            </View>
          )}
          {meta.power && (
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.powerW")}</Text>
              <TextInput
                value={powerW}
                onChangeText={setPowerW}
                keyboardType="number-pad"
                placeholder="190"
                placeholderTextColor={c.dim}
                style={inputStyle}
              />
            </View>
          )}
        </View>
      )}

      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("workout.notes")}</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholderTextColor={c.dim}
          style={[inputStyle, { minHeight: 68, paddingVertical: 10, textAlignVertical: "top" }]}
        />
      </View>

      {existing && (
        <Button
          label={t("workout.delete")}
          kind="danger"
          c={c}
          onPress={() => {
            undo.change(existing);
            onDone();
          }}
        />
      )}

      <Button
        label={t("food.save")}
        kind="primary"
        disabled={!canSave}
        c={c}
        onPress={() => void onSave()}
      />
    </View>
  );
}

const muscleFill = (sets: number, c: MobilePalette) => {
  const zone = muscleZone(sets);
  const fill = zone === "none" ? c.line : zone === "high" ? colors.danger : c.accent;
  return { fill, fillOpacity: muscleZoneOpacity[zone] };
};

function MobileBodyMap({
  counts,
  t,
  c,
  font,
}: {
  counts: Partial<Record<MuscleGroup, number>>;
  t: Say;
  c: MobilePalette;
  font: FontFn;
}) {
  const fillOf = (m: MuscleGroup) => muscleFill(counts[m] ?? 0, c);

  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 12 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={[
            font("caption"),
            { color: c.dim, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
          ]}
        >
          {t("workout.bodyMap")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(["low", "good", "optimal", "high"] as const).map((z) => (
            <View key={z} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: z === "high" ? colors.danger : c.accent,
                  opacity: muscleZoneOpacity[z],
                }}
              />
              <Text style={{ fontSize: 11, color: c.dim }}>{t(`workout.zone.${z}`)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-around", gap: 12 }}>
        <View style={{ alignItems: "center", gap: 4 }}>
          <Svg width={110} height={196} viewBox="0 0 120 220">
            <Circle cx={60} cy={18} r={11} fill={c.line} fillOpacity={0.6} />
            <Rect x={54} y={29} width={12} height={8} rx={3} fill={c.line} fillOpacity={0.6} />

            <G {...fillOf("shoulders")}>
              <Ellipse cx={32} cy={48} rx={10} ry={8} />
              <Ellipse cx={88} cy={48} rx={10} ry={8} />
            </G>
            <G {...fillOf("chest")}>
              <Rect x={40} y={40} width={19} height={22} rx={6} />
              <Rect x={61} y={40} width={19} height={22} rx={6} />
            </G>
            <G {...fillOf("biceps")}>
              <Rect x={22} y={56} width={11} height={28} rx={5} />
              <Rect x={87} y={56} width={11} height={28} rx={5} />
            </G>
            <G {...fillOf("forearms")}>
              <Rect x={19} y={86} width={10} height={28} rx={4.5} />
              <Rect x={91} y={86} width={10} height={28} rx={4.5} />
            </G>
            <G {...fillOf("abs")}>
              <Rect x={44} y={65} width={32} height={39} rx={7} />
            </G>
            <G {...fillOf("abductors")}>
              <Rect x={37} y={106} width={8} height={20} rx={4} />
              <Rect x={75} y={106} width={8} height={20} rx={4} />
            </G>
            <G {...fillOf("adductors")}>
              <Rect x={55} y={110} width={4.5} height={32} rx={2} />
              <Rect x={60.5} y={110} width={4.5} height={32} rx={2} />
            </G>
            <G {...fillOf("quads")}>
              <Rect x={41} y={108} width={14} height={50} rx={6} />
              <Rect x={65} y={108} width={14} height={50} rx={6} />
            </G>
            <G {...fillOf("calves")}>
              <Rect x={43} y={162} width={12} height={44} rx={5.5} />
              <Rect x={65} y={162} width={12} height={44} rx={5.5} />
            </G>
          </Svg>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.front")}</Text>
        </View>

        <View style={{ alignItems: "center", gap: 4 }}>
          <Svg width={110} height={196} viewBox="0 0 120 220">
            <Circle cx={60} cy={18} r={11} fill={c.line} fillOpacity={0.6} />
            <Rect x={54} y={29} width={12} height={8} rx={3} fill={c.line} fillOpacity={0.6} />

            <G {...fillOf("traps")}>
              <Path d="M44 37 L76 37 L84 48 L60 55 L36 48 Z" />
            </G>
            <G {...fillOf("rear_delts")}>
              <Ellipse cx={31} cy={49} rx={9} ry={7} />
              <Ellipse cx={89} cy={49} rx={9} ry={7} />
            </G>
            <G {...fillOf("back")}>
              <Rect x={40} y={51} width={40} height={31} rx={7} />
            </G>
            <G {...fillOf("triceps")}>
              <Rect x={22} y={57} width={11} height={27} rx={5} />
              <Rect x={87} y={57} width={11} height={27} rx={5} />
            </G>
            <G {...fillOf("forearms")}>
              <Rect x={19} y={86} width={10} height={28} rx={4.5} />
              <Rect x={91} y={86} width={10} height={28} rx={4.5} />
            </G>
            <G {...fillOf("lower_back")}>
              <Rect x={45} y={84} width={30} height={19} rx={5} />
            </G>
            <G {...fillOf("glutes")}>
              <Rect x={40} y={105} width={19} height={24} rx={8} />
              <Rect x={61} y={105} width={19} height={24} rx={8} />
            </G>
            <G {...fillOf("hamstrings")}>
              <Rect x={41} y={131} width={15} height={30} rx={6} />
              <Rect x={64} y={131} width={15} height={30} rx={6} />
            </G>
            <G {...fillOf("calves")}>
              <Rect x={43} y={164} width={12} height={42} rx={5.5} />
              <Rect x={65} y={164} width={12} height={42} rx={5.5} />
            </G>
          </Svg>
          <Text style={[font("caption"), { color: c.dim }]}>{t("workout.back")}</Text>
        </View>
      </View>
    </View>
  );
}

type ToolTab = "hiit" | "plates" | "warmup" | "hr";

const hiitPresetKeys: Record<string, Key> = {
  tabata: "workout.hiitPreset.tabata",
  "30_30": "workout.hiitPreset.30_30",
  "4x4": "workout.hiitPreset.4x4",
  emom: "workout.hiitPreset.emom",
};

const tapHiit = (config: HiitConfig, run: HiitRun | undefined) => {
  const now = Date.now();
  return { run: toggleHiit(config, run, now), now };
};

const saveHiit = (config: HiitConfig, run: HiitRun | undefined, name: string) =>
  store.put(hiitWorkout(config, run, Date.now(), name));

export function MobileWorkoutTools({
  docs,
  today,
  units,
  language,
  t,
  c,
  ui,
  onDone,
}: {
  docs: Doc<Data>[];
  today: string;
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onDone: () => void;
}) {
  const { Button, Chip, font } = ui;
  const [tool, setTool] = useState<ToolTab>("hiit");

  const [workSec, setWorkSec] = useState("20");
  const [restSec, setRestSec] = useState("10");
  const [rounds, setRounds] = useState("8");
  const [clock, setClock] = useState<{ run?: HiitRun | undefined; now: number }>(() => ({
    now: Date.now(),
  }));

  const hiitConfig = {
    workSec: parseAmount(workSec) ?? 20,
    restSec: parseAmount(restSec) ?? 10,
    rounds: parseAmount(rounds) ?? 8,
  };
  const hiit = hiitState(hiitConfig, clock.run, clock.now);

  useEffect(() => {
    if (!hiit.running) return undefined;
    const id = setInterval(() => setClock((prev) => ({ ...prev, now: Date.now() })), 250);
    return () => clearInterval(id);
  }, [hiit.running]);

  const resetHiit = () => setClock((prev) => ({ now: prev.now }));

  const applyPreset = (p: (typeof hiitPresets)[number]) => {
    resetHiit();
    setWorkSec(String(p.workSec));
    setRestSec(String(p.restSec));
    setRounds(String(p.rounds));
  };

  const saveHiitWorkout = () => {
    void saveHiit(hiitConfig, clock.run, t("sport.hiit"));
    onDone();
  };

  const plateSet = plateSets[units.weight];
  const [targetText, setTargetText] = useState(String(plateSet.presets[2]));
  const [barText, setBarText] = useState(String(plateSet.bar));
  const plates = barbellPlates(
    parseAmount(targetText) ?? 0,
    parseAmount(barText) ?? plateSet.bar,
    units.weight,
  );
  const expandedPlates = plates.perSide.flatMap((p) =>
    Array.from({ length: p.count }, (_, idx) => ({ plate: p.plate, key: `${p.plate}-${idx}` })),
  );
  const weightLabel = (n: number) => `${n.toLocaleString(language)} ${units.weight}`;

  const [workText, setWorkText] = useState(String(plateSet.presets[2]));
  const [warmupBarText, setWarmupBarText] = useState(String(plateSet.bar));
  const warmupList = warmupSets(
    parseAmount(workText) ?? 0,
    parseAmount(warmupBarText) ?? plateSet.bar,
    plateSet.step,
  );

  const [maxHrText, setMaxHrText] = useState(() => String(estimatedMaxHr(docs, today)));
  const zones = heartZones(parseAmount(maxHrText) ?? estimatedMaxHr(docs, today));

  const inputStyle: TextStyle = {
    ...font("body"),
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: c.surface,
    paddingHorizontal: 14,
    color: c.ink,
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["hiit", "plates", "warmup", "hr"] as const).map((tabId) => (
          <Chip
            key={tabId}
            label={t(`workout.tool.${tabId}`)}
            pressed={tool === tabId}
            c={c}
            onPress={() => setTool(tabId)}
          />
        ))}
      </View>

      {tool === "hiit" && (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {hiitPresets.map((p) => (
              <Chip
                key={p.id}
                label={t(hiitPresetKeys[p.id] ?? "workout.tool.hiit")}
                pressed={
                  hiitConfig.workSec === p.workSec &&
                  hiitConfig.restSec === p.restSec &&
                  hiitConfig.rounds === p.rounds
                }
                c={c}
                onPress={() => applyPreset(p)}
              />
            ))}
          </View>

          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 18, gap: 12 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  backgroundColor: hiit.phase === "work" ? `${c.accent}1f` : c.bg,
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                }}
              >
                <Text
                  style={[
                    font("caption"),
                    {
                      color: hiit.phase === "work" ? c.accent : c.ink,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {hiit.phase === "work"
                    ? t("workout.hiitWork")
                    : hiit.phase === "rest"
                      ? t("workout.hiitRest")
                      : t("workout.hiitDone")}
                </Text>
              </View>
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("workout.hiitRounds")}: {String(hiit.round)} / {String(hiit.rounds)}
              </Text>
            </View>

            <Text
              style={[
                font("hero"),
                {
                  fontWeight: "700",
                  color: c.ink,
                  textAlign: "center",
                  fontVariant: ["tabular-nums"],
                },
              ]}
            >
              {formatTimerClock(hiit.remainingSec)}
            </Text>

            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.bg, overflow: "hidden" }}>
              <View
                style={{
                  height: "100%",
                  borderRadius: 4,
                  backgroundColor: c.accent,
                  width: `${Math.round((hiit.elapsedSec / hiit.totalSec) * 100)}%`,
                }}
              />
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label={hiit.running ? t("workout.hiitPause") : t("workout.hiitStart")}
                  kind="primary"
                  c={c}
                  onPress={() => setClock(tapHiit(hiitConfig, clock.run))}
                />
              </View>
              <Button label={t("workout.hiitReset")} kind="secondary" c={c} onPress={resetHiit} />
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.hiitWorkSec")}</Text>
              <TextInput
                value={workSec}
                onChangeText={(v) => {
                  resetHiit();
                  setWorkSec(v);
                }}
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.hiitRestSec")}</Text>
              <TextInput
                value={restSec}
                onChangeText={(v) => {
                  resetHiit();
                  setRestSec(v);
                }}
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.hiitRounds")}</Text>
              <TextInput
                value={rounds}
                onChangeText={(v) => {
                  resetHiit();
                  setRounds(v);
                }}
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
          </View>

          <Button
            label={`${t("workout.hiitLog")} (${formatDuration(hiit.elapsedSec || hiit.totalSec)})`}
            kind="secondary"
            c={c}
            onPress={saveHiitWorkout}
          />
        </View>
      )}

      {tool === "plates" && (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("workout.targetWeight", { unit: units.weight })}
              </Text>
              <TextInput
                value={targetText}
                onChangeText={setTargetText}
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("workout.barWeight", { unit: units.weight })}
              </Text>
              <TextInput
                value={barText}
                onChangeText={setBarText}
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {plateSet.presets.map((w) => (
              <Chip
                key={w}
                label={weightLabel(w)}
                pressed={parseAmount(targetText) === w}
                c={c}
                onPress={() => setTargetText(String(w))}
              />
            ))}
          </View>

          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 12 }}>
            <View
              style={{
                height: 72,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 8,
                  borderTopLeftRadius: 4,
                  borderBottomLeftRadius: 4,
                  backgroundColor: c.line,
                }}
              />
              {[...expandedPlates].reverse().map((p) => (
                <View
                  key={`l-${p.key}`}
                  style={{
                    width: 10,
                    height: Math.round(64 * plateHeight(p.plate, plateSet.plates[0])),
                    borderRadius: 2,
                    backgroundColor: c.accent,
                  }}
                />
              ))}
              <View style={{ width: 64, height: 8, backgroundColor: c.dim, opacity: 0.45 }} />
              {expandedPlates.map((p) => (
                <View
                  key={`r-${p.key}`}
                  style={{
                    width: 10,
                    height: Math.round(64 * plateHeight(p.plate, plateSet.plates[0])),
                    borderRadius: 2,
                    backgroundColor: c.accent,
                  }}
                />
              ))}
              <View
                style={{
                  width: 22,
                  height: 8,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                  backgroundColor: c.line,
                }}
              />
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={[font("caption"), { color: c.dim }]}>{t("workout.perSide")}</Text>
              <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                {t("workout.achievedWeight", {
                  weight: weightLabel(plates.achieved),
                })}
              </Text>
            </View>

            {plates.perSide.length === 0 ? (
              <Text style={[font("body"), { color: c.dim }]}>{t("workout.barOnly")}</Text>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {plates.perSide.map((p) => (
                  <View
                    key={p.plate}
                    style={{
                      backgroundColor: c.bg,
                      borderRadius: 14,
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                    }}
                  >
                    <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>
                      {String(p.count)} × {weightLabel(p.plate)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      )}

      {tool === "warmup" && (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("workout.workWeight", { unit: units.weight })}
              </Text>
              <TextInput
                value={workText}
                onChangeText={setWorkText}
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("workout.barWeight", { unit: units.weight })}
              </Text>
              <TextInput
                value={warmupBarText}
                onChangeText={setWarmupBarText}
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
          </View>

          <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 14 }}>
            {warmupList.map((set, idx) => (
              <View
                key={`${set.weight}-${set.reps}`}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  paddingVertical: 12,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderColor: c.line,
                }}
              >
                <Text style={[font("caption"), { color: c.dim }]}>
                  {t("workout.warmup")} {String(idx + 1)}
                </Text>
                <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
                  {weightLabel(set.weight)} × {String(set.reps)} {t("workout.reps")}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {tool === "hr" && (
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("workout.hrMax")}</Text>
            <TextInput
              value={maxHrText}
              onChangeText={setMaxHrText}
              keyboardType="number-pad"
              style={inputStyle}
            />
          </View>

          <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 14 }}>
            {zones.map((z, idx) => (
              <View
                key={z.zone}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingVertical: 12,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderColor: c.line,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
                    {t(`workout.hrZone.${z.zone}`)}
                  </Text>
                  <Text style={[font("caption"), { color: c.dim }]}>
                    {String(z.minPct)}–{String(z.maxPct)}%
                  </Text>
                </View>
                <Text style={[font("body"), { color: c.accent, fontWeight: "700" }]}>
                  {String(z.minBpm)}–{String(z.maxBpm)} bpm
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
