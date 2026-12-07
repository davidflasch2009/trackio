import { useEffect, useState, type ReactNode } from "react";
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
import { colors, type palettes, type type as typeScale } from "@trackio/core/theme";
import { fromUnit, inUnit, unitText, type Units } from "@trackio/core/units";
import {
  addDraftSet,
  adjustRestTimer,
  clearRestTimer,
  finishDraft,
  formatDuration,
  formatTimerClock,
  removeDraftExercise,
  removeDraftSet,
  restRemainingSec,
  startDraft,
  toggleDraftSetDone,
  updateDraftEntry,
  updateDraftSet,
  weeklyWorkoutSummary,
  workoutsOf,
  workoutStats,
  type DraftEntry,
  type Workout,
  type WorkoutDraft,
} from "@trackio/core/workouts";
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
  font: FontFn;
};

const parseOptionalNumber = (raw: string) => {
  const cleaned = raw.replace(",", ".").trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

const weightDisplay = (kg: number | undefined, units: Units) =>
  kg === undefined ? "" : String(Number(inUnit(units, "weight", kg).toFixed(2)));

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
  onPickExercise,
  onOpenWorkout,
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
  onPickExercise: () => void;
  onOpenWorkout: (id: string) => void;
}) {
  const { Tap, Button, Prominent, font } = ui;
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
                {formatTimerClock(elapsedSec)}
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
                <Button label={t("workout.finish")} kind="primary" c={c} onPress={onFinish} />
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
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>-15s</Text>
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
                  <Text style={[font("caption"), { color: c.ink, fontWeight: "600" }]}>+15s</Text>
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
  const week = weeklyWorkoutSummary(docs, today);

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

        {week.sessions > 0 && (
          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 12 }}>
            <Text style={[font("caption"), { color: c.dim, fontWeight: "600" }]}>
              {t("workout.last7d")}
            </Text>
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
                  {week.workingSets}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {t("workout.setsCount", { count: week.workingSets })}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[font("title"), { fontWeight: "700", color: c.ink }]}
                >
                  {unitText(language, units, "weight", week.volumeKg)}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>{t("workout.volume")}</Text>
              </View>
            </View>
          </View>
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
              {history.map(({ id, data }) => {
                const stats = workoutStats(data);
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
                      <Text
                        numberOfLines={1}
                        style={[font("body"), { fontWeight: "600", color: c.ink }]}
                      >
                        {data.name}
                      </Text>
                      <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                        {formatDay(data.day)}
                        {stats.durationSec > 0 ? ` · ${formatDuration(stats.durationSec)}` : ""}
                        {stats.workingSets > 0
                          ? ` · ${t("workout.setsCount", { count: stats.workingSets })}`
                          : ""}
                      </Text>
                    </View>
                    {stats.volumeKg > 0 && (
                      <Text style={[font("caption"), { color: c.dim, fontWeight: "500" }]}>
                        {unitText(language, units, "weight", stats.volumeKg)}
                      </Text>
                    )}
                  </Tap>
                );
              })}
            </View>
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
            <TextInput
              keyboardType="decimal-pad"
              value={weightDisplay(set.weightKg, units)}
              placeholder="0"
              placeholderTextColor={c.dim}
              onChangeText={(text) => {
                const val = parseOptionalNumber(text);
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
                    durationSec: parseOptionalNumber(text),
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
                      durationSecR: parseOptionalNumber(text),
                    }),
                  )
                }
                style={[fieldStyle, { flex: 1 }]}
              />
            ) : (
              <TextInput
                keyboardType="decimal-pad"
                value={weightDisplay(set.weightKg, units)}
                placeholder="–"
                placeholderTextColor={c.dim}
                onChangeText={(text) => {
                  const val = parseOptionalNumber(text);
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
                    updateDraftSet(d, entry.uid, index, { reps: parseOptionalNumber(text) }),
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
                    updateDraftSet(d, entry.uid, index, { repsR: parseOptionalNumber(text) }),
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
                  updateDraftSet(d, entry.uid, index, { reps: parseOptionalNumber(text) }),
                )
              }
              style={[fieldStyle, { flex: 1 }]}
            />
          )}

          <TextInput
            keyboardType="decimal-pad"
            value={set.rpe === undefined ? "" : String(set.rpe)}
            placeholder="–"
            placeholderTextColor={c.dim}
            onChangeText={(text) =>
              workoutDraft.update((d) =>
                updateDraftSet(d, entry.uid, index, { rpe: parseOptionalNumber(text) }),
              )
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

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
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
}) {
  const { Tap, Button, Chip, font } = ui;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | "all" | "custom">("all");
  const [limit, setLimit] = useState(40);
  const all = allExercises(docs, language);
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
            <Tap
              key={ex.id}
              onPress={() => (mode === "pick" ? onPick(ex) : onEdit(ex.id))}
              style={{
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderColor: c.line,
                gap: 2,
              }}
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

      {!!id && !seed && (
        <Button label={t("exercise.delete")} kind="danger" c={c} onPress={onDelete} />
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

export function MobileWorkoutDetail({
  doc,
  docs,
  units,
  language,
  t,
  c,
  ui,
  onClose,
}: {
  doc: Doc<Workout>;
  docs: Doc<Data>[];
  units: Units;
  language: Language;
  t: Say;
  c: MobilePalette;
  ui: WorkoutPrimitives;
  onClose: () => void;
}) {
  const { Button, font } = ui;
  const workout = doc.data;
  const stats = workoutStats(workout);
  const formatDay = dayFormat(language, { weekday: "long", day: "numeric", month: "long" });

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{formatDay(workout.day)}</Text>
        <Text style={[font("caption"), { color: c.dim }]}>
          {[
            stats.durationSec > 0 ? formatDuration(stats.durationSec) : "",
            t("workout.setsCount", { count: stats.workingSets }),
            stats.volumeKg > 0 ? unitText(language, units, "weight", stats.volumeKg) : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        {!!workout.notes && <Text style={[font("body"), { color: c.dim }]}>{workout.notes}</Text>}
      </View>

      {(workout.entries ?? []).map((entry, idx) => (
        <View
          key={`${entry.exerciseId}:${String(idx + 1)}`}
          style={{ backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 6 }}
        >
          <Text style={[font("body"), { fontWeight: "600", color: c.ink }]}>
            {exerciseName(docs, entry.exerciseId, language, entry.exerciseName)}
          </Text>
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
      ))}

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
  );
}
