import {
  afterLog,
  dayView,
  cycleLine,
  healthLine,
  mealTitle,
  panelDocs,
  tabs,
  type MealPanel,
  type Panel,
  type Tab,
} from "@trackio/core/day";
import {
  Button,
  Chip,
  chosen,
  fieldStyle,
  font,
  Glass,
  GlassTap,
  haptic,
  hhmm,
  Icon,
  language,
  Line,
  Prominent,
  Round,
  Row,
  Segmented,
  t,
  Tap,
  TextField,
  type Palette,
} from "./ui";
import { isRunningInExpoGo, reloadAppAsync } from "expo";
import * as SecureStore from "expo-secure-store";
import { clearMemory, memoriesOf } from "@trackio/core/memory";
import { wrapped } from "@trackio/core/wrapped";
import { crashText, issueUrl } from "@trackio/core/bugReport";
import { healthInsights } from "@trackio/core/insights";
import {
  birthdayText,
  dayStory,
  editedLate,
  journalId,
  journalOn,
  maxMediaBytes,
  mediaKindOf,
  moodFaces,
  moods,
  parseBirthday,
  withMedia,
  withoutMedia,
  type Journal as JournalEntry,
  type Media,
} from "@trackio/core/journal";
import { StatusBar } from "expo-status-bar";
import { CameraView, useCameraPermissions } from "expo-camera";
import { nativeApplicationVersion } from "expo-application";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  Accuracy,
  getCurrentPositionAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { errorKey } from "@trackio/core/account";
import {
  cheers,
  friendCategoryStatus,
  friendDay,
  friendLine,
  friendErrors,
  friendTarget,
  inviteLink,
  isEncryptedCategory,
  maxNoteLength,
  noteErrors,
  shareable,
  sharedWith,
  sharingId,
  sharingOf,
  toggleShare,
  type Category,
  type Cheer,
  type FeedEntry,
  type Friend,
  type FriendDay,
  type FriendNote,
  type InboxNote,
  type Friends,
  type Sharing,
} from "@trackio/core/friends";
import {
  activeAi,
  askWith,
  hostOf,
  normalizeCustomAi,
  type AiConfig,
  type AiTarget,
  type ServerAiInfo,
} from "@trackio/core/ai";
import {
  actionText,
  actionVerb,
  attach,
  createCoach,
  firstSession,
  messagesOf,
  sessionsOf,
  type Attachment,
} from "@trackio/core/coach";
import { notesOf, spans, untilOf } from "@trackio/core/notes";
import {
  defaultComparePair,
  photoAngles,
  photoComparison,
  photoKg,
  photosOf,
  type PhotoAngle,
} from "@trackio/core/photos";
import {
  isOverdue,
  todoCategories,
  todoIcs,
  todoNotices,
  todosOf,
  type TodoCategory,
} from "@trackio/core/todos";
import { importJson, mimeOf, toJson, type Files } from "@trackio/core/backup";
import { importTrainioBackup, isTrainioBackupText } from "@trackio/core/trainio";
import {
  exportFile,
  exportGroups,
  exportOf,
  exportRange,
  formats,
  localFiles,
  periods,
  phaseStart,
  type ExportGroup,
} from "@trackio/core/export";
import {
  cookedFactorOf,
  cookedPresets,
  discardLeftover,
  eatLeftover,
  inferCookedPreset,
  leftoverOf,
  noteMentionsCooked,
  parseShareFromNote,
  portionShares,
  splitBatch,
  toBaseGrams,
  type OpenLeftover,
  type PortionShareId,
} from "@trackio/core/leftovers";
import {
  bloodTestFromDraft,
  importLabReport,
  type BloodReportDraft,
  type DraftResult,
  type LabReportInput,
} from "@trackio/core/bloodReport";
import {
  mealEstimateChat,
  parseMealEstimate,
  type MealItem,
  type MealQuestion,
} from "@trackio/core/mealEstimate";
import { summary, summaryMarkdown } from "@trackio/core/summary";
import { isNewer, latestRelease, type Release } from "@trackio/core/release";
import {
  deviceLocation,
  fetchDayWeather,
  fetchWeather,
  weatherId,
  weatherOn,
  weatherToSave,
  searchCities,
  weatherCue,
  placeName,
  weatherCueText,
  weatherDue,
  weatherSummaryLine,
  type WeatherLocation,
  type WeatherSnapshot,
} from "@trackio/core/weather";
import { getDocumentAsync } from "expo-document-picker";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  type ImagePickerAsset,
} from "expo-image-picker";
import { useVideoPlayer, VideoView } from "expo-video";
import { Directory, File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { hide as hideSplash, preventAutoHideAsync } from "expo-splash-screen";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import {
  Animated,
  AppState,
  Appearance,
  Easing,
  Image,
  Linking,
  Modal,
  PanResponder,
  type PanResponderInstance,
  Platform,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
  useColorScheme,
  LayoutAnimation,
  useWindowDimensions,
  type ScrollViewInstance,
} from "react-native";
import {
  SafeAreaConsumer,
  SafeAreaProvider,
  useSafeAreaInsets,
  type EdgeInsets,
} from "react-native-safe-area-context";
import {
  KeyboardAvoidingView,
  KeyboardChatScrollView,
  KeyboardProvider,
  KeyboardStickyView,
  useKeyboardState,
} from "react-native-keyboard-controller";
import { Tabs } from "react-native-screens";
import { FormSheet } from "react-native-screens/experimental";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import {
  clockOn,
  pickDay,
  timeOn,
  bowelsOn,
  bristols,
  bristolOf,
  glassMl,
  lastWaterMl,
  consistencyOf,
  dayOf,
  foodInput,
  monthGrid,
  nutrientsOf,
  onDay,
  parseAmount,
  parseClock,
  parseFood,
  shareFood,
  foodLog,
  shiftDay,
  shiftMonth,
  byTime,
  stomachs,
  total,
  urineAmounts,
  urineColors,
  type Bristol,
  type Data,
  type EntryDoc,
  type Food,
  dayTitle,
} from "@trackio/core/diary";
import {
  about,
  activities,
  aims,
  withAim,
  diets,
  goalsOf,
  overridesFrom,
  setTarget,
  needsOnboarding,
  weeklyKg,
  patterns,
  kcalOn,
  profileId,
  profileOf,
  withBirthday,
  sexes,
  targetDimension,
  targetKg,
  targets,
  type Profile,
} from "@trackio/core/goals";
import {
  chart,
  latestWeight,
  ranges,
  sameWeighIn,
  weekTrend,
  weighIns,
  weightId,
  type WeighIn,
} from "@trackio/core/weight";
import {
  formatSleepHours,
  healthId,
  healthOn,
  illnessAdviceText,
  ratings,
  sleepSummary,
  sleepTipText,
  sleptHours,
  statuses,
  type Health,
  type SleepTip,
} from "@trackio/core/health";
import { cycleOn, cycleSymptoms, flows } from "@trackio/core/cycle";
import {
  earDose,
  minutesLeft,
  soundSourceIds,
  type Sound,
  type SoundSource,
} from "@trackio/core/ears";
import {
  challengeId,
  challengeLine,
  challengesOn,
  toggledDay,
  type Challenge,
} from "@trackio/core/challenges";
import {
  habitDayId,
  habitDocs,
  habitGoals,
  habitLine,
  habitsOn,
  type Habit,
} from "@trackio/core/habits";
import {
  nudgeDefaults,
  nudgeNotices,
  nudgePrompt,
  nudgeTones,
  nudgeTriggers,
  parseNudges,
  type Nudges,
} from "@trackio/core/nudges";
import {
  defaultDrink,
  drinkInfo,
  alcoholSummary,
  drinkPresets,
  drinksOn,
  drinkTypes,
  type DrinkType,
} from "@trackio/core/alcohol";
import {
  bloodCueText,
  bloodSummary,
  bloodTests,
  bloodTrendText,
  findMarkers,
  flagOf,
  history,
  markerName,
  newMarker,
  recommendedPanel,
  unitsOf,
  type BloodTest,
  type Result,
} from "@trackio/core/blood";
import {
  dueSupplements,
  forms,
  intakeId,
  intakesOf,
  isForm,
  intervals,
  lowOn,
  pause,
  periodOn,
  resume,
  stockLeft,
  defaultReminderAt,
  supplementNotices,
  supplementsOf,
  timings,
  type Ingredient,
  type Supplement,
} from "@trackio/core/supplements";
import { rawGrams, recipeFood, recipeFoods, recipesOf, type Recipe } from "@trackio/core/recipes";
import {
  answered,
  checkinId,
  checkinOn,
  doneCheckins,
  followUpQuestions,
  followUps,
  plans,
  scaleHistory,
  scales,
  type CheckIn,
} from "@trackio/core/checkin";
import {
  barcodeOf,
  foodKey,
  loadBls,
  offMinLength,
  searchBls,
  amountDimension,
  quickAmounts,
  offFood,
  searchOnline,
  per100,
  dietWarning,
  uniqueFoods,
  type BlsRow,
  type OffHit,
} from "@trackio/core/food";
import { dayFormat, languages, type Key } from "@trackio/core/i18n";
import {
  extras,
  limits,
  nutrientGroups,
  macroSplit,
  main,
  nutrients,
  nutrientText,
  shareOf,
  type Main,
  type Nutrient,
  type Nutrients,
} from "@trackio/core/nutrients";
import {
  mealName,
  mealsOn,
  moveMeal,
  patchMeal,
  settingsId,
  settingsOf,
  shownExtras,
  toggleNutrient,
  workoutFinaleOf,
  workoutFinales,
  type Settings,
  type Theme,
} from "@trackio/core/settings";
import type { Box } from "@trackio/core/wave";
import { newId } from "@trackio/core/store";
import {
  accents,
  channels,
  colors,
  fit,
  held,
  hex,
  hslMax,
  hslOf,
  mix,
  palettes,
  tracks,
  type,
  type Hsl,
} from "@trackio/core/theme";
import {
  dimensions,
  fromUnit,
  unitChoices,
  imperial,
  systemOf,
  metric,
  unitInput,
  unitNumber,
  unitText,
  type Dimension,
  type Units,
} from "@trackio/core/units";
import type { Doc } from "@trackio/core/store";
import { exerciseName } from "@trackio/core/exercises";
import {
  formatClock,
  formatScreenTime,
  screenLimitPresets,
  screenPresets,
  screenSuggestions,
  screenSummary,
  screenTimeId,
  screenTimeOn,
  sessionBreakNotices,
  sessionState,
  withImportedScreenTime,
  type ScreenEntry,
  type ScreenSession,
} from "@trackio/core/screentime";
import { addDraftExercise, workoutsOf } from "@trackio/core/workouts";
import {
  account as configured,
  aiConfig,
  server,
  store,
  undo,
  weatherCache,
  nudgeCache,
  workoutDraft,
} from "./store";
import { syncNotifications } from "./notifications";
import { checkFriends, watchFriends } from "./friendsTask";
import {
  hasUsageAccess,
  openUsageAccessSettings,
  readDayScreenMinutes,
  usageStatsAvailable,
} from "./usageStats";
import {
  connectHealthSync,
  disconnectHealthSync,
  healthSyncSource,
  isHealthSyncAvailable,
  isHealthSyncConnected,
  syncHealthDay,
} from "./healthSync";
import type { HealthSource } from "@trackio/core/healthImport";
let askedNudges = "";
import { Loose, pressedBox, useMotionFull, WaveModal } from "./wave";
import {
  MobileActivityForm,
  MobileExerciseForm,
  MobileExerciseLibrary,
  MobileExerciseProgress,
  MobilePlanForm,
  MobileTemplateForm,
  MobileWorkoutDetail,
  MobileWorkoutProgress,
  MobileWorkoutTools,
  WorkoutScreen,
} from "./workout";

const askAi = askWith(aiConfig.get, configured);
const coaching = createCoach(
  store,
  askAi,
  language,
  () => weatherCache.get(),
  async () => (configured?.state().session ? configured.feed(dayOf(new Date()), 7) : []),
);
const weekday = dayFormat(language, { weekday: "long" });
const date = dayFormat(language, { day: "numeric", month: "long" });
const short = dayFormat(language, { weekday: "short" });
const monthName = dayFormat(language, { month: "long", year: "numeric" });
const clock = new Intl.DateTimeFormat(language, { timeStyle: "short" });
const stamp = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });

const macros = ["protein", "carbs", "fat"] as const;
const themes: Theme[] = ["auto", "light", "dark"];
let shownTheme = themes.find((x) => x === SecureStore.getItem("theme")) ?? "auto";
const readScreenSession = (): ScreenSession | null => {
  try {
    const raw = SecureStore.getItem("screenSession");
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("startedAt" in parsed) ||
      typeof parsed.startedAt !== "number" ||
      !("breaksDone" in parsed) ||
      typeof parsed.breaksDone !== "number"
    )
      return null;
    const breakStartedAt =
      "breakStartedAt" in parsed && typeof parsed.breakStartedAt === "number"
        ? parsed.breakStartedAt
        : undefined;
    return {
      startedAt: parsed.startedAt,
      breaksDone: parsed.breaksDone,
      ...(breakStartedAt !== undefined && { breakStartedAt }),
    };
  } catch {
    return null;
  }
};
let activeScreenSession: ScreenSession | null = readScreenSession();
const screenListeners = new Set<() => void>();
const screenSessionStore = {
  get: () => activeScreenSession,
  subscribe: (fn: () => void) => {
    screenListeners.add(fn);
    return () => {
      screenListeners.delete(fn);
    };
  },
  set: (next: ScreenSession | null) => {
    activeScreenSession = next;
    try {
      if (next) SecureStore.setItem("screenSession", JSON.stringify(next));
      else void SecureStore.deleteItemAsync("screenSession");
    } catch {}
    for (const fn of screenListeners) fn();
  },
};
const useScreenSession = () => {
  const session = useSyncExternalStore(screenSessionStore.subscribe, screenSessionStore.get);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [session]);
  return { session, nowMs, setSession: screenSessionStore.set };
};
Appearance.setColorScheme(shownTheme);
void preventAutoHideAsync();
const followTheme = () => {
  const next = settingsOf(store.docs()).theme;
  if (next === shownTheme) return;
  shownTheme = next;
  Appearance.setColorScheme(next);
  SecureStore.setItem("theme", next);
};
void store.ready
  .then(() => {
    followTheme();
    store.subscribe(followTheme);
  })
  .finally(hideSplash);
const minuteOf = () => Math.floor(Date.now() / 60_000);
const subscribeClock = (onTick: () => void) => {
  const timer = setInterval(onTick, 15_000);
  const state = AppState.addEventListener("change", onTick);
  return () => {
    clearInterval(timer);
    state.remove();
  };
};
const noSubscribe = () => () => {};
// Expo Go lacks the native FormSheet (`screens-gamma.js`), so every sheet is a page there; on Android it lays the app out inside the system bars, so pages stay inside them too.
const expoGo = isRunningInExpoGo();
const edgeToEdge = expoGo ? {} : { statusBarTranslucent: true, navigationBarTranslucent: true };

const symbols = {
  diary: ["book", "book.fill"],
  health: ["heart", "heart.fill"],
  coach: ["ellipsis.bubble", "ellipsis.bubble.fill"],
  workout: ["dumbbell", "dumbbell.fill"],
  settings: ["gearshape", "gearshape.fill"],
} as const satisfies Record<Tab, readonly [string, string]>;
const lists = ["food.frequent", "food.recentTitle", "food.recipesTitle"] as const;
const servingExamples = [
  { key: "serving.vegetables", image: require("./assets/servings/vegetables.jpg") },
  { key: "serving.fruit", image: require("./assets/servings/fruit.jpg") },
  { key: "serving.potatoes", image: require("./assets/servings/potatoes.jpg") },
  { key: "serving.grains", image: require("./assets/servings/grains.jpg") },
  { key: "serving.meat", image: require("./assets/servings/meat.jpg") },
  { key: "serving.cheese", image: require("./assets/servings/cheese.jpg") },
  { key: "serving.nuts", image: require("./assets/servings/nuts.jpg") },
  { key: "serving.fat", image: require("./assets/servings/fat.jpg") },
] as const;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
export default function App() {
  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        <Day />
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}

type SetDay = (next: string | ((day: string) => string)) => void;
type TabProps = { top: number; bottom: number; c: Palette; setPanel: (panel: Panel) => void };
type DatedProps = TabProps & {
  day: string;
  setDay: SetDay;
  swipe: PanResponderInstance;
  unread: number;
};
const noAi: ServerAiInfo = { available: false };
const useNow = () => new Date(useSyncExternalStore(subscribeClock, minuteOf) * 60_000);
const useDocs = () => useSyncExternalStore(store.subscribe, store.docs);
const useDay = (day: string) => {
  const docs = useDocs();
  return { docs, ...dayView(docs, day, useNow()) };
};

function Day() {
  const signedIn = useSyncExternalStore(
    configured?.subscribe ?? noSubscribe,
    () => !!configured?.state().session,
  );
  const today = dayOf(useNow());
  const [picked, setPicked] = useState<string>();
  const day = picked ?? today;
  const [setDay] = useState(
    () => (next: string | ((day: string) => string)) =>
      setPicked((old) => pickDay(old, next, dayOf(new Date()))),
  );
  const accent = useSyncExternalStore(store.subscribe, () => settingsOf(store.docs()).accent);
  const scheme: Palette["scheme"] = useColorScheme() === "dark" ? "dark" : "light";
  const c = useMemo(() => ({ ...palettes[scheme], accent, scheme }), [scheme, accent]);
  const insets = useSafeAreaInsets();
  const [panel, setPanel] = useState<Panel>(null);
  const unread = useUnread(signedIn, panel === "friends");
  const [fetchedAi, setFetchedAi] = useState<ServerAiInfo>(noAi);
  const serverAi = signedIn ? fetchedAi : noAi;
  const [nav, setNav] = useState({ tab: "diary", provenance: 0 });
  const [openTab] = useState(() => (tab: Tab) => setNav((old) => ({ ...old, tab })));
  const view = !panel
    ? nav.tab
    : typeof panel === "string"
      ? panel
      : "step" in panel
        ? `meal:${panel.step}:${panel.meal}`
        : (Object.entries(panel)[0]?.join(":") ?? "");
  const offer = useSyncExternalStore(undo.subscribe, undo.pending);
  const [undoAt, setUndoAt] = useState({ offer, view });
  if (offer !== undoAt.offer) setUndoAt({ offer, view });
  const typing = useKeyboardState((state) => state.isVisible);

  useEffect(() => {
    if (signedIn) void configured?.aiInfo().then(setFetchedAi);
  }, [signedIn]);

  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 24 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 64) setDay((d) => shiftDay(d, g.dx > 0 ? -1 : 1));
      },
    }),
  );

  const barBottom = Math.max(insets.bottom - 12, 8);
  const screen = (shown: string, inset: EdgeInsets) => {
    const tab = { top: inset.top, bottom: inset.bottom, c, setPanel };
    const dated = { ...tab, day, setDay, swipe, unread };
    return (
      <>
        {shown === "diary" && <DiaryTab {...dated} />}
        {shown === "health" && (
          <HealthTab
            {...dated}
            onAskCoach={
              activeAi(aiConfig.get(), serverAi).ready
                ? (prompt) => {
                    openTab("coach");
                    void coaching.ask(prompt);
                  }
                : undefined
            }
          />
        )}
        {shown === "coach" && (
          <CoachTab
            {...tab}
            typing={typing}
            signedIn={signedIn}
            serverAi={serverAi}
            openTab={openTab}
          />
        )}
        {shown === "settings" && <SettingsTab {...tab} signedIn={signedIn} serverAi={serverAi} />}
        {shown === "workout" && <WorkoutTab {...tab} />}
        <UndoBar c={c} bottom={typing ? undefined : inset.bottom + 8} />
      </>
    );
  };

  return (
    <UndoHere value={!!offer && undoAt.view === view}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        {Platform.OS === "ios" ? (
          <Tabs.Host
            navStateRequest={{ selectedScreenKey: nav.tab, baseProvenance: nav.provenance }}
            onTabSelected={({ nativeEvent: e }) =>
              setNav({ tab: e.selectedScreenKey, provenance: e.provenance })
            }
            colorScheme={c.scheme}
            ios={{ tabBarTintColor: c.accent }}
          >
            {tabs.map(([id]) => (
              <Tabs.Screen
                key={id}
                screenKey={id}
                title={t(`tab.${id}`)}
                style={{ backgroundColor: c.bg }}
                ios={{
                  icon: { type: "sfSymbol", name: symbols[id][0] },
                  selectedIcon: { type: "sfSymbol", name: symbols[id][1] },
                  overrideScrollViewContentInsetAdjustmentBehavior: false,
                }}
              >
                <SafeAreaProvider>
                  <SafeAreaConsumer>{(inset) => inset && screen(id, inset)}</SafeAreaConsumer>
                </SafeAreaProvider>
              </Tabs.Screen>
            ))}
          </Tabs.Host>
        ) : (
          screen(nav.tab, { ...insets, bottom: barBottom + 72 })
        )}
        <EdgeFade top={insets.top} c={c} />
        {Platform.OS !== "ios" && !typing && (
          <Glass
            c={c}
            isInteractive
            accessibilityRole="tablist"
            style={{
              position: "absolute",
              left: 16,
              right: 16,
              bottom: barBottom,
              flexDirection: "row",
              borderRadius: 32,
              padding: 4,
            }}
          >
            {tabs.map(([id, d]) => (
              <Tap
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: nav.tab === id }}
                onPress={() => setNav({ ...nav, tab: id })}
                style={{
                  flex: 1,
                  alignItems: "center",
                  gap: 2,
                  paddingVertical: 8,
                  borderRadius: 28,
                  backgroundColor: nav.tab === id ? c.line : undefined,
                }}
              >
                <Icon c={nav.tab === id ? c.accent : c.ink} d={d} size={24} />
                <Text
                  numberOfLines={1}
                  style={[
                    font("caption"),
                    { color: nav.tab === id ? c.accent : c.ink, fontWeight: "600" },
                  ]}
                >
                  {t(`tab.${id}`)}
                </Text>
              </Tap>
            ))}
          </Glass>
        )}
        <Sheets
          panel={panel}
          setPanel={setPanel}
          day={day}
          setDay={setDay}
          c={c}
          signedIn={signedIn}
          serverAi={serverAi}
          openTab={openTab}
        />
        <Sync />
        <ImageViewer />
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      </View>
    </UndoHere>
  );
}

function Sync() {
  const docs = useDocs();
  const now = useNow();
  const today = dayOf(now);
  const settings = settingsOf(docs);
  const reminderAt = settings.supplementReminderAt ?? defaultReminderAt;
  const weather = useSyncExternalStore(weatherCache.subscribe, weatherCache.get);
  const place = settings.weatherLocation;
  const weatherStale = !!place && weatherDue(weather, now, place);
  useEffect(() => {
    if (!place) {
      void store.ready.then(() => {
        if (weatherCache.get() && !settingsOf(store.docs()).weatherLocation) weatherCache.set(null);
      });
      return undefined;
    }
    if (!weatherStale) return undefined;
    let active = true;
    void fetchWeather(place, today)
      .then((snap) => {
        if (!active || !snap) return;
        weatherCache.set(snap);
        const saved = weatherToSave(store.docs(), snap);
        if (saved) void store.put(saved, weatherId(saved.day));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [place, weatherStale, today]);
  useEffect(() => {
    void store.ready.then(() =>
      syncNotifications("trackio-supp-", (at) =>
        supplementNotices(docs, today, reminderAt, at, {
          meal: t("supp.notifMealTitle"),
          evening: t("supp.notifEveningTitle"),
        }),
      ),
    );
  }, [docs, today, reminderAt]);
  const nudges = settings.nudges;
  const screenSession = useSyncExternalStore(screenSessionStore.subscribe, screenSessionStore.get);
  useEffect(() => {
    void store.ready.then(() =>
      syncNotifications("trackio-screen-", (at) =>
        screenSession
          ? sessionBreakNotices(
              screenSession.startedAt,
              at,
              t("screen.breakDueTitle"),
              t("screen.breakDueBody"),
            )
          : [],
      ),
    );
  }, [screenSession]);
  useEffect(() => {
    if (!usageStatsAvailable) return undefined;
    const pull = () => {
      void store.ready
        .then(() => hasUsageAccess())
        .then((granted) => (granted ? readDayScreenMinutes(today) : null))
        .then((minutes) => {
          if (minutes === null) return;
          const next = withImportedScreenTime(screenTimeOn(store.docs(), today), minutes);
          if (next) void store.put(next, screenTimeId(today));
        })
        .catch(() => {});
    };
    pull();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") pull();
    });
    return () => sub.remove();
  }, [today]);
  useEffect(() => {
    if (!healthSyncSource) return undefined;
    const pull = () => {
      void store.ready
        .then(() => isHealthSyncConnected())
        .then((connected) =>
          connected ? syncHealthDay(store, today, (sport) => t(`sport.${sport}`)) : false,
        )
        .catch(() => {});
    };
    pull();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") pull();
    });
    return () => sub.remove();
  }, [today]);
  const tone = nudges?.tone ?? nudgeDefaults.tone;
  const written = useSyncExternalStore(nudgeCache.subscribe, nudgeCache.get);
  const texts = written?.day === today && written.tone === tone ? written.texts : undefined;
  useEffect(() => {
    void store.ready.then(() =>
      syncNotifications("trackio-nudge-", (at) =>
        nudgeNotices(docs, today, at, nudges ?? {}, t, texts ?? {}),
      ),
    );
  }, [docs, today, nudges, texts]);
  useEffect(() => {
    void store.ready.then(() =>
      syncNotifications("trackio-todo-", (at) => todoNotices(docs, at, t("todo.notifTitle"))),
    );
  }, [docs]);
  useEffect(() => {
    const key = `${today}:${tone}`;
    if (nudges?.off || texts || askedNudges === key) return;
    askedNudges = key;
    void nudgeCache.ready
      .then(() => {
        const cached = nudgeCache.get();
        if (cached?.day === today && cached.tone === tone) return undefined;
        return askAi(nudgePrompt(nudgeTriggers, tone, language)).then((reply) =>
          nudgeCache.set({ day: today, tone, texts: parseNudges(reply, nudgeTriggers) }),
        );
      })
      .catch(() => {});
  }, [today, tone, nudges?.off, texts]);
  return null;
}

function DayHeader({
  day,
  today,
  days,
  unread,
  c,
  setDay,
  setPanel,
}: {
  day: string;
  today: string;
  days: { day: string; kcal: number; goal: number }[];
  unread: number;
  c: Palette;
  setDay: SetDay;
  setPanel: (panel: Panel) => void;
}) {
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const selectDay = (next: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDay(next);
  };
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            accessibilityRole="header"
            accessibilityLabel={`${weekday(day)}, ${date(day)}`}
            numberOfLines={1}
            style={[font("number"), ink, { fontWeight: "700", letterSpacing: -0.9 }]}
          >
            {dayTitle(language, day, today)}
          </Text>
          <Text
            numberOfLines={1}
            style={[font("caption"), day !== today ? { color: c.accent, fontWeight: "600" } : dim]}
          >
            {weekday(day)}, {date(day)}
          </Text>
        </View>
        {day !== today && (
          <Tap
            onPress={() => selectDay(today)}
            style={{
              minHeight: 36,
              paddingHorizontal: 12,
              borderRadius: 999,
              backgroundColor: c.accent,
              justifyContent: "center",
            }}
          >
            <Text style={[font("caption"), { color: "#fff", fontWeight: "600" }]}>
              {t("day.today")}
            </Text>
          </Tap>
        )}
        <Round label={t("day.calendar")} c={c} onPress={() => setPanel("calendar")}>
          <Icon
            c={c.ink}
            d="M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3ZM3.5 10h17M8 3v4M16 3v4"
          />
        </Round>
        {configured && (
          <Round
            label={
              unread > 0
                ? `${t("friends.title")}, ${t("friends.unread", { count: unread })}`
                : t("friends.title")
            }
            c={c}
            onPress={() => setPanel("friends")}
          >
            <Icon c={c.ink} d={friendsIcon} />
            {unread > 0 && (
              <View
                style={{
                  position: "absolute",
                  top: 4,
                  right: 2,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  paddingHorizontal: 4,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c.accent,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 11, fontWeight: "600" }}>{unread}</Text>
              </View>
            )}
          </Round>
        )}
      </View>
      <View style={{ flexDirection: "row", gap: 4, marginTop: 10 }}>
        {days.map(({ day: d, kcal, goal }) => (
          <Tap
            key={d}
            accessibilityLabel={`${weekday(d)}, ${date(d)}`}
            accessibilityState={{ selected: d === day }}
            onPress={() => selectDay(d)}
            style={{
              flex: 1,
              alignItems: "center",
              gap: 4,
              paddingVertical: 6,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: d === day ? c.accent : "transparent",
              backgroundColor: d === day ? mix(c.accent, c.bg, 0.85) : undefined,
            }}
          >
            <Ring size={28} stroke={4} value={kcal / goal} c={c} />
            <Text style={[font("caption"), d === day ? [ink, { fontWeight: "700" }] : dim]}>
              {short(d)} {Number(d.slice(8))}
            </Text>
            <View
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: d === today ? c.accent : undefined,
              }}
            />
          </Tap>
        ))}
      </View>
    </View>
  );
}

const DiaryTab = memo(function DiaryTab({
  day,
  top,
  bottom,
  c,
  setDay,
  setPanel,
  swipe,
  unread,
}: DatedProps) {
  const {
    docs,
    today,
    settings,
    waterEntries: entries,
    water,
    foods,
    eaten,
    planned,
    weight,
    trend,
    illness,
    suppReminders,
    alcohol,
    screenTime,
    cycle,
    showCycle,
    lastUrine,
    health,
    supplements,
    bowels,
    leftovers,
    goals,
    week: { days },
    ring,
    pending,
    lastCheckin,
  } = useDay(day);
  const { units } = settings;
  const habits = habitsOn(docs, day);
  const { open: openTodos } = todosOf(docs);
  const nextTodo = openTodos[0];
  const { session: screenSession, nowMs: screenNow } = useScreenSession();
  const liveScreen = screenSession ? sessionState(screenSession, screenNow) : undefined;
  const lastBowel = bowels.at(-1)?.data;
  const healthParts = healthLine(t, language, units, health);
  const inMeal = (meal: string) => foods.filter((doc) => doc.data.meal === meal);
  const nameOf = (meal: string) => mealName(t, settings, meal);
  const illnessAdvice = illnessAdviceText(t, illness);
  const eat = (item: OpenLeftover, share: 1 | 0.5) =>
    undo.add(eatLeftover(item, share, day, mealsOn(settings, foods)));
  const ringKcal = unitNumber(language, units, "energy", ring.kcal);
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const page = {
    paddingTop: top + 24,
    paddingBottom: bottom + 32,
    paddingHorizontal: 16,
    gap: 24,
  };
  const header = (
    <DayHeader
      day={day}
      today={today}
      days={days}
      unread={unread}
      c={c}
      setDay={setDay}
      setPanel={setPanel}
    />
  );
  return (
    <ScrollView contentContainerStyle={page} {...swipe.panHandlers}>
      {header}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View style={{ alignItems: "center", gap: 6 }}>
          <Ring size={120} stroke={10} value={ring.value} c={c}>
            <Text
              style={[
                font("number"),
                ink,
                {
                  fontWeight: "700",
                  letterSpacing: -0.8,
                  fontSize: type.heading[0] * fit(ringKcal, 6),
                },
              ]}
            >
              {ringKcal}
            </Text>
            <Text style={[font("caption"), dim, { textAlign: "center" }]}>
              {t(ring.label, { unit: units.energy })}
            </Text>
          </Ring>
          <Text style={[font("caption"), dim]}>
            {unitNumber(language, units, "energy", eaten.kcal)}{" "}
            {t(planned ? "home.planned" : "home.eaten")}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          {macros.map((m) => (
            <View key={m}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: 4,
                  gap: 8,
                }}
              >
                <Text style={[font("caption"), dim]}>{t(`macro.${m}`)}</Text>
                <Text numberOfLines={1} style={[font("body"), ink, { fontWeight: "600" }]}>
                  {Math.round(eaten[m])} <Text style={[font("caption"), dim]}>/ {goals[m]} g</Text>
                </Text>
              </View>
              <Bar value={eaten[m] / goals[m]} color={colors[m]} c={c} />
            </View>
          ))}
        </View>
      </View>
      <Picked
        values={eaten}
        goals={goals}
        settings={settings}
        c={c}
        onDetails={() => setPanel({ details: mealsOn(settings, foods)[0] ?? "" })}
      />

      <JournalCard docs={docs} day={day} c={c} onOpen={() => setPanel("journal")} />

      {illnessAdvice && (
        <Tap
          onPress={() => setPanel("health")}
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), dim]}>
            {t(illness.phase === "sick" ? "sick.bannerSick" : "sick.bannerRecovery")}
          </Text>
          <Text style={[font("body"), ink]}>{illnessAdvice}</Text>
        </Tap>
      )}
      {suppReminders && suppReminders.length > 0 && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <Text style={[font("caption"), dim, { flex: 1 }]}>
              {t("supp.dueTitle")}
              {suppReminders.some((r) => r.reason === "meal")
                ? ` · ${t("supp.dueMeal")}`
                : suppReminders.some((r) => r.reason === "evening")
                  ? ` · ${t("supp.dueEvening")}`
                  : ""}
            </Text>
            <Tap onPress={() => setPanel("supplements")}>
              <Text style={[font("caption"), { color: c.accent }]}>{t("supp.dueManage")}</Text>
            </Tap>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {suppReminders.map(({ id, data }) => (
              <Tap
                key={id}
                accessibilityLabel={t("supp.take", { name: data.name })}
                onPress={() =>
                  void store.put(
                    { kind: "intake", day, supplement: id, doses: 1, at: Date.now() },
                    intakeId(id, day),
                  )
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  borderRadius: 999,
                  backgroundColor: c.surface,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                }}
              >
                <View
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: c.line,
                  }}
                />
                <Text style={[font("caption"), ink, { fontWeight: "500" }]}>{data.name}</Text>
              </Tap>
            ))}
          </View>
        </View>
      )}
      {pending && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
          }}
        >
          <Text accessibilityRole="header" style={[font("body"), ink, { fontWeight: "600" }]}>
            {t("checkin.title")}
          </Text>
          <Text style={[font("caption"), dim]}>{t("checkin.prompt")}</Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "flex-end",
              gap: 12,
              marginTop: 16,
            }}
          >
            <Button
              label={t("checkin.skip")}
              kind="secondary"
              c={c}
              onPress={() =>
                void store.put(
                  { ...checkinOn(docs, pending), status: "skipped" },
                  checkinId(pending),
                )
              }
            />
            <Button
              label={t(answered(checkinOn(docs, pending)) ? "checkin.continue" : "checkin.start")}
              c={c}
              onPress={() => setPanel("checkin")}
            />
          </View>
        </View>
      )}
      {leftovers.length > 0 && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 12,
          }}
        >
          <Text style={[font("caption"), dim]}>{t("leftover.title")}</Text>
          {leftovers.map((item, idx) => {
            const { doc } = item;
            const d = amountDimension(doc.data.food);
            return (
              <View
                key={doc.id}
                style={{
                  gap: 8,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderColor: c.line,
                  paddingTop: idx === 0 ? 0 : 12,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[font("body"), ink, { fontWeight: "600" }]}>
                      {doc.data.food.name}
                    </Text>
                    <Text style={[font("caption"), dim]}>
                      {t(item.cookedGrams ? "leftover.remainingCooked" : "leftover.remaining", {
                        amount: unitText(language, units, d, item.cookedGrams ?? item.grams),
                        kcal: unitText(language, units, "energy", item.kcal),
                      })}
                    </Text>
                    {doc.data.note ? (
                      <Text numberOfLines={1} style={[font("caption"), dim]}>
                        {doc.data.note}
                      </Text>
                    ) : null}
                  </View>
                  <Tap
                    accessibilityLabel={t("leftover.discard", { name: doc.data.food.name })}
                    onPress={() => undo.change(doc, discardLeftover(doc.data))}
                    style={{
                      width: 32,
                      height: 32,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={[font("title"), dim]}>×</Text>
                  </Tap>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Button label={t("leftover.eatAll")} c={c} onPress={() => eat(item, 1)} />
                  {item.canHalve && (
                    <Button
                      label={t("leftover.eatHalf")}
                      kind="secondary"
                      c={c}
                      onPress={() => eat(item, 0.5)}
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
      <View style={{ borderTopWidth: 1, borderColor: c.line }}>
        {mealsOn(settings, foods).map((meal) => (
          <View
            key={meal}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              borderBottomWidth: 1,
              borderColor: c.line,
            }}
          >
            <Tap
              onPress={() => setPanel({ meal, step: "list" })}
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                paddingVertical: 12,
              }}
            >
              <Text numberOfLines={1} style={[font("title"), ink, { fontWeight: "600", flex: 1 }]}>
                {nameOf(meal)}
              </Text>
              <Text style={[font("body"), dim]}>
                {inMeal(meal).length
                  ? unitText(language, units, "energy", total(inMeal(meal)).kcal)
                  : "–"}
                {planned && inMeal(meal).length > 0 && ` · ${t("home.planned")}`}
              </Text>
              <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
            </Tap>
            <Plus
              label={t("meal.add", { meal: nameOf(meal) })}
              c={c}
              onPress={() => setPanel({ meal, step: "add" })}
            />
          </View>
        ))}
      </View>

      <View>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          <Tap style={{ flex: 1 }} onPress={() => setPanel("water")}>
            <TileTitle c={c}>{t("water.title")}</TileTitle>
            <Text numberOfLines={1} style={[font("number"), ink, { fontWeight: "600" }]}>
              {unitNumber(language, units, "volume", water)}{" "}
              <Text style={[font("body"), dim, { fontWeight: "400" }]}>
                {t("water.of", { goal: unitText(language, units, "volume", goals.waterMl) })}
              </Text>
            </Text>
          </Tap>
          <Plus
            label={t("water.add", {
              amount: unitText(language, units, "volume", lastWaterMl(docs)),
            })}
            c={c}
            onPress={() => addWater(day, lastWaterMl(docs))}
          />
        </View>
        <View
          accessibilityLabel={t("water.entries", { count: entries.length })}
          style={{ flexDirection: "row", gap: 8, height: 32, marginTop: 16 }}
        >
          {Array.from({ length: Math.ceil(goals.waterMl / glassMl) }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                borderRadius: 8,
                backgroundColor: i < water / glassMl ? colors.water : c.line,
              }}
            />
          ))}
        </View>
      </View>

      <Tap onPress={() => setPanel("weight")}>
        <TileTitle c={c}>{t("weight.average")}</TileTitle>
        <WeightValue {...weight} units={units} c={c} />
        <View
          style={{
            height: 32,
            marginTop: 16,
            borderBottomWidth: 1.5,
            borderStyle: "dashed",
            borderColor: c.line,
          }}
        >
          {trend && <Line points={trend.points} color={c.accent} />}
        </View>
      </Tap>

      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <Tap onPress={() => setPanel("habits")}>
            <Text style={[font("body"), dim]}>{t("habit.title")}</Text>
          </Tap>
          {habits.length > 0 && (
            <Tap onPress={() => setPanel("habits")}>
              <Text style={[font("caption"), { color: c.accent }]}>{t("journal.openEntry")}</Text>
            </Tap>
          )}
        </View>
        <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 16 }}>
          {habits.length === 0 ? (
            <Tap
              onPress={() => setPanel("habits")}
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingVertical: 10,
              }}
            >
              <Text numberOfLines={1} style={[font("body"), dim, { flex: 1 }]}>
                {t("habit.empty")}
              </Text>
              <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
            </Tap>
          ) : (
            habits.map((item) => (
              <HabitRow
                key={item.id}
                item={item}
                day={day}
                c={c}
                onOpen={() => setPanel({ habit: item.id })}
              />
            ))
          )}
        </View>
      </View>

      <View>
        <Text style={[font("body"), dim, { marginBottom: 8 }]}>{t("diary.more")}</Text>
        <View style={{ backgroundColor: c.surface, borderRadius: 16, overflow: "hidden" }}>
          {(
            [
              [
                "supplements",
                t("supp.title"),
                supplements.length
                  ? t("supp.taken", {
                      taken: supplements.filter((s) => s.taken).length,
                      count: supplements.length,
                    })
                  : t(supplementsOf(docs).length ? "supp.none" : "supp.add"),
                false,
              ],
              [
                "todos",
                t("todo.title"),
                nextTodo
                  ? `${nextTodo.data.title}${nextTodo.data.due ? ` · ${date(nextTodo.data.due)}` : ""}`
                  : t("todo.empty"),
                nextTodo ? isOverdue(nextTodo.data, today) : false,
              ],
              [
                "health",
                t("health.title"),
                healthParts.length ? healthParts.join(" · ") : t("health.empty"),
                false,
              ],
              [
                "digestion",
                t("bowel.title"),
                lastBowel
                  ? `${t("bowel.count", { count: bowels.length, time: hhmm(lastBowel.time) })} · ${t(`bowel.${lastBowel.consistency}`)}`
                  : t("bowel.none"),
                false,
              ],
              ...(settings.urineCheck
                ? ([
                    [
                      "urine",
                      t("urine.title"),
                      lastUrine
                        ? `${hhmm(lastUrine.time) || "–"} · ${t(`urine.${lastUrine.amount}`)}, ${t(`urine.${lastUrine.color}`)}`
                        : t("health.empty"),
                      false,
                    ],
                  ] as const)
                : []),
              ...(showCycle
                ? ([["cycle", t("cycle.title"), cycleLine(t, cycle), false]] as const)
                : []),
              [
                "alcohol",
                t("alcohol.title"),
                alcohol.limitReached && alcohol.weeklyLimit !== undefined
                  ? t("alcohol.tileLimit", {
                      drinks: decimal(alcohol.week.standardDrinks),
                      limit: decimal(alcohol.weeklyLimit),
                    })
                  : t("alcohol.tileSummary", {
                      drinks: decimal(alcohol.week.standardDrinks),
                      free: alcohol.week.alcoholFreeDays,
                    }),
                alcohol.limitReached,
              ],
              [
                "screentime",
                t("screen.title"),
                liveScreen
                  ? liveScreen.breakNeeded
                    ? t("screen.breakDueTitle")
                    : t("screen.tileSession", { clock: formatClock(liveScreen.elapsedSec) })
                  : screenTime.today.minutes > 0
                    ? screenTime.dailyLimit !== undefined
                      ? t("screen.tileGoal", {
                          time: formatScreenTime(screenTime.today.minutes),
                          limit: formatScreenTime(screenTime.dailyLimit),
                        })
                      : formatScreenTime(screenTime.today.minutes)
                    : t("screen.empty"),
                liveScreen?.breakNeeded || screenTime.limitReached,
              ],
              [
                "ears",
                t("ears.title"),
                health.sound?.length
                  ? t("ears.dose", { dose: Math.round(earDose(health) * 100) })
                  : t("ears.none"),
                earDose(health) >= 1,
              ],
              [
                "checkinHistory",
                t("checkin.title"),
                lastCheckin
                  ? t("checkin.last", { date: date(lastCheckin.day) })
                  : t("checkin.none"),
                false,
              ],
            ] as const
          ).map(([target, label, value, alert], idx) => (
            <Tap
              key={target}
              onPress={() => setPanel(target)}
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderTopWidth: idx === 0 ? 0 : 1,
                borderColor: c.line,
              }}
            >
              <Text style={[font("body"), ink, { fontWeight: "500" }]}>{label}</Text>
              <Text
                numberOfLines={1}
                style={[
                  font("body"),
                  alert ? { color: colors.danger } : dim,
                  { flex: 1, textAlign: "right" },
                ]}
              >
                {value}
              </Text>
              <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
            </Tap>
          ))}
        </View>
      </View>
    </ScrollView>
  );
});

const HealthTab = memo(function HealthTab({
  day,
  top,
  bottom,
  c,
  setDay,
  setPanel,
  swipe,
  unread,
  onAskCoach,
}: DatedProps & { onAskCoach?: ((prompt: string) => void) | undefined }) {
  const {
    docs,
    today,
    settings,
    health,
    lastBlood,
    flagged,
    dueBlood,
    illness,
    sleepTip: dailySleepTip,
    week: { days },
  } = useDay(day);
  const weather = useSyncExternalStore(weatherCache.subscribe, weatherCache.get);
  const challenges = challengesOn(docs, day);
  const todayWeather = day === today && weather?.day === today ? weather : undefined;
  const todayWeatherCue = todayWeather ? weatherCue(todayWeather) : undefined;
  const { units } = settings;
  const illnessAdvice = illnessAdviceText(t, illness);
  const insights = healthInsights(t, language, docs, day);
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const page = {
    paddingTop: top + 24,
    paddingBottom: bottom + 32,
    paddingHorizontal: 16,
    gap: 24,
  };
  const header = (
    <DayHeader
      day={day}
      today={today}
      days={days}
      unread={unread}
      c={c}
      setDay={setDay}
      setPanel={setPanel}
    />
  );
  return (
    <ScrollView contentContainerStyle={page} {...swipe.panHandlers}>
      {header}
      <View
        style={{
          backgroundColor: c.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.line,
          padding: 16,
          gap: 12,
        }}
      >
        <Tap
          onPress={() => setPanel("health")}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
            <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
              {t("insight.sleep")}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Text style={[font("caption"), dim, { fontWeight: "500" }]}>{t("sleep.log")}</Text>
            <Icon c={c.dim} d="M9 6l6 6-6 6" size={14} />
          </View>
        </Tap>
        {health.sleepScore !== undefined || health.sleepHours !== undefined ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 20 }}>
            {health.sleepScore !== undefined && (
              <View>
                <Text style={[font("caption"), dim]}>{t("sleep.scoreLabel")}</Text>
                <Text style={[font("number"), ink, { fontWeight: "700" }]}>
                  {health.sleepScore}
                  <Text style={[font("body"), dim, { fontWeight: "400" }]}> / 100</Text>
                </Text>
              </View>
            )}
            {health.sleepHours !== undefined && (
              <View>
                <Text style={[font("caption"), dim]}>{t("health.sleep")}</Text>
                <Text style={[font("title"), ink, { fontWeight: "600" }]}>
                  {formatSleepHours(health.sleepHours)}
                </Text>
              </View>
            )}
            {(health.bed || health.wake) && (
              <Text style={[font("caption"), dim]}>
                {[health.bed, health.wake].filter(Boolean).join(" – ")}
              </Text>
            )}
          </View>
        ) : (
          <Text style={[font("body"), dim]}>{t("sleep.empty")}</Text>
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            label={t("sleep.log")}
            kind="secondary"
            c={c}
            onPress={() => setPanel("health")}
          />
          {onAskCoach && (health.sleepScore !== undefined || health.sleepHours !== undefined) && (
            <Button
              label={t("sleep.explainAi")}
              c={c}
              onPress={() => {
                const parts = [
                  health.sleepScore !== undefined ? `${health.sleepScore}/100` : undefined,
                  health.sleepHours !== undefined ? formatSleepHours(health.sleepHours) : undefined,
                ]
                  .filter(Boolean)
                  .join(", ");
                onAskCoach(t("sleep.explainPrompt", { day: longDate(day), summary: parts }));
              }}
            />
          )}
        </View>
      </View>
      {illnessAdvice && (
        <Tap
          onPress={() => setPanel("health")}
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), dim]}>
            {t(illness.phase === "sick" ? "sick.bannerSick" : "sick.bannerRecovery")}
          </Text>
          <Text style={[font("body"), ink]}>{illnessAdvice}</Text>
        </Tap>
      )}
      {dailySleepTip && (
        <Tap
          onPress={() => setPanel("health")}
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), dim]}>{t("sleep.tipTitle")}</Text>
          <Text style={[font("body"), ink]}>{sleepTipText(t, dailySleepTip)}</Text>
        </Tap>
      )}
      {todayWeather && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), dim]}>
            {t("weather.title")} · {placeName(t, todayWeather.location)}
          </Text>
          <Text style={[font("body"), ink, { fontWeight: "500" }]}>
            {weatherSummaryLine(t, language, units, todayWeather)}
          </Text>
          {todayWeatherCue ? (
            <Text style={[font("body"), dim]}>{weatherCueText(t, todayWeatherCue)}</Text>
          ) : null}
        </View>
      )}
      {dueBlood && dueBlood.data.nextCheck && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
          }}
        >
          <Text accessibilityRole="header" style={[font("body"), ink, { fontWeight: "600" }]}>
            {t("blood.dueTitle")}
          </Text>
          <Text style={[font("caption"), dim]}>
            {t("blood.dueOn", { date: longDate(dueBlood.data.nextCheck) })}
          </Text>
          {dueBlood.data.advice && (
            <Text style={[font("body"), ink, { marginTop: 8 }]}>{dueBlood.data.advice}</Text>
          )}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "flex-end",
              gap: 12,
              marginTop: 16,
            }}
          >
            <Button
              label={t("blood.openTest")}
              kind="secondary"
              c={c}
              onPress={() => setPanel({ blood: dueBlood.id })}
            />
            <Button
              label={`+ ${t("blood.new")}`}
              c={c}
              onPress={() =>
                setPanel({
                  blood: `blood:${newId()}`,
                  draft: { kind: "blood", day, results: [] },
                })
              }
            />
          </View>
        </View>
      )}

      {insights.cards.map((card) => (
        <View
          key={card.title}
          style={{ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: c.line, gap: 4 }}
        >
          <Text style={[font("caption"), dim]}>{card.title}</Text>
          <Text style={[font("body"), ink]}>{card.text}</Text>
        </View>
      ))}
      {(insights.trends.length > 0 || insights.goal) && (
        <View>
          <Text style={[font("body"), dim, { marginBottom: 4 }]}>{t("insight.trends")}</Text>
          {[...insights.trends, ...(insights.goal ? [insights.goal] : [])].map((row) => (
            <Tap
              key={row.title}
              onPress={() => row.panel && setPanel(row.panel)}
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                borderBottomWidth: 1,
                borderColor: c.line,
              }}
            >
              <Text numberOfLines={1} style={[font("body"), ink, { flexShrink: 1 }]}>
                {row.title}
              </Text>
              <Text style={[font("body"), dim]}>{row.text}</Text>
            </Tap>
          ))}
        </View>
      )}
      <Tap onPress={() => setPanel("blood")}>
        <TileTitle c={c}>{t("blood.title")}</TileTitle>
        <Text numberOfLines={1} style={[font("body"), ink]}>
          {lastBlood
            ? `${t("blood.last", { date: date(lastBlood.data.day) })}${flagged ? ` · ${t("blood.flagged", { count: flagged })}` : ""}`
            : t("health.empty")}
        </Text>
      </Tap>
      {challenges.length > 0 && (
        <Tap onPress={() => setPanel("challenges")}>
          <TileTitle c={c}>{t("challenge.title")}</TileTitle>
          <Text numberOfLines={1} style={[font("body"), ink]}>
            {challengeLine(t, challenges)}
          </Text>
        </Tap>
      )}
    </ScrollView>
  );
});

const CoachTab = memo(function CoachTab({
  top,
  bottom,
  c,
  signedIn,
  serverAi,
  openTab,
  typing,
}: TabProps & {
  signedIn: boolean;
  serverAi: ServerAiInfo;
  openTab: (tab: Tab) => void;
  typing: boolean;
}) {
  const docs = useDocs();
  const settings = settingsOf(docs);
  const aiSettings = useSyncExternalStore(aiConfig.subscribe, aiConfig.get);
  const currentAi = activeAi(aiSettings, serverAi);
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const page = {
    paddingTop: top + 24,
    paddingBottom: bottom + 32,
    paddingHorizontal: 16,
    gap: 24,
  };
  const title = [font("number"), ink, { fontWeight: "700" as const, letterSpacing: -0.9 }];
  return (
    <View style={{ flex: 1 }}>
      {currentAi.ready ? (
        <Coach
          coach={coaching}
          docs={docs}
          settings={settings}
          signedIn={signedIn}
          active={currentAi}
          serverInfo={serverAi}
          config={aiSettings}
          onConfig={aiConfig.set}
          top={top + 24}
          bottom={Platform.OS === "ios" || !typing ? bottom : 0}
          c={c}
          onProfile={() => openTab("settings")}
        />
      ) : (
        <View style={[page, { flex: 1 }]}>
          <Text style={title}>{t("tab.coach")}</Text>
          <Text style={[font("body"), dim]}>{t("ai.statusNone")}</Text>
          <View style={{ flexDirection: "row" }}>
            <Button label={t("coach.configureModel")} c={c} onPress={() => openTab("settings")} />
          </View>
        </View>
      )}
    </View>
  );
});

function NudgeSettings({
  nudges,
  c,
  onChange,
}: {
  nudges: Nudges;
  c: Palette;
  onChange: (next: Nudges) => void;
}) {
  const put = (patch: Partial<Nudges>) => onChange({ ...nudges, ...patch });
  const caption = [font("caption"), { color: c.dim }];
  return (
    <View style={{ marginTop: 32, gap: 12 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("nudge.title")}</Text>
      <Text style={caption}>{t("nudge.hint")}</Text>
      <View style={{ flexDirection: "row" }}>
        <Chip
          label={t("nudge.on")}
          pressed={!nudges.off}
          c={c}
          onPress={() => put({ off: nudges.off ? undefined : true })}
        />
      </View>
      {!nudges.off && (
        <>
          <Text style={caption}>{t("nudge.tone")}</Text>
          <Segmented
            options={nudgeTones}
            value={nudges.tone ?? nudgeDefaults.tone}
            label={(tone) => t(`nudge.tone.${tone}`)}
            onPick={(tone) => put({ tone })}
            c={c}
          />
          <Text style={caption}>{t("nudge.when")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {nudgeTriggers.map((trigger) => {
              const on = !nudges.muted?.includes(trigger);
              return (
                <Chip
                  key={trigger}
                  label={t(`nudge.trigger.${trigger}`)}
                  pressed={on}
                  c={c}
                  onPress={() =>
                    put({
                      muted: on
                        ? [...(nudges.muted ?? []), trigger]
                        : nudges.muted?.filter((x) => x !== trigger),
                    })
                  }
                />
              );
            })}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <TextField
              label={t("nudge.quietFrom")}
              time
              value={nudges.quietFrom ?? nudgeDefaults.quietFrom}
              parse={parseClock}
              c={c}
              onChange={(quietFrom) => put({ quietFrom })}
            />
            <TextField
              label={t("nudge.quietTo")}
              time
              value={nudges.quietTo ?? nudgeDefaults.quietTo}
              parse={parseClock}
              c={c}
              onChange={(quietTo) => put({ quietTo })}
            />
          </View>
          <Text style={caption}>{t("nudge.cap")}</Text>
          <Segmented
            options={[1, 2, 3, 4, 5]}
            value={nudges.cap ?? nudgeDefaults.cap}
            cols={5}
            label={String}
            onPick={(cap) => put({ cap })}
            c={c}
          />
          {Platform.OS === "ios" && (
            <>
              <Text style={caption}>{t("nudge.announce")}</Text>
              <Button
                label={t("nudge.openSettings")}
                kind="secondary"
                c={c}
                onPress={() => void Linking.openSettings()}
              />
            </>
          )}
        </>
      )}
    </View>
  );
}

const SettingsTab = memo(function SettingsTab({
  top,
  bottom,
  c,
  setPanel,
  signedIn,
  serverAi,
}: TabProps & { signedIn: boolean; serverAi: ServerAiInfo }) {
  const docs = useDocs();
  const today = dayOf(useNow());
  const settings = settingsOf(docs);
  const { units } = settings;
  const aiSettings = useSyncExternalStore(aiConfig.subscribe, aiConfig.get);
  const weather = useSyncExternalStore(weatherCache.subscribe, weatherCache.get);
  const nameOf = (meal: string) => mealName(t, settings, meal);
  const shownMeals = settings.meals.filter((m) => !m.removed);
  const save = (patch: Partial<Settings>) => void store.put({ ...settings, ...patch }, settingsId);
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const page = {
    paddingTop: top + 24,
    paddingBottom: bottom + 32,
    paddingHorizontal: 16,
    gap: 24,
  };
  const [group, setGroup] = useState<string | null>(null);
  const [waveFrom, setWaveFrom] = useState<Box | null>(null);
  const motion = useMotionFull();
  const workoutFinale = workoutFinaleOf(settings);
  const toggleGroup = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setGroup((cur) => (cur === id ? null : id));
  };
  const title = [font("number"), ink, { fontWeight: "700" as const, letterSpacing: -0.9 }];
  return (
    <ScrollView
      contentContainerStyle={[page, { gap: 12 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <View style={{ marginBottom: 4 }}>
        <Text style={title}>{t("settings.title")}</Text>
        <Text style={[font("caption"), dim, { marginTop: 4 }]}>{t("autosave")}</Text>
      </View>
      {configured && <Account account={configured} today={today} c={c} />}
      <Tap
        onPress={() => setPanel("profile")}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderRadius: 16,
          backgroundColor: c.surface,
          paddingHorizontal: 16,
          paddingVertical: 16,
          minHeight: 56,
        }}
      >
        <Text style={[font("body"), ink, { flex: 1, fontWeight: "600" }]}>
          {t("profile.title")}
        </Text>
        <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
      </Tap>
      <SettingsGroup
        title={t("settings.group.appearance")}
        hint={`${t(`theme.${settings.theme}`)} · ${t(`language.${chosen}`)}`}
        open={group === "appearance"}
        onToggle={() => toggleGroup("appearance")}
        c={c}
      >
        <Text style={[font("body"), dim, { marginBottom: 12 }]}>{t("language.title")}</Text>
        <Segmented
          options={["auto" as const, ...languages]}
          value={chosen}
          label={(l) => t(`language.${l}`)}
          onPick={(l) => {
            SecureStore.setItem("language", l);
            void reloadAppAsync();
          }}
          c={c}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 12 }]}>
          {t("theme.title")}
        </Text>
        <Segmented
          options={themes}
          value={settings.theme}
          label={(theme) => t(`theme.${theme}`)}
          onPick={(theme) => save({ theme })}
          c={c}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 12 }]}>
          {t("accent.title")}
        </Text>
        <Accent color={settings.accent} onPick={(accent) => save({ accent })} c={c} />
      </SettingsGroup>
      <SettingsGroup
        title={t("settings.group.tracking")}
        hint={`${shownMeals.length} ${t("meals.title")} · ${units.weight} · ${units.height}`}
        open={group === "tracking"}
        onToggle={() => toggleGroup("tracking")}
        c={c}
      >
        <Text style={[font("body"), dim, { marginBottom: 4 }]}>{t("meals.title")}</Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("meals.hint")}</Text>
        <View style={{ gap: 8 }}>
          {shownMeals.map(({ id }, i) => (
            <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <TextInput
                accessibilityLabel={t("meals.name")}
                defaultValue={nameOf(id)}
                onChangeText={(name) => save({ meals: patchMeal(settings.meals, id, { name }) })}
                style={[fieldStyle(c), { flex: 1 }]}
              />
              {(
                [
                  ["meals.up", "M6 15l6-6 6 6", i - 1, i === 0],
                  ["meals.down", "M6 9l6 6 6-6", i + 1, i === shownMeals.length - 1],
                ] as const
              ).map(([label, d, to, disabled]) => (
                <Tap
                  key={label}
                  accessibilityLabel={t(label, { meal: nameOf(id) })}
                  disabled={disabled}
                  onPress={() => save({ meals: moveMeal(settings.meals, i, to) })}
                  style={{ padding: 10, opacity: disabled ? 0.3 : 1 }}
                >
                  <Icon d={d} c={c.dim} />
                </Tap>
              ))}
              <Tap
                accessibilityLabel={t("meals.remove", { meal: nameOf(id) })}
                disabled={shownMeals.length === 1}
                onPress={() =>
                  undo.change(
                    { id: settingsId, data: settings },
                    { ...settings, meals: patchMeal(settings.meals, id, { removed: true }) },
                  )
                }
                style={{ padding: 10, opacity: shownMeals.length === 1 ? 0.3 : 1 }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
              </Tap>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          <Button
            label={`+ ${t("meals.add")}`}
            kind="secondary"
            c={c}
            onPress={() => save({ meals: [...settings.meals, { id: newId() }] })}
          />
          {settings.meals
            .filter((m) => m.removed)
            .map(({ id }) => (
              <Button
                key={id}
                label={t("meals.restore", { meal: nameOf(id) })}
                kind="secondary"
                c={c}
                onPress={() => save({ meals: patchMeal(settings.meals, id, { removed: false }) })}
              />
            ))}
        </View>
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("nutrients.title")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("nutrients.hint")}</Text>
        <Button
          label={t("nutrients.chosen", {
            count: settings.nutrients.length,
            total: extras.length,
          })}
          kind="secondary"
          c={c}
          onPress={() => setPanel("nutrients")}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("urine.title")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("urine.hint")}</Text>
        <Segmented
          options={[false, true]}
          value={settings.urineCheck}
          label={(on) => t(on ? "urine.on" : "urine.off")}
          onPick={(urineCheck) => save({ urineCheck })}
          c={c}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("checkin.title")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("checkin.dayHint")}</Text>
        <Segmented
          options={weekdays}
          value={settings.checkinDay}
          label={weekdayOf}
          onPick={(checkinDay) => save({ checkinDay })}
          c={c}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 12 }]}>
          {t("units.title")}
        </Text>
        <View style={{ gap: 8 }}>
          <Segmented
            options={[metric, imperial]}
            value={systemOf(units)}
            label={(system) => `${system.weight} · ${system.height}`}
            onPick={(system) => save({ units: system })}
            c={c}
          />
          {dimensions.map((d) => (
            <View key={d} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Text style={[font("body"), ink, { flex: 1 }]}>{t(`units.${d}`)}</Text>
              <View style={{ width: 176 }}>
                <Segmented
                  options={unitChoices[d]}
                  value={units[d]}
                  label={(unit) => unit}
                  onPick={(unit) => save({ units: { ...units, [d]: unit } })}
                  c={c}
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("workout.finale")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>
          {t(
            workoutFinale === "fight"
              ? "workout.finaleWebOnly"
              : !motion
                ? "workout.finaleStill"
                : "workout.finaleSub",
          )}
        </Text>
        <Loose inside style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Segmented
              options={workoutFinales}
              value={workoutFinale}
              label={(v) => t(`workout.finale.${v}`)}
              onPick={(next) => save({ workoutFinale: next })}
              c={c}
            />
          </View>
          {workoutFinale === "wave" && motion && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel={t("workout.finaleWatch")}
              onPress={(event) => setWaveFrom(pressedBox(event))}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: c.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon c={c.ink} d="M8 5.5v13l11-6.5-11-6.5Z" size={18} />
            </Tap>
          )}
        </Loose>
        <WaveModal from={waveFrom} onCalm={() => setWaveFrom(null)} />
      </SettingsGroup>
      <SettingsGroup
        title={t("settings.group.ai")}
        hint={`${t("ai.title")} · ${t("weather.title")}`}
        open={group === "ai"}
        onToggle={() => toggleGroup("ai")}
        c={c}
      >
        <AiSettings
          config={aiSettings}
          serverInfo={serverAi}
          signedIn={signedIn}
          c={c}
          onChange={aiConfig.set}
        />
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("journal.coach")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("journal.coachHint")}</Text>
        <Segmented
          options={[false, true]}
          value={settings.journalCoach !== false}
          label={(on) => t(on ? "urine.on" : "urine.off")}
          onPick={(on) => save({ journalCoach: on ? undefined : false })}
          c={c}
        />
        <WeatherSettings
          location={settings.weatherLocation}
          weather={weather}
          units={units}
          c={c}
          onPick={(weatherLocation) => save({ weatherLocation })}
        />
        <NudgeSettings
          nudges={settings.nudges ?? {}}
          c={c}
          onChange={(nudges) => save({ nudges })}
        />
      </SettingsGroup>
      <SettingsGroup
        title={t("settings.group.data")}
        hint={`${t("wrapped.open", { year: today.slice(0, 4) })} · ${t("data.title")}`}
        open={group === "data"}
        onToggle={() => toggleGroup("data")}
        c={c}
      >
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={t("wrapped.open", { year: today.slice(0, 4) })}
            kind="secondary"
            c={c}
            onPress={() => setPanel("wrapped")}
          />
        </View>
        <Text style={[font("body"), dim, { marginTop: 24, marginBottom: 4 }]}>
          {t("summary.title")}
        </Text>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("summary.shareHint")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {(["Markdown", "JSON"] as const).map((format) => (
            <Button
              key={format}
              label={format}
              kind="secondary"
              c={c}
              onPress={() => {
                const data = summary(store.docs(), today, new Date(), weatherCache.get());
                void Share.share({
                  message:
                    format === "JSON" ? JSON.stringify(data, null, 2) : summaryMarkdown(data),
                });
              }}
            />
          ))}
        </View>
        <TrackerSettings settings={settings} today={today} c={c} />
        <Backup docs={docs} today={today} c={c} />
      </SettingsGroup>
      <SettingsGroup
        title={t("settings.group.support")}
        hint={t("bug.title")}
        open={group === "support"}
        onToggle={() => toggleGroup("support")}
        c={c}
      >
        <BugReport c={c} />
        <AppVersion c={c} />
      </SettingsGroup>
    </ScrollView>
  );
});

const WorkoutTab = memo(function WorkoutTab({ top, bottom, c, setPanel }: TabProps) {
  const docs = useDocs();
  const today = dayOf(useNow());
  const activeWorkout = useSyncExternalStore(workoutDraft.subscribe, workoutDraft.get);
  const { units } = settingsOf(docs);
  return (
    <WorkoutScreen
      docs={docs}
      today={today}
      draft={activeWorkout}
      units={units}
      language={language}
      t={t}
      c={c}
      topInset={top}
      bottomInset={bottom}
      onOpenLibrary={() => setPanel("exerciseLibrary")}
      onOpenProgress={() => setPanel("workoutProgress")}
      onOpenTools={() => setPanel("workoutTools")}
      onPickExercise={() => setPanel("exercisePicker")}
      onOpenWorkout={(id) => setPanel({ workout: id })}
      onLogActivity={() => setPanel({ activity: undefined })}
      onEditTemplate={(id) => setPanel({ template: id })}
      onEditPlan={(id) => setPanel({ plan: id })}
      onImportTrainio={async () => {
        const chosenDoc = await getDocumentAsync({
          type: "application/json",
          copyToCacheDirectory: false,
        });
        if (chosenDoc.canceled) return undefined;
        let text: string;
        try {
          text = await new File(chosenDoc.assets[0].uri).text();
        } catch {
          return { text: t("data.failed"), failed: true as const };
        }
        try {
          const res = await importTrainioBackup(store, text, language);
          return {
            text:
              res.total > 0
                ? t("data.trainioImported", {
                    workouts: res.workouts,
                    templates: res.templates,
                    plans: res.plans,
                  })
                : t("data.trainioNone"),
          };
        } catch {
          return { text: t("data.invalid"), failed: true as const };
        }
      }}
    />
  );
});

function Sheets({
  panel,
  setPanel,
  day,
  setDay,
  c,
  signedIn,
  serverAi,
  openTab,
}: {
  panel: Panel;
  setPanel: (panel: Panel) => void;
  day: string;
  setDay: SetDay;
  c: Palette;
  signedIn: boolean;
  serverAi: ServerAiInfo;
  openTab: (tab: Tab) => void;
}) {
  const {
    docs,
    today,
    settings,
    foods,
    eaten,
    planned,
    health,
    sleepTip: dailySleepTip,
    reminderAt,
    goals,
    profile,
    week: { average },
    due,
  } = useDay(day);
  const { units } = settings;
  const [onboarding, setOnboarding] = useState(false);
  const aiSettings = useSyncExternalStore(aiConfig.subscribe, aiConfig.get);
  const [crash, setCrash] = useState(() => SecureStore.getItem(crashKey) ?? undefined);
  const dismissCrash = () => {
    void SecureStore.deleteItemAsync(crashKey);
    setCrash(undefined);
  };
  const currentAi = activeAi(aiSettings, serverAi);
  useEffect(() => {
    void store.ready.then(() => setOnboarding(needsOnboarding(store.docs())));
  }, []);
  const inMeal = (meal: string) => foods.filter((doc) => doc.data.meal === meal);
  const nameOf = (meal: string) => mealName(t, settings, meal);
  const { meal: open, blood: bloodDoc, supplement, habit } = panelDocs(docs, panel);
  const marker = panel && typeof panel === "object" && "marker" in panel ? panel : undefined;
  const details = panel && typeof panel === "object" && "details" in panel ? panel : undefined;
  const friendPanel = panel && typeof panel === "object" && "friend" in panel ? panel : undefined;
  const close = () => setPanel(null);
  const titleOf = (p: MealPanel) => mealTitle(t, settings, p);
  const save = (patch: Partial<Settings>) => void store.put({ ...settings, ...patch }, settingsId);
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  return (
    <>
      <Sheet
        open={panel === "wrapped"}
        title={t("wrapped.title", { year: today.slice(0, 4) })}
        c={c}
        onClose={close}
      >
        <Wrapped docs={docs} today={today} units={units} c={c} />
      </Sheet>
      <Sheet open={!!crash} title={t("crash.title")} c={c} onClose={dismissCrash}>
        <View style={{ gap: 12 }}>
          <Text style={[font("body"), dim]}>{t("crash.hint")}</Text>
          <Text
            selectable
            style={[
              font("caption"),
              ink,
              { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
            ]}
          >
            {crash}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Button
              label={t("crash.report")}
              kind="primary"
              c={c}
              onPress={() => {
                void Linking.openURL(issueUrl({ description: "", crash, device: device() }));
                dismissCrash();
              }}
            />
            <Button label={t("crash.dismiss")} kind="secondary" c={c} onPress={dismissCrash} />
          </View>
        </View>
      </Sheet>
      <Sheet open={panel === "calendar"} title={t("day.calendar")} c={c} onClose={close}>
        <Text style={[font("body"), dim, { marginBottom: 16 }]}>
          {t("week.title", { energy: unitText(language, units, "energy", average) })}
        </Text>
        <Calendar
          docs={docs}
          day={day}
          today={today}
          c={c}
          onPick={(d) => {
            setDay(d);
            close();
          }}
        />
      </Sheet>
      {configured && (
        <Sheet open={panel === "friends"} title={t("friends.title")} c={c} onClose={close}>
          {signedIn ? (
            <FriendList
              account={configured}
              today={today}
              units={units}
              c={c}
              onOpen={({ id, name }, on) => setPanel({ friend: id, name, ...(on && { day: on }) })}
              onSettings={() => setPanel("profile")}
            />
          ) : (
            <View style={{ gap: 16 }}>
              <Text style={[font("body"), dim]}>{t("friends.signedOut")}</Text>
              <Button
                label={t("friends.signIn")}
                c={c}
                onPress={() => {
                  close();
                  openTab("settings");
                }}
              />
            </View>
          )}
        </Sheet>
      )}
      {configured && (
        <Sheet
          open={!!friendPanel}
          title={friendPanel?.name ?? ""}
          back={t("friends.title")}
          onBack={() => setPanel("friends")}
          c={c}
          onClose={close}
        >
          {friendPanel && (
            <FriendDayView
              key={`${friendPanel.friend}:${friendPanel.day ?? ""}`}
              account={configured}
              friend={{ id: friendPanel.friend, name: friendPanel.name }}
              today={today}
              start={friendPanel.day ?? today}
              units={units}
              c={c}
            />
          )}
        </Sheet>
      )}
      <Sheet
        open={panel === "profile"}
        title={t("profile.title")}
        autosave
        full
        c={c}
        onClose={close}
      >
        {configured && signedIn && <FriendSettings account={configured} c={c} />}
        <Goals
          key={Object.values(units).join()}
          docs={docs}
          day={day}
          units={units}
          c={c}
          onWeight={() => setPanel("weight")}
        />
        <View style={{ gap: 24, marginTop: 32 }}>
          <Text style={[font("body"), dim]}>{t("profile.about")}</Text>
          {(["diet", "eating", "health"] as const).map((part) => (
            <About key={part} profile={profile} part={part} c={c} />
          ))}
        </View>
        <Notes docs={docs} day={today} c={c} />
        <MemorySection docs={docs} c={c} />
      </Sheet>
      <Sheet open={panel === "nutrients"} title={t("nutrients.pick")} full c={c} onClose={close}>
        <Text style={[font("caption"), dim, { marginBottom: 12 }]}>{t("nutrients.hint")}</Text>
        {extras.map((n) => (
          <Tap
            key={n}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: settings.nutrients.includes(n) }}
            onPress={() => save({ nutrients: toggleNutrient(settings, n) })}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderColor: c.line,
            }}
          >
            <Text numberOfLines={1} style={[font("body"), ink, { flex: 1 }]}>
              {t(`nutrient.${n}`)}
            </Text>
            {settings.nutrients.includes(n) && <Icon c={c.accent} d="M5 12l5 5L20 7" />}
          </Tap>
        ))}
      </Sheet>
      <Sheet
        open={!!details}
        title={t("details.title")}
        full
        back={weekday(day)}
        action={
          details && {
            label: `+ ${t("meal.add", { meal: nameOf(details.details) })}`,
            onPress: () => setPanel({ meal: details.details, step: "add" }),
          }
        }
        c={c}
        onClose={close}
      >
        {details && (
          <DayDetails
            foods={foods}
            eaten={eaten}
            goals={goals}
            settings={settings}
            meal={details.details}
            c={c}
            onMeal={(meal) => setPanel({ details: meal })}
          />
        )}
      </Sheet>
      <Sheet
        open={panel === "weight"}
        title={t("weight.title")}
        autosave
        full
        c={c}
        onClose={close}
      >
        <Weight key={units.weight} docs={docs} start={day} units={units} c={c} />
      </Sheet>
      <Sheet open={panel === "journal"} title={t("journal.title")} full c={c} onClose={close}>
        <Journal docs={docs} day={day} today={today} c={c} setDay={setDay} onOpen={setPanel} />
      </Sheet>
      <Sheet open={panel === "water"} title={t("water.title")} c={c} onClose={close}>
        <Water docs={docs} day={day} settings={settings} c={c} />
      </Sheet>
      <Sheet open={panel === "digestion"} title={t("bowel.title")} c={c} onClose={close}>
        <Digestion docs={docs} day={day} c={c} />
      </Sheet>
      <Sheet open={panel === "urine"} title={t("urine.title")} c={c} onClose={close}>
        <Urine docs={docs} day={day} c={c} />
      </Sheet>
      <Sheet open={panel === "health"} title={t("health.title")} autosave c={c} onClose={close}>
        <HealthForm key={day} health={health} units={units} tip={dailySleepTip} c={c} />
      </Sheet>
      <Sheet open={panel === "challenges"} title={t("challenge.title")} c={c} onClose={close}>
        <Challenges docs={docs} day={day} c={c} />
      </Sheet>
      <Sheet open={panel === "habits"} title={t("habit.title")} c={c} onClose={close}>
        <Habits
          docs={docs}
          day={day}
          c={c}
          onOpen={(id, draft) => setPanel({ habit: id, ...(draft && { draft }) })}
        />
      </Sheet>
      <Sheet
        open={!!habit}
        title={habit?.data.name ?? ""}
        autosave
        full
        c={c}
        onClose={() => setPanel("habits")}
      >
        {habit && (
          <HabitForm
            key={habit.id}
            doc={habit}
            docs={docs}
            day={day}
            c={c}
            onDeleted={() => setPanel("habits")}
          />
        )}
      </Sheet>
      <Sheet open={panel === "ears"} title={t("ears.title")} c={c} onClose={close}>
        <Ears docs={docs} day={day} units={units} c={c} />
      </Sheet>
      <Sheet open={panel === "screentime"} title={t("screen.title")} c={c} full onClose={close}>
        <ScreenTimeSheet
          docs={docs}
          day={day}
          today={today}
          units={units}
          dailyLimit={settings.dailyScreenLimit}
          c={c}
          onLimit={(dailyScreenLimit) => save({ dailyScreenLimit })}
        />
      </Sheet>
      <Sheet open={panel === "todos"} title={t("todo.title")} c={c} full onClose={close}>
        <TodosSheet docs={docs} day={day} today={today} c={c} />
      </Sheet>
      <Sheet open={panel === "cycle"} title={t("cycle.title")} c={c} onClose={close}>
        <Cycle
          docs={docs}
          day={day}
          coach={!!settings.cycleCoach}
          c={c}
          onCoach={(cycleCoach) => save({ cycleCoach })}
        />
      </Sheet>
      <Sheet open={panel === "alcohol"} title={t("alcohol.title")} c={c} onClose={close}>
        <Alcohol
          docs={docs}
          day={day}
          today={today}
          units={units}
          weeklyLimit={settings.weeklyDrinkLimit}
          c={c}
          onLimit={(weeklyDrinkLimit) => save({ weeklyDrinkLimit })}
        />
      </Sheet>
      <Sheet open={panel === "blood"} title={t("blood.title")} c={c} onClose={close}>
        <BloodTests
          docs={docs}
          day={day}
          c={c}
          onOpen={(blood, draft) => setPanel({ blood, ...(draft && { draft }) })}
          onImport={() => setPanel("bloodImport")}
        />
      </Sheet>
      <Sheet
        open={panel === "bloodImport"}
        title={t("blood.importTitle")}
        full
        c={c}
        onClose={() => setPanel("blood")}
      >
        {panel === "bloodImport" && (
          <BloodImport
            day={day}
            canUseAi={currentAi.ready && (currentAi.kind === "custom" || signedIn)}
            c={c}
            onCancel={() => setPanel("blood")}
            onSaved={(blood) => setPanel({ blood })}
          />
        )}
      </Sheet>
      <Sheet
        open={!!bloodDoc}
        title={t("blood.test")}
        autosave
        full
        c={c}
        onClose={() => setPanel("blood")}
      >
        {bloodDoc && (
          <BloodForm
            key={bloodDoc.id}
            docs={docs}
            doc={bloodDoc}
            today={today}
            units={units}
            c={c}
            onMarker={(id) => setPanel({ marker: id, test: bloodDoc.id })}
            onImport={() => {
              if (!bloodDoc.data.results.length && !bloodDoc.data.lab && !bloodDoc.data.advice) {
                void store.remove(bloodDoc);
              }
              setPanel("bloodImport");
            }}
            onDeleted={() => setPanel("blood")}
          />
        )}
      </Sheet>
      <Sheet
        open={!!marker}
        title={marker ? markerName(language, marker.marker) : ""}
        c={c}
        onClose={() => setPanel(marker ? { blood: marker.test } : "blood")}
      >
        {marker && <MarkerHistory docs={docs} marker={marker.marker} c={c} />}
      </Sheet>
      <Sheet open={panel === "supplements"} title={t("supp.title")} c={c} onClose={close}>
        <Supplements
          docs={docs}
          day={day}
          today={today}
          reminderAt={reminderAt}
          c={c}
          onReminderAt={(next) => save({ supplementReminderAt: next ?? "" })}
          onOpen={(id, draft) => setPanel({ supplement: id, ...(draft && { draft }) })}
        />
      </Sheet>
      <Sheet
        open={!!supplement}
        title={supplement?.data.name ?? ""}
        autosave
        full
        c={c}
        onClose={() => setPanel("supplements")}
      >
        {supplement && (
          <SupplementForm
            key={supplement.id}
            doc={supplement}
            day={day}
            units={units}
            c={c}
            onDeleted={() => setPanel("supplements")}
          />
        )}
      </Sheet>
      <Sheet
        open={panel === "checkin"}
        title={t("checkin.title")}
        autosave
        full
        c={c}
        onClose={close}
      >
        <CheckInForm key={due} docs={docs} checkin={checkinOn(docs, due)} c={c} onDone={close} />
      </Sheet>
      <Sheet
        open={panel === "checkinHistory"}
        title={t("checkin.history")}
        full
        c={c}
        onClose={close}
      >
        <View style={{ flexDirection: "row", marginBottom: 24 }}>
          <Button
            label={t("checkin.now")}
            kind="secondary"
            c={c}
            onPress={() => setPanel("checkin")}
          />
        </View>
        <CheckInHistory docs={docs} c={c} />
      </Sheet>
      <Sheet
        open={open?.step === "list"}
        title={open ? nameOf(open.meal) : ""}
        full
        back={weekday(day)}
        action={
          open && {
            label: `+ ${t("meal.add", { meal: nameOf(open.meal) })}`,
            onPress: () => setPanel({ meal: open.meal, step: "add", back: open }),
          }
        }
        c={c}
        onClose={close}
      >
        {open && inMeal(open.meal).length ? (
          <Entries
            docs={inMeal(open.meal)}
            units={units}
            planned={planned}
            c={c}
            onPick={(entry) =>
              setPanel({
                meal: entry.data.meal,
                step: "amount",
                food: entry.data.food,
                entry,
                back: open,
              })
            }
          />
        ) : (
          <Text style={[font("body"), dim]}>{t("meal.empty")}</Text>
        )}
      </Sheet>
      <Sheet
        open={!!open && open.step !== "list"}
        title={open ? titleOf(open) : ""}
        full
        fill={open?.step === "add" || open?.step === "amount"}
        back={open?.back ? titleOf(open.back) : weekday(day)}
        onBack={() => setPanel(open?.back ?? null)}
        c={c}
        onClose={close}
      >
        {open?.step === "add" && (
          <AddFood
            docs={docs}
            units={units}
            title={titleOf(open)}
            meal={open.meal}
            day={day}
            query={open.query ?? ""}
            c={c}
            onDone={() => setPanel(open.back ?? null)}
            onPick={(food, query) =>
              setPanel({ meal: open.meal, step: "amount", food, back: { ...open, query } })
            }
            onNew={(name) =>
              setPanel({ meal: open.meal, step: "new", name, back: { ...open, query: name } })
            }
            onDescribe={(sentence) =>
              setPanel({
                meal: open.meal,
                step: "describe",
                sentence,
                back: { ...open, query: sentence },
              })
            }
            onRecipe={(name) =>
              setPanel({
                meal: open.meal,
                step: "recipe",
                id: `recipe:${newId()}`,
                draft: { kind: "recipe", name: name || t("recipe.new"), items: [], servings: 1 },
                back: { ...open, query: name },
              })
            }
          />
        )}
        {open?.step === "describe" && (
          <DescribeMeal
            sentence={open.sentence}
            day={day}
            meal={open.meal}
            canUseAi={currentAi.ready && (currentAi.kind === "custom" || signedIn)}
            units={units}
            c={c}
            onLogged={() => setPanel({ meal: open.meal, step: "list" })}
            onRecipe={(draft) => {
              const id = `recipe:${newId()}`;
              void store.put(draft, id);
              setPanel({ meal: open.meal, step: "recipe", id, draft, back: open });
            }}
          />
        )}
        {open?.step === "new" && (
          <NewFood
            name={open.name}
            units={units}
            c={c}
            onDone={(food) => {
              void configured?.publishOffProduct(food).catch(() => {});
              setPanel({
                meal: open.meal,
                step: "amount",
                food: shareFood(store, food),
                ...(open.back && { back: open.back }),
              });
            }}
          />
        )}
        {open?.step === "edit" && (
          <NewFood
            name={open.food.name}
            food={open.food}
            units={units}
            c={c}
            onDone={async (food) => {
              await configured?.editProduct(food);
              setPanel({
                ...open,
                step: "amount",
                food,
                ...(open.back?.back && { back: open.back.back }),
              });
            }}
          />
        )}
        {open?.step === "recipe" &&
          [
            recipesOf(docs).find((doc) => doc.id === open.id) ??
              (open.draft && { id: open.id, updatedAt: 0, data: open.draft }),
          ]
            .filter((doc) => doc !== undefined)
            .map((doc) => (
              <RecipeForm
                key={doc.id}
                doc={doc}
                docs={docs}
                units={units}
                c={c}
                onLog={(food) => setPanel({ meal: open.meal, step: "amount", food, back: open })}
                onDeleted={() => setPanel(open.back ?? null)}
              />
            ))}
        {open?.step === "amount" && (
          <Amount
            food={open.food}
            settings={settings}
            title={titleOf(open)}
            meal={open.meal}
            day={open.entry?.data.day ?? day}
            grams={open.entry?.data.grams}
            note={open.entry?.data.note}
            social={open.entry?.data.social}
            editing={!!open.entry}
            c={c}
            onSave={(grams, meal, on, extra) => {
              const { food, entry } = open;
              const trimmed = extra.note.trim();
              const nextEntry = {
                kind: "food" as const,
                ...entry?.data,
                day: on,
                meal,
                food,
                grams,
                note: trimmed || undefined,
                social: extra.social || undefined,
              };
              void store.put(nextEntry, entry?.id);
              haptic("success");
              if (!entry && extra.leftoverGrams > 0)
                void store.put(leftoverOf(nextEntry, extra.leftoverGrams, extra.cookedFactor));
              setPanel(afterLog(open));
            }}
            onAskCoach={
              currentAi.ready
                ? (prompt) => {
                    close();
                    openTab("coach");
                    void coaching.ask(prompt);
                  }
                : undefined
            }
            onEdit={
              signedIn && open.food.source?.startsWith("trackio:")
                ? () => setPanel({ ...open, step: "edit", back: open })
                : undefined
            }
            onRecipe={
              open.food.source?.startsWith("recipe:")
                ? () =>
                    setPanel({
                      meal: open.meal,
                      step: "recipe",
                      id: open.food.source!.slice(7),
                      back: open,
                    })
                : undefined
            }
            onDelete={
              open.entry &&
              (() => {
                undo.change(open.entry!);
                close();
              })
            }
          />
        )}
      </Sheet>
      <Sheet
        open={panel === "exerciseLibrary" || panel === "exercisePicker"}
        title={panel === "exercisePicker" ? t("workout.addExercise") : t("workout.library")}
        full
        c={c}
        onClose={close}
      >
        {(panel === "exerciseLibrary" || panel === "exercisePicker") && (
          <MobileExerciseLibrary
            docs={docs}
            language={language}
            t={t}
            c={c}
            mode={panel === "exercisePicker" ? "pick" : "browse"}
            onPick={(ex) => {
              workoutDraft.update((d) => addDraftExercise(d, ex, docs));
              close();
            }}
            onNew={() => setPanel({ exercise: undefined, back: panel })}
            onEdit={(id) => setPanel({ exercise: id, back: panel })}
            onProgress={(id) => setPanel({ exerciseProgress: id, back: "exerciseLibrary" })}
          />
        )}
      </Sheet>
      <Sheet
        open={panel === "workoutProgress"}
        title={t("workout.progress")}
        full
        c={c}
        onClose={close}
      >
        {panel === "workoutProgress" && (
          <MobileWorkoutProgress
            docs={docs}
            today={today}
            units={units}
            language={language}
            t={t}
            c={c}
            onOpenExercise={(id) => setPanel({ exerciseProgress: id, back: "workoutProgress" })}
          />
        )}
      </Sheet>
      <Sheet open={panel === "workoutTools"} title={t("workout.tools")} full c={c} onClose={close}>
        {panel === "workoutTools" && (
          <MobileWorkoutTools
            docs={docs}
            today={today}
            units={units}
            language={language}
            t={t}
            c={c}
            onDone={close}
          />
        )}
      </Sheet>
      <Sheet
        open={!!(panel && typeof panel === "object" && "exerciseProgress" in panel)}
        title={
          panel && typeof panel === "object" && "exerciseProgress" in panel
            ? exerciseName(docs, panel.exerciseProgress, language)
            : ""
        }
        full
        back={
          panel && typeof panel === "object" && "exerciseProgress" in panel
            ? panel.back === "workoutProgress"
              ? t("workout.progress")
              : panel.back === "exerciseLibrary"
                ? t("workout.library")
                : t("workout.detail")
            : undefined
        }
        c={c}
        onClose={() =>
          panel && typeof panel === "object" && "exerciseProgress" in panel
            ? setPanel(panel.back)
            : close()
        }
      >
        {panel && typeof panel === "object" && "exerciseProgress" in panel && (
          <MobileExerciseProgress
            key={panel.exerciseProgress}
            docs={docs}
            exerciseId={panel.exerciseProgress}
            units={units}
            language={language}
            t={t}
            c={c}
            onOpenWorkout={(workoutId) => setPanel({ workout: workoutId })}
          />
        )}
      </Sheet>
      <Sheet
        open={!!(panel && typeof panel === "object" && "exercise" in panel)}
        title={
          panel && typeof panel === "object" && "exercise" in panel && panel.exercise
            ? t("exercise.edit")
            : t("exercise.new")
        }
        full
        back={
          panel && typeof panel === "object" && "exercise" in panel
            ? panel.back === "exercisePicker"
              ? t("workout.addExercise")
              : t("workout.library")
            : undefined
        }
        c={c}
        onClose={() =>
          panel && typeof panel === "object" && "exercise" in panel ? setPanel(panel.back) : close()
        }
      >
        {panel && typeof panel === "object" && "exercise" in panel && (
          <MobileExerciseForm
            docs={docs}
            {...(panel.exercise ? { id: panel.exercise } : {})}
            language={language}
            t={t}
            c={c}
            onDone={(created) => {
              if (panel.back === "exercisePicker" && created) {
                workoutDraft.update((d) => addDraftExercise(d, created, docs));
                close();
              } else {
                setPanel(panel.back);
              }
            }}
          />
        )}
      </Sheet>
      {(() => {
        const found =
          panel && typeof panel === "object" && "workout" in panel
            ? workoutsOf(docs).find((w) => w.id === panel.workout)
            : undefined;
        return (
          <Sheet open={!!found} title={found?.data.name ?? ""} full c={c} onClose={close}>
            {found && (
              <MobileWorkoutDetail
                doc={found}
                docs={docs}
                units={units}
                language={language}
                t={t}
                c={c}
                onClose={close}
                onOpenExercise={(id) =>
                  setPanel({ exerciseProgress: id, back: { workout: found.id } })
                }
                onEditActivity={(id) => setPanel({ activity: id })}
                onRepeatActivity={(sport, name) => setPanel({ activity: undefined, sport, name })}
              />
            )}
          </Sheet>
        );
      })()}
      <Sheet
        open={!!(panel && typeof panel === "object" && "activity" in panel)}
        title={
          panel && typeof panel === "object" && "activity" in panel && panel.activity
            ? t("workout.editActivity")
            : t("workout.logActivity")
        }
        full
        c={c}
        onClose={close}
      >
        {panel && typeof panel === "object" && "activity" in panel && (
          <MobileActivityForm
            key={panel.activity ?? `${panel.sport ?? "running"}:${panel.name ?? ""}`}
            docs={docs}
            today={today}
            {...(panel.activity ? { id: panel.activity } : {})}
            {...(panel.sport ? { initialSport: panel.sport } : {})}
            {...(panel.name ? { initialName: panel.name } : {})}
            units={units}
            t={t}
            c={c}
            onDone={close}
          />
        )}
      </Sheet>
      <Sheet
        open={!!(panel && typeof panel === "object" && "template" in panel)}
        title={
          panel && typeof panel === "object" && "template" in panel && panel.template
            ? t("workout.editTemplate")
            : t("workout.newTemplate")
        }
        full
        c={c}
        onClose={close}
      >
        {panel && typeof panel === "object" && "template" in panel && (
          <MobileTemplateForm
            docs={docs}
            {...(panel.template ? { id: panel.template } : {})}
            language={language}
            t={t}
            c={c}
            onDone={close}
          />
        )}
      </Sheet>
      <Sheet
        open={!!(panel && typeof panel === "object" && "plan" in panel)}
        title={
          panel && typeof panel === "object" && "plan" in panel && panel.plan
            ? t("workout.editPlan")
            : t("workout.newPlan")
        }
        full
        c={c}
        onClose={close}
      >
        {panel && typeof panel === "object" && "plan" in panel && (
          <MobilePlanForm
            docs={docs}
            {...(panel.plan ? { id: panel.plan } : {})}
            t={t}
            c={c}
            onDone={close}
          />
        )}
      </Sheet>
      <Onboarding
        open={onboarding}
        docs={docs}
        day={today}
        units={units}
        c={c}
        onUnits={(next) => save({ units: next })}
        onDone={() => setOnboarding(false)}
      />
    </>
  );
}

function Goals({
  docs,
  day,
  units,
  c,
  onWeight,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  c: Palette;
  onWeight: () => void;
}) {
  const { profile, suggested, own, personal } = goalsOf(docs, day);
  const put = (patch: Partial<Profile>) => void store.put({ ...profile, ...patch }, profileId);
  const heading = (key: Key) => (
    <Text style={[font("body"), { color: c.dim, marginTop: 32, marginBottom: 12 }]}>{t(key)}</Text>
  );
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <>
      <Text style={[font("body"), { color: c.dim, marginBottom: 12 }]}>{t("body.title")}</Text>
      <View style={grid}>
        <NumberField
          label={t("body.height", { unit: units.height })}
          units={units}
          dimension="height"
          value={profile.height}
          onChange={(height) => put({ height })}
          c={c}
        />
        <NumberField
          label={t("body.born")}
          units={units}
          value={profile.born}
          onChange={(born) => put({ born })}
          c={c}
        />
      </View>
      <View style={{ marginTop: 12 }}>
        <TextField
          label={t("body.birthday")}
          placeholder={birthdayText(language, "1990-12-31")}
          value={profile.birthday && birthdayText(language, profile.birthday)}
          parse={(text) => parseBirthday(text, dayOf(new Date()))}
          onChange={(birthday) => void store.put(withBirthday(profile, birthday), profileId)}
          c={c}
        />
      </View>
      <View style={{ marginTop: 12 }}>
        <Segmented
          options={sexes}
          value={profile.sex}
          label={(sex) => t(`sex.${sex}`)}
          onPick={(sex) => put({ sex })}
          c={c}
        />
      </View>
      {heading("activity.title")}
      <Segmented
        options={activities}
        value={profile.activity}
        label={(activity) => t(`activity.${activity}`)}
        onPick={(activity) => put({ activity })}
        c={c}
      />
      <Text style={[font("caption"), { color: c.dim, marginTop: 8 }]}>
        {t(`activity.${profile.activity}Hint`)}
      </Text>
      {heading("aim.title")}
      <Segmented
        options={aims}
        value={profile.aim}
        label={(aim) => t(`aim.${aim}`)}
        onPick={(aim) => put(withAim(profile, aim, dayOf(new Date())))}
        c={c}
      />
      {profile.aim !== "keep" && (
        <View style={[grid, { marginTop: 12 }]}>
          <NumberField
            label={t("profile.targetWeight", { unit: units.weight })}
            units={units}
            dimension="weight"
            value={profile.targetWeight}
            onChange={(targetWeight) => put({ targetWeight })}
            c={c}
          />
        </View>
      )}
      {heading("goals.title")}
      <Text style={[font("caption"), { color: c.dim, marginTop: -8, marginBottom: 12 }]}>
        {t(personal ? "goals.hint" : "goals.missing")}
      </Text>
      {!personal && (
        <View style={{ marginBottom: 12 }}>
          <Button label={t("goals.logWeight")} kind="secondary" c={c} onPress={onWeight} />
        </View>
      )}
      <View style={grid}>
        {targets.map((key) => (
          <NumberField
            key={key}
            label={t(`goals.${key}`, targetDimension[key] && { unit: units[targetDimension[key]] })}
            units={units}
            dimension={targetDimension[key]}
            value={own[key]}
            placeholder={suggested[key]}
            onChange={(value) => void setTarget(store, key, value)}
            c={c}
          />
        ))}
      </View>
      {overridesFrom(docs, day).length > 0 && (
        <>
          <Text style={[font("body"), { color: c.dim, marginTop: 32 }]}>{t("change.title")}</Text>
          {overridesFrom(docs, day).map(({ id, data }) => (
            <View
              key={id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderColor: c.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[font("body"), { color: c.ink }]}>
                  {actionText(
                    { type: "goal", target: data.target, value: data.value, until: data.until },
                    settingsOf(docs),
                    language,
                  )}
                </Text>
                {!!data.reason && (
                  <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                    {data.reason}
                  </Text>
                )}
              </View>
              <Button
                label={t("change.undo")}
                kind="secondary"
                c={c}
                onPress={() => undo.change({ id, data })}
              />
            </View>
          ))}
        </>
      )}
    </>
  );
}

function NumberField({
  label,
  zero,
  units,
  dimension,
  value,
  placeholder,
  width,
  onChange,
  c,
}: {
  label: string;
  zero?: boolean;
  units: Units;
  dimension?: Dimension | undefined;
  value: number | undefined;
  placeholder?: number;
  width?: number;
  onChange: (value: number | undefined) => void;
  c: Palette;
}) {
  const [text, setText] = useState(
    value === undefined ? "" : dimension ? unitInput(units, dimension, value) : String(value),
  );
  return (
    <View style={width ? { width, gap: 4 } : { flexBasis: "45%", flexGrow: 1, gap: 4 }}>
      <Text style={[font("caption"), { color: c.dim }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        placeholder={
          placeholder === undefined
            ? undefined
            : t("number.auto", {
                value: dimension
                  ? unitNumber(language, units, dimension, placeholder)
                  : placeholder.toLocaleString(language),
              })
        }
        placeholderTextColor={c.dim}
        value={text}
        onChangeText={(next) => {
          setText(next);
          const amount = parseAmount(next);
          const parsed = amount === 0 && !zero ? undefined : amount;
          onChange(parsed !== undefined && dimension ? fromUnit(units, dimension, parsed) : parsed);
        }}
        style={fieldStyle(c)}
      />
    </View>
  );
}

function Accent({
  color,
  onPick,
  c,
}: {
  color: string;
  onPick: (color: string) => void;
  c: Palette;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(() => hslOf(color));
  const [text, setText] = useState<string>();
  const hsl = held(state, color);
  const swatch = (selected: boolean) => ({
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: selected ? 3 : 0,
    borderColor: c.ink,
  });
  return (
    <>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {accents.map((accent) => (
          <Tap
            key={accent}
            accessibilityLabel={accent}
            accessibilityState={{ selected: color === accent }}
            onPress={() => onPick(accent)}
            style={[swatch(color === accent), { backgroundColor: accent }]}
          />
        ))}
        <Tap
          accessibilityLabel={t("accent.custom")}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={[
            swatch(!accents.some((a) => a === color)),
            { backgroundImage: tracks([0, 100, 50]).hue },
          ]}
        />
      </View>
      {open && (
        <View style={{ marginTop: 16, gap: 16 }}>
          {channels.map((channel, i) => (
            <Track
              key={channel}
              label={t(`accent.${channel}`)}
              track={tracks(hsl)[channel]}
              value={hsl[i] ?? 0}
              max={hslMax[i] ?? 100}
              onChange={(value) => {
                const next: Hsl = [...hsl];
                next[i] = value;
                setState(next);
                onPick(hex(next));
              }}
            />
          ))}
          <TextInput
            accessibilityLabel={t("accent.custom")}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={7}
            value={text ?? color}
            onChangeText={(value) => {
              setText(value);
              if (/^#[0-9a-f]{6}$/i.test(value)) onPick(value.toLowerCase());
            }}
            onBlur={() => setText(undefined)}
            style={fieldStyle(c)}
          />
        </View>
      )}
    </>
  );
}

const thumb = 32;

function Track({
  label,
  track,
  value,
  max,
  onChange,
}: {
  label: string;
  track: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [width, setWidth] = useState(thumb);
  const [origin, setOrigin] = useState(0);
  const span = Math.max(width - thumb, 1);
  const move = (pageX: number, from = origin) =>
    onChange(Math.round(Math.min(Math.max((pageX - from - thumb / 2) / span, 0), 1) * max));
  const step = (by: number) => onChange(Math.min(Math.max(value + by, 0), max));
  const { panHandlers } = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: ({ nativeEvent }) => {
      const from = nativeEvent.pageX - nativeEvent.locationX;
      setOrigin(from);
      move(nativeEvent.pageX, from);
    },
    onPanResponderMove: ({ nativeEvent }) => move(nativeEvent.pageX),
  });
  return (
    <View
      {...panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) =>
        step(nativeEvent.actionName === "increment" ? max / 20 : -max / 20)
      }
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={{ height: thumb, borderRadius: 999, backgroundImage: track }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: (value / max) * span,
          width: thumb,
          height: thumb,
          borderRadius: 999,
          borderWidth: 3,
          borderColor: "#fff",
          boxShadow: "0 1px 4px rgba(0, 0, 0, 0.4)",
        }}
      />
    </View>
  );
}

const addWater = (day: string, ml: number) => {
  haptic("tap");
  void store.put({ day, kind: "water", ml, ...timeOn(day, new Date()) });
};

const CheckCircle = ({
  done,
  label,
  c,
  onPress,
}: {
  done: boolean;
  label: string;
  c: Palette;
  onPress: () => void;
}) => (
  <Tap
    accessibilityRole="checkbox"
    accessibilityState={{ checked: done }}
    accessibilityLabel={label}
    hitSlop={8}
    onPress={() => {
      haptic("tap");
      onPress();
    }}
    style={{
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: done ? c.accent : undefined,
      borderWidth: done ? 0 : 1.5,
      borderColor: c.line,
    }}
  >
    {done && <Icon c="#ffffff" d="M5 12l5 5L20 7" size={16} />}
  </Tap>
);

const listRow = (c: Palette) =>
  ({
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderColor: c.line,
  }) as const;

const RemoveButton = ({
  label,
  c,
  onPress,
}: {
  label: string;
  c: Palette;
  onPress: () => void;
}) => (
  <Tap accessibilityLabel={label} onPress={onPress} style={{ padding: 10 }}>
    <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
  </Tap>
);

function Water({
  docs,
  day,
  settings,
  c,
}: {
  docs: Doc<Data>[];
  day: string;
  settings: Settings;
  c: Palette;
}) {
  const { units } = settings;
  const [editing, setEditing] = useState<EntryDoc<"water">>();
  const [ml, setMl] = useState<number | undefined>(() => lastWaterMl(docs));
  const entries = byTime(onDay(docs, day, "water"));
  const health = healthOn(docs, day);
  const put = (patch: Partial<Health>) => void store.put({ ...health, ...patch }, healthId(day));
  const [time, setTime] = useState(() => hhmm(clockOn(day, new Date())));
  const at = parseClock(time);
  const caffeine = health.caffeine ?? [];
  const { own, suggested } = goalsOf(docs, day);
  return (
    <View style={{ gap: 12 }}>
      <FriendContextHint category="water" day={day} units={units} c={c} />
      <NumberField
        key={editing?.id}
        label={t("water.amount", { unit: units.volume })}
        units={units}
        dimension="volume"
        value={ml}
        width={160}
        onChange={setMl}
        c={c}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Button
          label={t(editing ? "food.save" : "water.log")}
          c={c}
          disabled={!ml}
          onPress={() => {
            if (!ml) return;
            if (editing) void store.put({ ...editing.data, ml }, editing.id);
            else addWater(day, ml);
            setEditing(undefined);
          }}
        />
        {editing && (
          <Button
            label={t("cancel")}
            kind="secondary"
            c={c}
            onPress={() => setEditing(undefined)}
          />
        )}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 12,
          marginTop: 8,
        }}
      >
        <NumberField
          label={t("water.goal", { unit: units.volume })}
          units={units}
          dimension="volume"
          value={own.waterMl}
          placeholder={suggested.waterMl}
          width={180}
          onChange={(value) => void setTarget(store, "waterMl", value)}
          c={c}
        />
        {own.waterMl !== undefined && (
          <Button
            label={t("water.resetGoal")}
            kind="secondary"
            c={c}
            style={{ alignSelf: "flex-end" }}
            onPress={() => void setTarget(store, "waterMl", undefined)}
          />
        )}
      </View>
      <View>
        {entries.length ? (
          entries.map((doc) => {
            const text = unitText(language, units, "volume", doc.data.ml);
            return (
              <View key={doc.id} style={listRow(c)}>
                <Tap
                  accessibilityLabel={t("water.edit", { entry: text })}
                  accessibilityState={{ selected: editing?.id === doc.id }}
                  onPress={() => {
                    setEditing(doc);
                    setMl(doc.data.ml);
                  }}
                  style={{ flex: 1, flexDirection: "row", gap: 12, paddingVertical: 10 }}
                >
                  <Text style={[font("body"), { color: c.dim, width: 80 }]}>
                    {hhmm(doc.data.time) || "–"}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      font("body"),
                      { color: c.ink, flex: 1, fontWeight: editing?.id === doc.id ? "600" : "400" },
                    ]}
                  >
                    {text}
                  </Text>
                </Tap>
                <RemoveButton
                  label={t("water.remove", { entry: text })}
                  c={c}
                  onPress={() => {
                    if (editing?.id === doc.id) setEditing(undefined);
                    undo.change(doc);
                  }}
                />
              </View>
            );
          })
        ) : (
          <Text style={[font("body"), { color: c.dim }]}>{t("water.empty")}</Text>
        )}
      </View>
      <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("health.caffeine")}</Text>
      <Text style={[font("caption"), { color: c.dim }]}>{t("health.caffeineAt")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TextInput
          accessibilityLabel={t("health.caffeineAt")}
          keyboardType="numbers-and-punctuation"
          value={time}
          onChangeText={setTime}
          style={[fieldStyle(c), { width: 128, color: at ? c.ink : colors.danger }]}
        />
        <Button
          label={t("health.caffeineLog")}
          kind="secondary"
          c={c}
          disabled={!at}
          onPress={() => at && put({ caffeine: [...new Set([...caffeine, at])].sort() })}
        />
      </View>
      <View>
        {caffeine.map((when) => (
          <View key={when} style={listRow(c)}>
            <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{hhmm(when)}</Text>
            <RemoveButton
              label={t("health.caffeineRemove", { time: hhmm(when) })}
              c={c}
              onPress={() =>
                undo.change(
                  { id: healthId(day), data: health },
                  { ...health, caffeine: caffeine.filter((other) => other !== when) },
                )
              }
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function Urine({ docs, day, c }: { docs: Doc<Data>[]; day: string; c: Palette }) {
  const [amount, setAmount] = useState<(typeof urineAmounts)[number]>("normal");
  const [color, setColor] = useState<(typeof urineColors)[number]>("yellow");
  const dim = [font("caption"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      <Text style={dim}>{t("urine.amount")}</Text>
      <Segmented
        options={urineAmounts}
        value={amount}
        label={(a) => t(`urine.${a}`)}
        onPick={setAmount}
        c={c}
      />
      <Text style={dim}>{t("urine.color")}</Text>
      <Segmented
        options={urineColors}
        value={color}
        label={(value) => t(`urine.${value}`)}
        onPick={setColor}
        c={c}
      />
      <View style={{ flexDirection: "row" }}>
        <Button
          label={t("urine.log")}
          c={c}
          onPress={() =>
            void store.put({ day, kind: "urine", ...timeOn(day, new Date()), amount, color })
          }
        />
      </View>
      <View style={{ marginTop: 12 }}>
        {byTime(onDay(docs, day, "urine")).map((doc) => {
          const text = t("urine.entry", {
            amount: t(`urine.${doc.data.amount}`),
            color: t(`urine.${doc.data.color}`),
          });
          return (
            <View key={doc.id} style={listRow(c)}>
              <Text style={[font("body"), { color: c.dim, width: 80 }]}>
                {hhmm(doc.data.time) || "–"}
              </Text>
              <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
                {text}
              </Text>
              <RemoveButton
                label={t("water.remove", { entry: text })}
                c={c}
                onPress={() => undo.change(doc)}
              />
            </View>
          );
        })}
        {!onDay(docs, day, "urine").length && (
          <Text style={[font("body"), { color: c.dim }]}>{t("urine.empty")}</Text>
        )}
      </View>
    </View>
  );
}

function Digestion({ docs, day, c }: { docs: Doc<Data>[]; day: string; c: Palette }) {
  const [time, setTime] = useState(() => hhmm(clockOn(day, new Date())));
  const [bristol, setBristol] = useState<Bristol>(4);
  const [editing, setEditing] = useState<EntryDoc<"bowel">>();
  const at = parseClock(time);
  const caption = [font("caption"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      <Text style={caption}>{t("bowel.time")}</Text>
      <TextInput
        accessibilityLabel={t("bowel.time")}
        keyboardType="numbers-and-punctuation"
        value={time}
        onChangeText={setTime}
        style={[fieldStyle(c), { width: 128, color: at ? c.ink : colors.danger }]}
      />
      <Text style={caption}>{t("bowel.bristol")}</Text>
      <Segmented
        options={bristols}
        value={bristol}
        cols={1}
        name={t("bowel.bristol")}
        label={(b) => `${b}  ${t(`bowel.bristol${b}`)}`}
        onPick={setBristol}
        c={c}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Button
          label={t(editing ? "food.save" : "bowel.log")}
          c={c}
          disabled={!at}
          onPress={() => {
            if (!at) return;
            void store.put(
              { day, kind: "bowel", time: at, consistency: consistencyOf(bristol), bristol },
              editing?.id,
            );
            setEditing(undefined);
          }}
        />
        {editing && (
          <Button
            label={t("cancel")}
            kind="secondary"
            c={c}
            onPress={() => setEditing(undefined)}
          />
        )}
      </View>
      <View>
        {bowelsOn(docs, day).map((doc) => (
          <View key={doc.id} style={listRow(c)}>
            <Tap
              accessibilityLabel={t("bowel.edit", { time: hhmm(doc.data.time) })}
              accessibilityState={{ selected: editing?.id === doc.id }}
              onPress={() => {
                setEditing(doc);
                setTime(hhmm(doc.data.time));
                setBristol(bristolOf(doc.data));
              }}
              style={{ flex: 1, flexDirection: "row", gap: 12, paddingVertical: 10 }}
            >
              <Text style={[font("body"), { color: c.dim, width: 80 }]}>{hhmm(doc.data.time)}</Text>
              <Text
                style={[
                  font("body"),
                  { color: c.ink, flex: 1, fontWeight: editing?.id === doc.id ? "600" : "400" },
                ]}
              >
                {doc.data.bristol
                  ? `${t("bowel.bristolType", { type: doc.data.bristol })} · ${t(`bowel.bristol${doc.data.bristol}`)}`
                  : t(`bowel.${doc.data.consistency}`)}
              </Text>
            </Tap>
            <RemoveButton
              label={t("bowel.remove", { time: hhmm(doc.data.time) })}
              c={c}
              onPress={() => {
                if (editing?.id === doc.id) setEditing(undefined);
                undo.change(doc);
              }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function HealthForm({
  health,
  units,
  tip,
  c,
}: {
  health: Health;
  units: Units;
  tip?: SleepTip | undefined;
  c: Palette;
}) {
  const put = (patch: Partial<Health>) =>
    void store.put({ ...health, ...patch }, healthId(health.day));
  const slept = sleptHours(health);
  const [vomitTime, setVomitTime] = useState(() => hhmm(clockOn(health.day, new Date())));
  const vomitAt = parseClock(vomitTime);
  const vomiting = health.vomiting ?? [];
  const [sexTime, setSexTime] = useState(() => hhmm(clockOn(health.day, new Date())));
  const sexAt = parseClock(sexTime);
  const sex = health.sex ?? [];
  const [healthAvailable, setHealthAvailable] = useState(false);
  const [healthConnected, setHealthConnected] = useState(false);
  const [healthSynced, setHealthSynced] = useState(false);
  const sourceName =
    healthSyncSource === "apple_health"
      ? t("healthImport.apple")
      : healthSyncSource === "health_connect"
        ? t("healthImport.android")
        : "";
  useEffect(() => {
    if (!healthSyncSource) return undefined;
    let active = true;
    const refresh = () => {
      void isHealthSyncAvailable()
        .then((avail) => {
          if (!active) return false;
          setHealthAvailable(avail);
          return avail ? isHealthSyncConnected() : false;
        })
        .then((connected) => {
          if (!active) return false;
          setHealthConnected(connected);
          return connected
            ? syncHealthDay(store, health.day, (sport) => t(`sport.${sport}`))
            : false;
        })
        .then((ok) => {
          if (active && ok) setHealthSynced(true);
        })
        .catch(() => {});
    };
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [health.day]);
  const heading = (text: string) => (
    <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{text}</Text>
  );
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <View style={{ gap: 12 }}>
      {healthSyncSource && healthAvailable && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 8,
            marginBottom: 4,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>{sourceName}</Text>
          <Text style={[font("caption"), { color: c.dim }]}>
            {healthSynced
              ? t("healthImport.synced", { source: sourceName })
              : t("healthImport.hint", { source: sourceName })}
          </Text>
          <View style={{ alignItems: "flex-start" }}>
            {healthConnected ? (
              <Button
                label={t("healthImport.sync")}
                kind="secondary"
                c={c}
                onPress={() => {
                  void syncHealthDay(store, health.day, (sport) => t(`sport.${sport}`)).then(
                    (ok) => {
                      if (ok) setHealthSynced(true);
                    },
                  );
                }}
              />
            ) : (
              <Button
                label={t("healthImport.connect", { source: sourceName })}
                kind="primary"
                c={c}
                onPress={() => {
                  void connectHealthSync(store).then((ok) => {
                    if (!ok) return;
                    setHealthConnected(true);
                    void syncHealthDay(store, health.day, (sport) => t(`sport.${sport}`)).then(
                      (synced) => {
                        if (synced) setHealthSynced(true);
                      },
                    );
                  });
                }}
              />
            )}
          </View>
        </View>
      )}
      {tip && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
            marginBottom: 8,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("sleep.tipTitle")}</Text>
          <Text style={[font("body"), { color: c.ink }]}>{sleepTipText(t, tip)}</Text>
        </View>
      )}
      {health.tracker && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 6,
            marginBottom: 8,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("tracker.title")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {health.tracker.restingHr !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.restingHr")}: {health.tracker.restingHr} bpm
              </Text>
            )}
            {health.tracker.hrvMs !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.hrv")}: {health.tracker.hrvMs} ms
              </Text>
            )}
            {health.tracker.activeKcal !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.activeKcal")}:{" "}
                {unitText(language, units, "energy", health.tracker.activeKcal)}
              </Text>
            )}
            {health.tracker.vo2Max !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.vo2Max")}: {health.tracker.vo2Max}
              </Text>
            )}
            {health.tracker.spo2Pct !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.spo2")}: {health.tracker.spo2Pct}%
              </Text>
            )}
            {health.tracker.bodyTempC !== undefined && (
              <Text style={[font("caption"), { color: c.ink }]}>
                {t("tracker.metric.bodyTemp")}:{" "}
                {unitText(language, units, "temperature", health.tracker.bodyTempC)}
              </Text>
            )}
          </View>
          {health.tracker.sleepStages && (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("tracker.stages", {
                deep: health.tracker.sleepStages.deepMin ?? 0,
                rem: health.tracker.sleepStages.remMin ?? 0,
                light: health.tracker.sleepStages.lightMin ?? 0,
              })}
            </Text>
          )}
        </View>
      )}
      <Text style={[font("body"), { color: c.dim }]}>{t("health.sleep")}</Text>
      <View style={grid}>
        <TextField
          label={t("health.bed")}
          time
          value={health.bed}
          parse={parseClock}
          c={c}
          onChange={(bed) => put({ bed })}
        />
        <TextField
          label={t("health.wake")}
          time
          value={health.wake}
          parse={parseClock}
          c={c}
          onChange={(wake) => put({ wake })}
        />
        <NumberField
          label={t("health.hours")}
          units={units}
          value={health.sleepHours}
          {...(slept !== undefined && { placeholder: Math.round(slept * 10) / 10 })}
          onChange={(sleepHours) => put({ sleepHours })}
          c={c}
        />
        <NumberField
          label={t("health.score")}
          units={units}
          value={health.sleepScore}
          onChange={(sleepScore) => put({ sleepScore })}
          c={c}
        />
      </View>
      <Text style={[font("caption"), { color: c.dim }]}>{t("health.rested")}</Text>
      <Segmented
        options={ratings}
        value={health.rested}
        cols={5}
        name={t("health.rested")}
        label={String}
        onPick={(n) => put({ rested: health.rested === n ? undefined : n })}
        c={c}
      />
      <View style={[grid, { marginTop: 20 }]}>
        <NumberField
          label={t("health.steps")}
          units={units}
          value={health.steps}
          onChange={(steps) => put({ steps })}
          c={c}
        />
      </View>
      {heading(t("health.status"))}
      <Segmented
        options={statuses}
        value={health.status}
        cols={2}
        label={(s) => t(`health.${s}`)}
        onPick={(s) => put({ status: health.status === s ? undefined : s })}
        c={c}
      />
      {heading(t("sick.title"))}
      <View style={grid}>
        <NumberField
          label={t("sick.fever", { unit: units.temperature })}
          units={units}
          dimension="temperature"
          value={health.feverC}
          placeholder={36.8}
          onChange={(feverC) => put({ feverC })}
          c={c}
        />
        <NumberField
          label={t("sick.diarrhea")}
          units={units}
          value={health.diarrhea}
          onChange={(n) => put({ diarrhea: n && Math.round(n) })}
          c={c}
        />
      </View>
      <Text style={[font("caption"), { color: c.dim }]}>{t("sick.vomiting")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TextInput
          accessibilityLabel={t("health.caffeineAt")}
          keyboardType="numbers-and-punctuation"
          value={vomitTime}
          onChangeText={setVomitTime}
          style={[fieldStyle(c), { width: 128, color: vomitAt ? c.ink : colors.danger }]}
        />
        <Button
          label={t("sick.vomitingAdd")}
          kind="secondary"
          c={c}
          disabled={!vomitAt}
          onPress={() => vomitAt && put({ vomiting: [...vomiting, vomitAt].sort() })}
        />
      </View>
      <View>
        {vomiting.map((when, idx) => (
          <View
            key={`${when}-${vomiting.slice(0, idx).filter((other) => other === when).length}`}
            style={listRow(c)}
          >
            <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{hhmm(when)}</Text>
            <RemoveButton
              label={t("sick.vomitingRemove", { time: hhmm(when) })}
              c={c}
              onPress={() => {
                const next = vomiting.filter((_, i) => i !== idx);
                put({ vomiting: next.length ? next : undefined });
              }}
            />
          </View>
        ))}
      </View>
      <View style={{ alignItems: "flex-start", gap: 12 }}>
        <Button
          label={t("sick.doctorVisit")}
          kind={health.doctorVisit ? "primary" : "secondary"}
          c={c}
          onPress={() =>
            put({
              doctorVisit: health.doctorVisit ? undefined : true,
              ...(health.doctorVisit ? { doctorNote: undefined } : {}),
            })
          }
        />
      </View>
      {health.doctorVisit ? (
        <TextField
          label={t("sick.doctorNote")}
          placeholder={t("sick.doctorNoteHint")}
          value={health.doctorNote}
          parse={(text) => text.trim()}
          c={c}
          onChange={(doctorNote) => put({ doctorNote })}
        />
      ) : null}
      <TextField
        label={t("health.symptoms")}
        value={health.symptoms}
        parse={(text) => text.trim()}
        c={c}
        onChange={(symptoms) => put({ symptoms })}
      />
      <TextField
        label={t("health.medication")}
        value={health.medication}
        parse={(text) => text.trim()}
        c={c}
        onChange={(medication) => put({ medication })}
      />
      {heading(t("sex.title"))}
      <Text style={[font("caption"), { color: c.dim }]}>{t("sex.private")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TextInput
          accessibilityLabel={t("health.caffeineAt")}
          keyboardType="numbers-and-punctuation"
          value={sexTime}
          onChangeText={setSexTime}
          style={[fieldStyle(c), { width: 128, color: sexAt ? c.ink : colors.danger }]}
        />
        <Button
          label={t("sex.log")}
          kind="secondary"
          c={c}
          disabled={!sexAt}
          onPress={() => sexAt && put({ sex: [...sex, sexAt].sort() })}
        />
      </View>
      <View>
        {sex.map((when, idx) => (
          <View
            key={`${when}-${sex.slice(0, idx).filter((other) => other === when).length}`}
            style={listRow(c)}
          >
            <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{hhmm(when)}</Text>
            <RemoveButton
              label={t("sex.remove", { time: hhmm(when) })}
              c={c}
              onPress={() => {
                const next = sex.filter((_, i) => i !== idx);
                put({ sex: next.length ? next : undefined });
              }}
            />
          </View>
        ))}
      </View>
      <TextField
        label={t("sex.note")}
        value={health.sexNote}
        parse={(text) => text.trim()}
        c={c}
        onChange={(sexNote) => put({ sexNote })}
      />
    </View>
  );
}

const longDate = dayFormat(language, { day: "numeric", month: "long", year: "numeric" });
const decimal = (value: number) => value.toLocaleString(language, { maximumFractionDigits: 2 });

const setHabitDay = (habit: string, day: string, count: number) =>
  count > 0
    ? void store.put({ kind: "habitDay", habit, day, count }, habitDayId(habit, day))
    : void store.remove({ id: habitDayId(habit, day) });

function HabitRow({
  item,
  day,
  c,
  onOpen,
}: {
  item: ReturnType<typeof habitsOn>[number];
  day: string;
  c: Palette;
  onOpen: () => void;
}) {
  const { id, habit, today } = item;
  const quit = habit.goal === "quit";
  return (
    <View style={listRow(c)}>
      {quit ? (
        <Tap
          accessibilityRole="button"
          accessibilityLabel={t("habit.slip", { name: habit.name })}
          hitSlop={8}
          onPress={() => setHabitDay(id, day, today + 1)}
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c.surface,
          }}
        >
          <Icon c={c.ink} d="M12 5v14M5 12h14" size={16} />
        </Tap>
      ) : (
        <CheckCircle
          done={today > 0}
          label={t("habit.done", { name: habit.name })}
          c={c}
          onPress={() => setHabitDay(id, day, today ? 0 : 1)}
        />
      )}
      <Tap onPress={onOpen} style={{ flex: 1, paddingVertical: 12 }}>
        <Text numberOfLines={1} style={[font("body"), { color: c.ink }]}>
          {habit.name}
        </Text>
        <Text
          numberOfLines={1}
          style={[font("caption"), { color: quit && !item.done ? colors.danger : c.dim }]}
        >
          {habitLine(t, item)}
        </Text>
      </Tap>
      {quit && today > 0 && (
        <Tap
          accessibilityRole="button"
          accessibilityLabel={t("habit.unslip", { name: habit.name })}
          hitSlop={8}
          onPress={() => setHabitDay(id, day, today - 1)}
          style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: 8 }}
        >
          <Text style={[font("body"), { color: c.ink }]}>{today}</Text>
          <Icon c={c.dim} d="M5 12h14" size={16} />
        </Tap>
      )}
    </View>
  );
}

function Habits({
  docs,
  day,
  c,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  c: Palette;
  onOpen: (id: string, draft?: Habit) => void;
}) {
  const list = habitsOn(docs, day);
  return (
    <View style={{ gap: 12 }}>
      {list.length ? (
        <View>
          {list.map((item) => (
            <HabitRow key={item.id} item={item} day={day} c={c} onOpen={() => onOpen(item.id)} />
          ))}
        </View>
      ) : (
        <Text style={[font("body"), { color: c.dim }]}>{t("habit.empty")}</Text>
      )}
      <Button
        label={`+ ${t("habit.add")}`}
        c={c}
        onPress={() =>
          onOpen(`habit:${newId()}`, {
            kind: "habit",
            name: t("habit.new"),
            goal: "build",
            perWeek: 7,
            from: day,
          })
        }
      />
    </View>
  );
}

function HabitForm({
  doc,
  docs,
  day,
  c,
  onDeleted,
}: {
  doc: Doc<Habit>;
  docs: Doc<Data>[];
  day: string;
  c: Palette;
  onDeleted: () => void;
}) {
  const [month, setMonth] = useState(shiftMonth(day, 0));
  const h = doc.data;
  const put = (patch: Partial<Habit>) => void store.put({ ...h, ...patch }, doc.id);
  const item = habitsOn([doc, ...docs.filter((d) => d.id !== doc.id)], day).find(
    (x) => x.id === doc.id,
  );
  const quit = h.goal === "quit";
  const caption = [font("caption"), { color: c.dim }];
  const grid = monthGrid(month);
  const top = Math.max(
    1,
    quit ? h.perWeek : Math.min(7, h.perWeek),
    ...(item?.weeks ?? []).map((w) => w.count),
  );
  const cell = { flex: 1, alignItems: "center", paddingVertical: 4 } as const;
  return (
    <View style={{ gap: 12 }}>
      {item && <Text style={[font("body"), { color: c.ink }]}>{habitLine(t, item)}</Text>}
      <TextField
        label={t("habit.name")}
        value={h.name}
        parse={(text) => text.trim()}
        c={c}
        onChange={(name) => name && put({ name })}
      />
      <Text style={caption}>{t("habit.goal")}</Text>
      <Segmented
        options={habitGoals}
        value={h.goal}
        label={(goal) => t(`habit.goal.${goal}`)}
        onPick={(goal) => goal !== h.goal && put({ goal, perWeek: goal === "build" ? 7 : 0 })}
        c={c}
      />
      <Text style={caption}>{t(`habit.perWeek.${h.goal}`)}</Text>
      <Segmented
        options={quit ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7]}
        value={h.perWeek}
        cols={7}
        label={String}
        onPick={(perWeek) => put({ perWeek })}
        c={c}
      />
      <View style={{ flexDirection: "row", marginTop: 8 }}>
        <Chip
          label={t("habit.coach")}
          pressed={h.coach !== false}
          c={c}
          onPress={() => put({ coach: h.coach === false ? undefined : false })}
        />
      </View>
      <Text style={[caption, { marginTop: 20 }]}>{t("habit.trend")}</Text>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 64 }}>
        {(item?.weeks ?? []).map(({ start, count }) => {
          const met = quit ? count <= h.perWeek : count >= Math.min(7, h.perWeek);
          return (
            <View key={start} style={{ flex: 1, alignItems: "center", gap: 4 }}>
              <View
                style={{
                  alignSelf: "stretch",
                  height: Math.max(4, (count / top) * 44),
                  borderRadius: 4,
                  backgroundColor: met ? c.accent : quit ? colors.danger : c.line,
                }}
              />
              <Text style={caption}>{count}</Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}>
        <Round label={t("month.previous")} c={c} onPress={() => setMonth(shiftMonth(month, -1))}>
          <Icon c={c.ink} d="M15 5l-7 7 7 7" />
        </Round>
        <Text
          style={[font("body"), { color: c.ink, fontWeight: "600", flex: 1, textAlign: "center" }]}
        >
          {monthName(month)}
        </Text>
        <Round label={t("month.next")} c={c} onPress={() => setMonth(shiftMonth(month, 1))}>
          <Icon c={c.ink} d="M9 5l7 7-7 7" />
        </Round>
      </View>
      <View style={{ flexDirection: "row" }}>
        {grid.slice(0, 7).map((d) => (
          <View key={d} style={cell}>
            <Text style={caption}>{short(d)}</Text>
          </View>
        ))}
      </View>
      {Array.from({ length: grid.length / 7 }, (_, w) => grid.slice(w * 7, w * 7 + 7)).map(
        (row) => (
          <View key={row[0]} style={{ flexDirection: "row" }}>
            {row.map((d) => {
              const count = item?.days[d] ?? 0;
              return (
                <View key={d} style={cell}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: count ? (quit ? colors.danger : c.accent) : undefined,
                      opacity: d.slice(0, 7) === month.slice(0, 7) ? 1 : 0.4,
                    }}
                  >
                    <Text
                      style={[
                        font("caption"),
                        { color: count ? "#ffffff" : d < h.from ? c.dim : c.ink },
                      ]}
                    >
                      {Number(d.slice(8))}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ),
      )}
      <View style={{ marginTop: 20 }}>
        <Button
          label={t("habit.delete")}
          kind="remove"
          c={c}
          onPress={() => {
            const gone = habitDocs(store.docs(), doc.id);
            for (const d of gone) void store.remove(d);
            undo.offer(() => {
              for (const d of gone) void store.put(d.data, d.id);
            });
            onDeleted();
          }}
        />
      </View>
    </View>
  );
}

function Challenges({ docs, day, c }: { docs: Doc<Data>[]; day: string; c: Palette }) {
  const list = challengesOn(docs, day);
  const put = (item: (typeof list)[number], patch: Partial<Challenge>) =>
    void store.put(
      {
        kind: "challenge",
        event: item.event,
        year: item.year,
        status: item.status ?? "left",
        kept: item.kept,
        ...patch,
      },
      challengeId(item.event, item.year),
    );
  const hidden = list.filter((item) => item.status === "hidden");
  const body = [font("body"), { color: c.ink }];
  const dim = [font("caption"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      {list
        .filter((item) => item.status !== "hidden")
        .map((item) => (
          <View
            key={item.event}
            style={[
              listRow(c),
              { flexDirection: "column", alignItems: "stretch", gap: 6, paddingVertical: 16 },
            ]}
          >
            <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
              {t(`challenge.event.${item.event}`)}
            </Text>
            <Text style={dim}>{t(`challenge.about.${item.event}`)}</Text>
            <Text style={body}>
              {item.day
                ? t("challenge.progress", { day: item.day, total: item.total, left: item.left })
                : t("challenge.startsIn", { days: item.startsIn })}
            </Text>
            {item.status === "joined" && item.day > 0 && (
              <Text style={[font("body"), { color: c.dim }]}>
                {t("challenge.streak", { streak: item.streak, done: item.done, day: item.day })}
              </Text>
            )}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 6 }}>
              {item.status === "joined" ? (
                <>
                  {item.day > 0 && (
                    <Button
                      label={t("challenge.kept")}
                      kind={item.keptToday ? "primary" : "secondary"}
                      c={c}
                      onPress={() => put(item, { kept: toggledDay(item.kept, day) })}
                    />
                  )}
                  <Button
                    label={t("challenge.leave")}
                    kind="secondary"
                    c={c}
                    onPress={() => put(item, { status: "left" })}
                  />
                </>
              ) : (
                <>
                  <Button
                    label={t("challenge.join")}
                    kind="primary"
                    c={c}
                    onPress={() => put(item, { status: "joined" })}
                  />
                  <Button
                    label={t("challenge.hide")}
                    kind="secondary"
                    c={c}
                    onPress={() => put(item, { status: "hidden" })}
                  />
                </>
              )}
            </View>
          </View>
        ))}
      {hidden.length > 0 && (
        <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("challenge.hidden")}</Text>
      )}
      {hidden.map((item) => (
        <View key={item.event} style={listRow(c)}>
          <Text style={[body, { flex: 1 }]}>{t(`challenge.event.${item.event}`)}</Text>
          <Button
            label={t("challenge.show")}
            kind="secondary"
            c={c}
            onPress={() => put(item, { status: "left" })}
          />
        </View>
      ))}
    </View>
  );
}

function Ears({
  docs,
  day,
  units,
  c,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  c: Palette;
}) {
  const health = healthOn(docs, day);
  const sound = health.sound ?? [];
  const put = (next: Sound[]) =>
    void store.put({ ...health, sound: next.length ? next : undefined }, healthId(day));
  const [source, setSource] = useState<SoundSource>("headphones");
  const [minutes, setMinutes] = useState<number | undefined>(60);
  const dose = earDose(health);
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={[font("title"), { color: dose >= 1 ? colors.danger : c.ink, fontWeight: "600" }]}
      >
        {t("ears.dose", { dose: Math.round(dose * 100) })}
      </Text>
      <Text style={[font("body"), { color: c.dim }]}>
        {dose >= 1
          ? t("ears.rest")
          : t("ears.left", { time: formatSleepHours(minutesLeft(health) / 60) })}
      </Text>
      <Text style={[font("caption"), { color: c.dim }]}>{t("ears.hint")}</Text>
      <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("ears.source")}</Text>
      <Segmented
        options={soundSourceIds}
        value={source}
        cols={2}
        label={(s) => t(`ears.source.${s}`)}
        onPick={setSource}
        c={c}
      />
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
        <NumberField
          label={t("ears.minutes")}
          units={units}
          value={minutes}
          width={128}
          onChange={setMinutes}
          c={c}
        />
        <Button
          label={t("ears.log")}
          kind="secondary"
          c={c}
          disabled={!minutes}
          style={{ alignSelf: "flex-end" }}
          onPress={() => minutes && put([...sound, { source, minutes }])}
        />
      </View>
      <View>
        {sound.map((entry, idx) => (
          <View
            key={`${entry.source}-${entry.minutes}-${sound.slice(0, idx).filter((other) => other.source === entry.source && other.minutes === entry.minutes).length}`}
            style={listRow(c)}
          >
            <Text style={[font("body"), { color: c.ink, flex: 1 }]}>
              {t(`ears.source.${entry.source}`)} · {entry.minutes} min
            </Text>
            <RemoveButton
              label={t("ears.remove", {
                source: t(`ears.source.${entry.source}`),
                minutes: entry.minutes,
              })}
              c={c}
              onPress={() => put(sound.filter((_, i) => i !== idx))}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function Cycle({
  docs,
  day,
  coach,
  c,
  onCoach,
}: {
  docs: Doc<Data>[];
  day: string;
  coach: boolean;
  c: Palette;
  onCoach: (value: boolean | undefined) => void;
}) {
  const health = healthOn(docs, day);
  const put = (patch: Partial<Health>) => void store.put({ ...health, ...patch }, healthId(day));
  const cycle = cycleOn(docs, day);
  const symptoms = health.cycleSymptoms ?? [];
  const dim = [font("caption"), { color: c.dim }];
  const heading = (text: string) => (
    <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{text}</Text>
  );
  return (
    <View style={{ gap: 12 }}>
      <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
        {cycleLine(t, cycle)}
      </Text>
      {cycle && (
        <View>
          <Text style={[font("body"), { color: c.dim }]}>
            {cycle.inDays >= 0
              ? t("cycle.next", { date: date(cycle.next), days: cycle.inDays })
              : t("cycle.late", { days: -cycle.inDays })}
          </Text>
          <Text style={dim}>
            {cycle.estimated ? t("cycle.estimated") : t("cycle.average", { days: cycle.length })}
          </Text>
        </View>
      )}
      {heading(t("cycle.flow"))}
      <Segmented
        options={flows}
        value={health.flow}
        cols={2}
        label={(flow) => t(`cycle.flow.${flow}`)}
        onPick={(flow) => put({ flow: health.flow === flow ? undefined : flow })}
        c={c}
      />
      {heading(t("cycle.symptoms"))}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {cycleSymptoms.map((symptom) => (
          <Chip
            key={symptom}
            label={t(`cycle.symptom.${symptom}`)}
            pressed={symptoms.includes(symptom)}
            c={c}
            onPress={() => {
              const next = symptoms.includes(symptom)
                ? symptoms.filter((s) => s !== symptom)
                : [...symptoms, symptom];
              put({ cycleSymptoms: next.length ? next : undefined });
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", marginTop: 20 }}>
        <Chip
          label={t("cycle.coach")}
          pressed={coach}
          c={c}
          onPress={() => onCoach(coach ? undefined : true)}
        />
      </View>
      <Text style={dim}>{t("cycle.coachHint")}</Text>
    </View>
  );
}

function TodosSheet({
  docs,
  day,
  today,
  c,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  c: Palette;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TodoCategory>("health");
  const [dueDay, setDueDay] = useState(day);
  const [dueTime, setDueTime] = useState("");
  const { open, done } = todosOf(docs);

  const add = () => {
    const clean = title.trim();
    if (!clean) return;
    const at = dueTime ? parseClock(dueTime) : undefined;
    const validDay = /^\d{4}-\d{2}-\d{2}$/.test(dueDay.trim()) ? dueDay.trim() : undefined;
    void store.put(
      {
        kind: "todo",
        title: clean,
        category,
        ...(validDay ? { due: validDay } : {}),
        ...(at ? { time: at } : {}),
      },
      `todo:${newId()}`,
    );
    setTitle("");
    setDueTime("");
  };

  const shareIcs = async (id: string, todo: (typeof open)[number]["data"]) => {
    const ics = todoIcs(id, todo);
    if (!ics) return;
    try {
      const file = new File(Paths.cache, `trackio-${todo.due ?? "todo"}.ics`);
      await file.write(ics);
      await shareAsync(file.uri, { mimeType: "text/calendar", UTI: "com.apple.ical.ics" });
    } catch {}
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 10 }}>
        <TextInput
          accessibilityLabel={t("todo.what")}
          placeholder={t("todo.whatPlaceholder")}
          placeholderTextColor={c.dim}
          value={title}
          onChangeText={setTitle}
          style={fieldStyle(c)}
        />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {todoCategories.map((cat) => (
            <Chip
              key={cat}
              label={t(`todo.category.${cat}`)}
              pressed={category === cat}
              c={c}
              onPress={() => setCategory(cat)}
            />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <TextInput
              accessibilityLabel={t("todo.date")}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={c.dim}
              value={dueDay}
              onChangeText={setDueDay}
              style={fieldStyle(c)}
            />
          </View>
          <View style={{ width: 96 }}>
            <TextInput
              accessibilityLabel={t("todo.time")}
              placeholder="09:00"
              placeholderTextColor={c.dim}
              value={dueTime}
              onChangeText={setDueTime}
              style={fieldStyle(c)}
            />
          </View>
          <Button
            label={`+ ${t("todo.add")}`}
            kind="primary"
            disabled={!title.trim()}
            c={c}
            style={{ alignSelf: "flex-end" }}
            onPress={add}
          />
        </View>
      </View>

      {open.length > 0 ? (
        <View>
          {open.map(({ id, data }) => {
            const overdue = isOverdue(data, today);
            return (
              <View
                key={id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderBottomWidth: 1,
                  borderColor: c.line,
                  paddingVertical: 10,
                }}
              >
                <Tap
                  accessibilityLabel={t("todo.toggle", { title: data.title })}
                  onPress={() => void store.put({ ...data, doneAt: Date.now() }, id)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: c.line,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon d="M5 12l5 5L20 7" c={c.dim} size={16} />
                </Tap>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[font("body"), { color: c.ink, fontWeight: "500" }]}
                  >
                    {data.title}
                  </Text>
                  <Text style={[font("caption"), { color: overdue ? colors.danger : c.dim }]}>
                    {t(`todo.category.${data.category}`)}
                    {data.due ? ` · ${date(data.due)}` : ""}
                    {data.time ? ` ${data.time}` : ""}
                    {overdue ? ` · ${t("todo.overdue")}` : ""}
                  </Text>
                </View>
                {data.due ? (
                  <Tap
                    accessibilityLabel={t("todo.calendar")}
                    onPress={() => void shareIcs(id, data)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: c.surface,
                    }}
                  >
                    <Text style={[font("caption"), { color: c.dim }]}>.ics</Text>
                  </Tap>
                ) : null}
                <Tap
                  accessibilityLabel={t("todo.remove", { title: data.title })}
                  onPress={() => void store.remove({ id })}
                  style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
                </Tap>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[font("body"), { color: c.dim }]}>{t("todo.empty")}</Text>
      )}

      {done.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={[font("body"), { color: c.dim }]}>{t("todo.done")}</Text>
          {done.slice(0, 10).map(({ id, data }) => (
            <View
              key={id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                borderBottomWidth: 1,
                borderColor: c.line,
                paddingVertical: 8,
                opacity: 0.6,
              }}
            >
              <Tap
                accessibilityLabel={t("todo.toggle", { title: data.title })}
                onPress={() => {
                  const { doneAt: _drop, ...rest } = data;
                  void store.put(rest, id);
                }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: c.accent,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon d="M5 12l5 5L20 7" c="#ffffff" size={16} />
              </Tap>
              <Text
                numberOfLines={1}
                style={[
                  font("body"),
                  { color: c.ink, flex: 1, textDecorationLine: "line-through" },
                ]}
              >
                {data.title}
              </Text>
              <Tap
                accessibilityLabel={t("todo.remove", { title: data.title })}
                onPress={() => void store.remove({ id })}
                style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
              </Tap>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function ScreenTimeSheet({
  docs,
  day,
  today,
  units,
  dailyLimit,
  c,
  onLimit,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  units: Units;
  dailyLimit?: number | undefined;
  c: Palette;
  onLimit: (value: number | undefined) => void;
}) {
  const [minutes, setMinutes] = useState<number | undefined>(30);
  const [usageGranted, setUsageGranted] = useState(false);
  const { session, nowMs, setSession } = useScreenSession();
  const info = screenSummary(docs, day, dailyLimit);
  const current = screenTimeOn(docs, day);
  const entries = current.entries ?? [];
  const live = session ? sessionState(session, nowMs) : undefined;
  const suggestions = screenSuggestions(docs, day);
  const showInstead = info.limitReached || !!live?.runningLong;
  const maxBar = Math.max(60, dailyLimit ?? 0, ...info.days.map((d) => d.minutes));

  const syncAndroid = () => {
    if (!usageStatsAvailable) return;
    void hasUsageAccess()
      .then((granted) => {
        setUsageGranted(granted);
        return granted ? readDayScreenMinutes(day) : null;
      })
      .then((imported) => {
        if (imported === null) return;
        const next = withImportedScreenTime(screenTimeOn(store.docs(), day), imported);
        if (next) void store.put(next, screenTimeId(day));
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!usageStatsAvailable) return undefined;
    let active = true;
    const pull = () => {
      void hasUsageAccess()
        .then((granted) => {
          if (active) setUsageGranted(granted);
          return granted ? readDayScreenMinutes(day) : null;
        })
        .then((imported) => {
          if (imported === null) return;
          const next = withImportedScreenTime(screenTimeOn(store.docs(), day), imported);
          if (next) void store.put(next, screenTimeId(day));
        })
        .catch(() => {});
    };
    pull();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") pull();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [day]);

  const saveEntries = (next: ScreenEntry[]) => {
    const id = screenTimeId(day);
    if (next.length === 0 && current.importedMinutes === undefined) void store.remove({ id });
    else void store.put({ ...current, entries: next.length ? next : undefined }, id);
  };

  const logEntry = (mins: number, source: ScreenEntry["source"], breaks?: number) => {
    const rounded = Math.round(mins);
    if (rounded <= 0) return;
    saveEntries([
      ...entries,
      {
        minutes: rounded,
        ...timeOn(day, new Date()),
        source,
        ...(breaks ? { breaks } : {}),
      },
    ]);
  };

  const stopSession = (saveLog: boolean) => {
    if (!session || !live) return;
    const mins = Math.max(1, Math.round(live.elapsedSec / 60));
    if (saveLog && live.elapsedSec >= 30) logEntry(mins, "session", session.breaksDone);
    setSession(null);
  };

  return (
    <View style={{ gap: 20 }}>
      {info.limitReached && info.dailyLimit !== undefined ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.danger,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <Text style={[font("body"), { color: colors.danger }]}>
            {t("screen.limitReached", {
              time: formatScreenTime(info.today.minutes),
              limit: formatScreenTime(info.dailyLimit),
            })}
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", gap: 12 }}>
        <View
          style={{
            flex: 1,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 14,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>
            {day === today ? t("screen.today") : weekday(day)}
          </Text>
          <Text
            style={[
              font("title"),
              { color: info.limitReached ? colors.danger : c.ink, fontWeight: "600" },
            ]}
          >
            {formatScreenTime(info.today.minutes)}
          </Text>
          {info.dailyLimit !== undefined ? (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("screen.goal")}: {formatScreenTime(info.dailyLimit)}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            flex: 1,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 14,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("screen.trend")}</Text>
          <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
            {info.weekAvg !== undefined ? formatScreenTime(info.weekAvg) : "–"}
          </Text>
          {info.trend ? (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t(`screen.trend.${info.trend}`)}
            </Text>
          ) : null}
          {info.dailyLimit !== undefined && info.loggedDays > 0 ? (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("screen.withinLimit", { days: info.daysWithinLimit, total: info.loggedDays })}
            </Text>
          ) : null}
        </View>
      </View>

      <View
        style={{
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.line,
          padding: 16,
          gap: 10,
        }}
      >
        <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
          {t("screen.session")}
        </Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("screen.sessionHint")}</Text>
        {!session || !live ? (
          <View style={{ alignItems: "flex-start", marginTop: 4 }}>
            <Button
              label={t("screen.sessionStart")}
              kind="primary"
              c={c}
              onPress={() => setSession({ startedAt: Date.now(), breaksDone: 0 })}
            />
          </View>
        ) : (
          <View style={{ gap: 12, marginTop: 4 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <Text style={[font("day"), { color: c.ink }]}>{formatClock(live.elapsedSec)}</Text>
              <Text style={[font("caption"), { color: c.dim }]}>
                {session.breaksDone > 0
                  ? t("screen.breaksDone", { count: session.breaksDone })
                  : t("screen.nextBreak", { clock: formatClock(live.nextBreakInSec) })}
              </Text>
            </View>
            {session.breaksDone > 0 && !live.breakNeeded && !live.breakActive && !live.breakDone ? (
              <Text style={[font("caption"), { color: c.dim }]}>
                {t("screen.nextBreak", { clock: formatClock(live.nextBreakInSec) })}
              </Text>
            ) : null}
            {live.breakNeeded ? (
              <View style={{ borderRadius: 12, backgroundColor: c.surface, padding: 12, gap: 8 }}>
                <Text style={[font("body"), { color: colors.danger, fontWeight: "600" }]}>
                  {t("screen.breakDueTitle")}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>{t("screen.breakDueBody")}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  <Button
                    label={t("screen.breakStart")}
                    kind="primary"
                    c={c}
                    onPress={() => setSession({ ...session, breakStartedAt: Date.now() })}
                  />
                  <Button
                    label={t("screen.breakSkip")}
                    kind="secondary"
                    c={c}
                    onPress={() =>
                      setSession({
                        ...session,
                        breaksDone: live.breaksDue,
                        breakStartedAt: undefined,
                      })
                    }
                  />
                </View>
              </View>
            ) : null}
            {live.breakActive ? (
              <View style={{ borderRadius: 12, backgroundColor: c.surface, padding: 12, gap: 8 }}>
                <Text style={[font("body"), { color: c.accent, fontWeight: "600" }]}>
                  {t("screen.breakCountdown", { seconds: live.breakLeftSec })}
                </Text>
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    label={t("screen.breakSkip")}
                    kind="secondary"
                    c={c}
                    onPress={() =>
                      setSession({
                        ...session,
                        breaksDone: Math.max(session.breaksDone + 1, live.breaksDue),
                        breakStartedAt: undefined,
                      })
                    }
                  />
                </View>
              </View>
            ) : null}
            {live.breakDone ? (
              <View style={{ borderRadius: 12, backgroundColor: c.surface, padding: 12, gap: 8 }}>
                <Text style={[font("body"), { color: c.accent, fontWeight: "600" }]}>
                  {t("screen.breakDueTitle")}
                </Text>
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    label={t("screen.breakFinish")}
                    kind="primary"
                    c={c}
                    onPress={() =>
                      setSession({
                        ...session,
                        breaksDone: Math.max(session.breaksDone + 1, live.breaksDue),
                        breakStartedAt: undefined,
                      })
                    }
                  />
                </View>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button
                label={t("screen.sessionStop")}
                kind="primary"
                c={c}
                onPress={() => stopSession(true)}
              />
              <Button
                label={t("screen.sessionDiscard")}
                kind="secondary"
                c={c}
                onPress={() => stopSession(false)}
              />
            </View>
          </View>
        )}
      </View>

      {showInstead ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 16,
            gap: 10,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
            {t("screen.insteadTitle")}
          </Text>
          <Text style={[font("caption"), { color: c.dim }]}>{t("screen.insteadHint")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {suggestions.map((item) => {
              if (item.kind === "habit") {
                return (
                  <Button
                    key={item.id}
                    label={t("screen.instead.habit", { name: item.name })}
                    kind="secondary"
                    c={c}
                    onPress={() => setHabitDay(item.id, day, 1)}
                  />
                );
              }
              if (item.kind === "water") {
                return (
                  <Button
                    key="water"
                    label={`+ ${t("screen.instead.water")}`}
                    kind="secondary"
                    c={c}
                    onPress={() =>
                      void store.put(
                        { kind: "water", day, ml: lastWaterMl(docs), ...timeOn(day, new Date()) },
                        `water:${newId()}`,
                      )
                    }
                  />
                );
              }
              return (
                <View
                  key={item.kind}
                  style={{
                    borderRadius: 999,
                    backgroundColor: c.surface,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                  }}
                >
                  <Text style={[font("caption"), { color: c.ink }]}>
                    {t(`screen.instead.${item.kind}`)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {usageStatsAvailable ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 16,
            gap: 10,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
            {t("screen.androidTitle")}
          </Text>
          {usageGranted ? (
            <>
              <Text style={[font("caption"), { color: c.dim }]}>
                {current.importedMinutes !== undefined
                  ? t("screen.androidImported", {
                      time: formatScreenTime(current.importedMinutes),
                    })
                  : t("screen.androidHint")}
              </Text>
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t("screen.androidSync")}
                  kind="secondary"
                  c={c}
                  onPress={syncAndroid}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={[font("caption"), { color: c.dim }]}>{t("screen.androidHint")}</Text>
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t("screen.androidGrant")}
                  kind="primary"
                  c={c}
                  onPress={openUsageAccessSettings}
                />
              </View>
            </>
          )}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("screen.quickLog")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {screenPresets.map((mins) => (
            <Button
              key={mins}
              label={`+ ${formatScreenTime(mins)}`}
              kind="secondary"
              c={c}
              onPress={() => logEntry(mins, "manual")}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("screen.custom")}</Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
          <NumberField
            label={t("screen.minutes")}
            units={units}
            value={minutes}
            width={140}
            onChange={setMinutes}
            c={c}
          />
          <Button
            label={t("screen.log")}
            kind="secondary"
            c={c}
            disabled={!minutes || minutes <= 0}
            style={{ alignSelf: "flex-end" }}
            onPress={() => {
              if (!minutes || minutes <= 0) return;
              logEntry(minutes, "manual");
            }}
          />
        </View>
      </View>

      {entries.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={[font("body"), { color: c.dim }]}>{t("screen.entries")}</Text>
          {entries.map((entry, idx) => (
            <View
              key={`${entry.source}-${entry.minutes}-${entry.time ?? ""}-${
                entries
                  .slice(0, idx)
                  .filter(
                    (other) =>
                      other.source === entry.source &&
                      other.minutes === entry.minutes &&
                      other.time === entry.time,
                  ).length
              }`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                borderBottomWidth: 1,
                borderColor: c.line,
                paddingVertical: 8,
                gap: 12,
              }}
            >
              <Text style={[font("body"), { color: c.ink, flex: 1 }]}>
                {formatScreenTime(entry.minutes)} · {t(`screen.source.${entry.source}`)}
                {entry.time ? ` · ${entry.time}` : ""}
                {entry.breaks ? ` · ${t("screen.breaksDone", { count: entry.breaks })}` : ""}
              </Text>
              <Tap
                accessibilityLabel={t("screen.remove", { time: formatScreenTime(entry.minutes) })}
                onPress={() => saveEntries(entries.filter((_, i) => i !== idx))}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
              </Tap>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("screen.trend")}</Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", height: 96, gap: 8 }}>
          {info.days.map(({ day: d, minutes: mins }) => {
            const pct = Math.min(100, Math.round((mins / maxBar) * 100));
            const over = info.dailyLimit !== undefined && mins > info.dailyLimit;
            return (
              <View key={d} style={{ flex: 1, alignItems: "center", gap: 4 }}>
                <View style={{ height: 64, width: "100%", justifyContent: "flex-end" }}>
                  <View
                    style={{
                      width: "100%",
                      height: `${Math.max(mins > 0 ? 8 : 3, pct)}%`,
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      backgroundColor: over ? colors.danger : mins > 0 ? c.accent : c.surface,
                    }}
                  />
                </View>
                <Text style={[font("caption"), { color: c.dim }]}>{short(d).slice(0, 2)}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("screen.goal")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {screenLimitPresets.map((mins) => (
            <Chip
              key={mins}
              label={formatScreenTime(mins)}
              pressed={dailyLimit === mins}
              c={c}
              onPress={() => onLimit(dailyLimit === mins ? undefined : mins)}
            />
          ))}
          {dailyLimit !== undefined ? (
            <Chip
              label={t("screen.goalClear")}
              pressed={false}
              c={c}
              onPress={() => onLimit(undefined)}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

function FriendContextHint({
  category,
  day,
  units,
  c,
}: {
  category: "alcohol" | "water";
  day: string;
  units: Units;
  c: Palette;
}) {
  const [hints, setHints] = useState<string[]>([]);
  useEffect(() => {
    if (!configured?.state().session) return undefined;
    let active = true;
    void configured.feed(day).then(
      (feed) => {
        if (active) setHints(friendCategoryStatus(feed, category, day, t, language, units));
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [category, day, units]);
  if (!hints.length) return null;
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text style={[font("caption"), { color: c.dim }]}>
        <Text style={{ color: c.ink, fontWeight: "600" }}>{t("friends.title")}: </Text>
        {hints.join(" · ")}
      </Text>
    </View>
  );
}

function Alcohol({
  docs,
  day,
  today,
  units,
  weeklyLimit,
  c,
  onLimit,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  units: Units;
  weeklyLimit?: number | undefined;
  c: Palette;
  onLimit: (value: number | undefined) => void;
}) {
  const [drinkType, setDrinkType] = useState<DrinkType>("beer");
  const [volume, setVolume] = useState<number | undefined>(defaultDrink("beer").volumeMl);
  const [abv, setAbv] = useState<number | undefined>(defaultDrink("beer").abv);
  const info = alcoholSummary(docs, day, weeklyLimit);
  const list = drinksOn(docs, day);
  const preview = drinkInfo(volume ?? 0, abv ?? 0, drinkType);
  const dayLabel = day === today ? t("day.today") : weekday(day);

  const log = (drinkKind: DrinkType, name: string, volumeMl: number, abvPct: number) => {
    if (volumeMl <= 0) return;
    haptic("tap");
    void store.put(
      {
        kind: "drink",
        day,
        ...timeOn(day, new Date()),
        drinkType: drinkKind,
        name,
        volumeMl,
        abv: abvPct,
      },
      `drink:${newId()}`,
    );
  };

  return (
    <View style={{ gap: 20 }}>
      <FriendContextHint category="alcohol" day={day} units={units} c={c} />
      {info.limitReached && info.weeklyLimit !== undefined ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.danger,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <Text style={[font("body"), { color: colors.danger }]}>
            {t("alcohol.limitReached", {
              drinks: decimal(info.week.standardDrinks),
              limit: decimal(info.weeklyLimit),
            })}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View
          style={{
            flex: 1,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 14,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{dayLabel}</Text>
          <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
            {t("alcohol.drinks", { count: decimal(info.today.standardDrinks) })}
          </Text>
          <Text style={[font("caption"), { color: c.dim }]}>
            {t("alcohol.grams", { grams: decimal(info.today.grams) })} ·{" "}
            {unitText(language, units, "energy", info.today.kcal)}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 14,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("alcohol.week")}</Text>
          <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
            {t("alcohol.drinks", { count: decimal(info.week.standardDrinks) })}
          </Text>
          <Text style={[font("caption"), { color: c.dim }]}>
            {t("alcohol.freeDays", { count: info.week.alcoholFreeDays })}
          </Text>
          {info.trend ? (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t(`alcohol.trend.${info.trend}`)}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("alcohol.presets")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {drinkPresets.map((preset) => {
            const name = t(`alcohol.preset.${preset.id}`);
            return (
              <Button
                key={preset.id}
                label={`+ ${name}`}
                kind="secondary"
                c={c}
                onPress={() => log(preset.drinkType, name, preset.volumeMl, preset.abv)}
              />
            );
          })}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("alcohol.custom")}</Text>
        <Segmented
          options={drinkTypes}
          value={drinkType}
          cols={2}
          label={(kind) => t(`alcohol.type.${kind}`)}
          onPick={(kind) => {
            setDrinkType(kind);
            setVolume(defaultDrink(kind).volumeMl);
            setAbv(defaultDrink(kind).abv);
          }}
          c={c}
        />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <NumberField
            key={`volume-${drinkType}`}
            label={t("alcohol.volume", { unit: units.volume })}
            units={units}
            dimension="volume"
            value={volume}
            onChange={setVolume}
            c={c}
          />
          <NumberField
            key={`abv-${drinkType}`}
            label={t("alcohol.abv")}
            units={units}
            value={abv}
            onChange={setAbv}
            c={c}
          />
        </View>
        <Text style={[font("caption"), { color: c.dim }]}>
          {t("alcohol.grams", { grams: decimal(preview.grams) })} ·{" "}
          {t("alcohol.drinks", { count: decimal(preview.standardDrinks) })} ·{" "}
          {unitText(language, units, "energy", preview.kcal)}
        </Text>
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={`+ ${t("alcohol.add")}`}
            disabled={!volume || volume <= 0}
            c={c}
            onPress={() => log(drinkType, t(`alcohol.type.${drinkType}`), volume ?? 0, abv ?? 0)}
          />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[font("body"), { color: c.dim }]}>{dayLabel}</Text>
        {list.length ? (
          <View>
            {list.map((doc) => {
              const { grams, kcal } = drinkInfo(
                doc.data.volumeMl,
                doc.data.abv,
                doc.data.drinkType,
              );
              return (
                <View key={doc.id} style={listRow(c)}>
                  <View style={{ flex: 1, paddingVertical: 10 }}>
                    <Text
                      numberOfLines={1}
                      style={[font("body"), { color: c.ink, fontWeight: "500" }]}
                    >
                      {doc.data.name}
                      {doc.data.time ? (
                        <Text style={{ fontWeight: "400", color: c.dim }}>
                          {" "}
                          · {hhmm(doc.data.time)}
                        </Text>
                      ) : null}
                    </Text>
                    <Text style={[font("caption"), { color: c.dim }]}>
                      {unitText(language, units, "volume", doc.data.volumeMl)} ·{" "}
                      {decimal(doc.data.abv)}% · {t("alcohol.grams", { grams: decimal(grams) })} ·{" "}
                      {unitText(language, units, "energy", kcal)}
                    </Text>
                  </View>
                  <Tap
                    accessibilityLabel={t("alcohol.remove", { name: doc.data.name })}
                    onPress={() => undo.change(doc)}
                    style={{
                      width: 36,
                      height: 36,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={[font("title"), { color: c.dim }]}>×</Text>
                  </Tap>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[font("body"), { color: c.dim }]}>{t("alcohol.none")}</Text>
        )}
      </View>

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row" }}>
          <NumberField
            label={t("alcohol.limit")}
            units={units}
            value={weeklyLimit}
            onChange={onLimit}
            c={c}
          />
        </View>
        <Text style={[font("caption"), { color: c.dim }]}>{t("alcohol.limitHint")}</Text>
      </View>
    </View>
  );
}

function BloodTests({
  docs,
  day,
  c,
  onOpen,
  onImport,
}: {
  docs: Doc<Data>[];
  day: string;
  c: Palette;
  onOpen: (id: string, draft?: BloodTest) => void;
  onImport: () => void;
}) {
  const tests = bloodTests(docs);
  const info = bloodSummary(docs, day);
  const latestAdvice = info.doctorAdvice[0];
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        <Button
          label={`+ ${t("blood.new")}`}
          c={c}
          onPress={() => {
            onOpen(`blood:${newId()}`, { kind: "blood", day, results: [] });
          }}
        />
        <Button label={t("blood.import")} kind="secondary" c={c} onPress={onImport} />
      </View>
      {latestAdvice ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 4,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>
            {t("blood.advice")} · {date(latestAdvice.day)}
          </Text>
          <Text style={[font("body"), { color: c.ink }]}>{latestAdvice.advice}</Text>
        </View>
      ) : null}
      {info.cues.length > 0 ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 8,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("blood.coachTitle")}</Text>
          {info.cues.map((cue) => (
            <View key={cue.kind} style={{ gap: 2 }}>
              <Text style={[font("body"), { color: c.ink }]}>{bloodCueText(t, language, cue)}</Text>
              {cue.trend ? (
                <Text style={[font("caption"), { color: c.dim }]}>
                  {bloodTrendText(t, cue.trend)}
                </Text>
              ) : null}
            </View>
          ))}
          <Text style={[font("caption"), { color: c.dim }]}>{t("blood.notADoctor")}</Text>
        </View>
      ) : null}
      {tests.length ? (
        <View>
          {tests.map(({ id, data }) => {
            const flagged = data.results.filter((r) => flagOf(r)).length;
            const note = [
              data.nextCheck && t("blood.nextOn", { date: date(data.nextCheck) }),
              data.advice,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <Row key={id} c={c} onPress={() => onOpen(id)}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}>
                    <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
                      {longDate(data.day)}
                      {data.lab && <Text style={{ color: c.dim }}> · {data.lab}</Text>}
                    </Text>
                    <Text style={[font("body"), { color: flagged ? colors.danger : c.dim }]}>
                      {flagged
                        ? t("blood.flagged", { count: flagged })
                        : t("blood.count", { count: data.results.length })}
                    </Text>
                  </View>
                  {note ? (
                    <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                      {note}
                    </Text>
                  ) : null}
                </View>
              </Row>
            );
          })}
        </View>
      ) : (
        <Text style={[font("body"), { color: c.dim }]}>{t("blood.empty")}</Text>
      )}
      <View style={{ gap: 12, marginTop: 8 }}>
        <Text style={[font("heading"), { color: c.ink, fontWeight: "600" }]}>
          {t("blood.panelTitle")}
        </Text>
        <BloodPanel c={c} />
      </View>
    </View>
  );
}

function BloodImport({
  day,
  canUseAi,
  c,
  onCancel,
  onSaved,
}: {
  day: string;
  canUseAi: boolean;
  c: Palette;
  onCancel: () => void;
  onSaved: (id: string) => void;
}) {
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState<BloodReportDraft>();

  const [shooting, setShooting] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);

  const extractFromInput = async (input: LabReportInput) => {
    setBusy(true);
    setError(undefined);
    const next = await importLabReport(input, {
      day,
      language,
      ask: canUseAi ? askAi : undefined,
    });
    setBusy(false);
    if (typeof next === "string") setError(t(next));
    else setDraft(next);
  };

  const shoot = async () => {
    const picture = await camera.current
      ?.takePictureAsync({ quality: 0.3, base64: true })
      .catch(() => undefined);
    setShooting(false);
    if (picture?.base64)
      await extractFromInput({ imageDataUrl: `data:image/jpeg;base64,${picture.base64}` });
    else setError(t("blood.importNoValues"));
  };

  const pickFile = async () => {
    const picked = await getDocumentAsync({
      type: ["application/pdf", "image/*", "text/plain"],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    const mime = asset.mimeType ?? "";
    const isImage = mime.startsWith("image/") || /\.(png|jpe?g|webp|heic|gif)$/i.test(asset.name);
    if (isImage) {
      const imageDataUrl = await shrinkPhoto(asset.uri).catch(() => "");
      if (!imageDataUrl) {
        setError(t("blood.importNoValues"));
        return;
      }
      await extractFromInput({ imageDataUrl, filename: asset.name });
      return;
    }
    const file = new File(asset.uri);
    const bytes = await file.bytes().catch(() => new Uint8Array());
    await extractFromInput({ bytes, filename: asset.name });
  };

  const cameraDenied = permission?.granted === false && !permission.canAskAgain;

  const updateResult = (idx: number, change: Partial<DraftResult>) =>
    setDraft((cur) =>
      cur
        ? { ...cur, results: cur.results.map((r, i) => (i === idx ? { ...r, ...change } : r)) }
        : cur,
    );

  const removeResult = (idx: number) =>
    setDraft((cur) => (cur ? { ...cur, results: cur.results.filter((_, i) => i !== idx) } : cur));

  if (draft) {
    const test = bloodTestFromDraft(draft);
    const confirm = () => {
      if (!test) return;
      const id = `blood:${newId()}`;
      void store.put(test, id);
      onSaved(id);
    };
    return (
      <View style={{ gap: 16 }}>
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 4,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
            {t("blood.importCount", { count: draft.results.length })}
          </Text>
          <Text style={[font("caption"), { color: c.dim }]}>{t("blood.importReviewHint")}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("blood.day")}</Text>
            <TextInput
              accessibilityLabel={t("blood.day")}
              value={draft.day}
              onChangeText={(dayText) => setDraft({ ...draft, day: dayText })}
              style={fieldStyle(c)}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("blood.lab")}</Text>
            <TextInput
              accessibilityLabel={t("blood.lab")}
              value={draft.lab ?? ""}
              onChangeText={(labText) => setDraft({ ...draft, lab: labText || undefined })}
              style={fieldStyle(c)}
            />
          </View>
        </View>
        {draft.results.map((r, idx) => {
          const flag = flagOf(r);
          const allowed = unitsOf(r.marker);
          return (
            <View
              key={r.marker}
              style={{
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.line,
                padding: 14,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={[font("body"), { color: c.ink, fontWeight: "600", flex: 1 }]}>
                  {markerName(language, r.marker)}
                </Text>
                {flag ? (
                  <Text style={[font("caption"), { color: colors.danger, fontWeight: "600" }]}>
                    {t(`blood.${flag}`)}
                  </Text>
                ) : null}
                <Tap
                  accessibilityLabel={t("blood.remove", { marker: markerName(language, r.marker) })}
                  onPress={() => removeResult(idx)}
                  style={{
                    width: 32,
                    height: 32,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={[font("title"), { color: c.dim }]}>×</Text>
                </Tap>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[font("caption"), { color: c.dim }]}>{t("blood.value")}</Text>
                  <TextInput
                    accessibilityLabel={t("blood.value")}
                    keyboardType="decimal-pad"
                    value={r.value === undefined ? "" : String(r.value)}
                    onChangeText={(txt) => updateResult(idx, { value: parseAmount(txt) })}
                    style={fieldStyle(c)}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[font("caption"), { color: c.dim }]}>{t("blood.unit")}</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {allowed.map(([name]) => (
                      <Chip
                        key={name}
                        label={name}
                        pressed={r.unit === name}
                        c={c}
                        onPress={() => updateResult(idx, { unit: name })}
                      />
                    ))}
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[font("caption"), { color: c.dim }]}>{t("blood.low")}</Text>
                  <TextInput
                    accessibilityLabel={t("blood.low")}
                    keyboardType="decimal-pad"
                    value={r.low === undefined ? "" : String(r.low)}
                    onChangeText={(txt) => updateResult(idx, { low: parseAmount(txt) })}
                    style={fieldStyle(c)}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[font("caption"), { color: c.dim }]}>{t("blood.high")}</Text>
                  <TextInput
                    accessibilityLabel={t("blood.high")}
                    keyboardType="decimal-pad"
                    value={r.high === undefined ? "" : String(r.high)}
                    onChangeText={(txt) => updateResult(idx, { high: parseAmount(txt) })}
                    style={fieldStyle(c)}
                  />
                </View>
              </View>
              {r.value === undefined && r.rawValue ? (
                <Text style={[font("caption"), { color: colors.danger }]}>
                  {t("blood.importCheckValue", { value: r.rawValue })}
                </Text>
              ) : null}
              {r.unit ? null : (
                <Text style={[font("caption"), { color: colors.danger }]}>
                  {t("blood.importCheckUnit", { unit: r.rawUnit ?? "–" })}
                </Text>
              )}
            </View>
          );
        })}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <Button label={t("blood.importConfirm")} disabled={!test} c={c} onPress={confirm} />
          <Button label={t("blood.importDiscard")} kind="secondary" c={c} onPress={onCancel} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 16 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("blood.importHint")}</Text>
      {shooting ? (
        <View style={{ gap: 12 }}>
          <CameraView ref={camera} style={{ height: 280, borderRadius: 12, overflow: "hidden" }} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Button label={t("blood.importPhoto")} c={c} onPress={() => void shoot()} />
            <Button label={t("cancel")} kind="secondary" c={c} onPress={() => setShooting(false)} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <Button
            label={busy ? t("blood.importReading") : t("blood.importPickFile")}
            c={c}
            onPress={() => {
              if (!busy) void pickFile();
            }}
          />
          {!cameraDenied && (
            <Button
              label={t("blood.importPhoto")}
              kind="secondary"
              c={c}
              onPress={async () => {
                if (!busy) setShooting(permission?.granted || (await requestPermission()).granted);
              }}
            />
          )}
        </View>
      )}
      {cameraDenied && (
        <Text style={[font("caption"), { color: c.dim }]}>{t("food.cameraDenied")}</Text>
      )}
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("blood.importPaste")}</Text>
        <TextInput
          accessibilityLabel={t("blood.importPaste")}
          multiline
          numberOfLines={6}
          placeholder={t("blood.importPastePlaceholder")}
          placeholderTextColor={c.dim}
          value={pasted}
          onChangeText={setPasted}
          style={[fieldStyle(c), { minHeight: 120, textAlignVertical: "top" }]}
        />
      </View>
      <View style={{ flexDirection: "row" }}>
        <Button
          label={busy ? t("blood.importReading") : t("blood.importRead")}
          kind="secondary"
          c={c}
          onPress={() => {
            if (!busy && pasted.trim()) void extractFromInput({ text: pasted });
          }}
        />
      </View>
      {error ? <ServiceWarning text={error} c={c} /> : null}
    </View>
  );
}

function BloodPanel({ c }: { c: Palette }) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("blood.panelIntro")}</Text>
      <View>
        {recommendedPanel.map(({ group, markers }, index) => (
          <View
            key={group}
            style={{
              paddingVertical: 10,
              gap: 2,
              borderBottomWidth: index < recommendedPanel.length - 1 ? 1 : 0,
              borderBottomColor: c.line,
            }}
          >
            <Text style={[font("body"), { color: c.ink, fontWeight: "500" }]}>
              {t(`blood.group.${group}`)}
            </Text>
            <Text style={[font("caption"), { color: c.dim }]}>
              {markers.map((id) => markerName(language, id)).join(", ")}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function BloodForm({
  docs,
  doc,
  today,
  units,
  c,
  onMarker,
  onImport,
  onDeleted,
}: {
  docs: Doc<Data>[];
  doc: Doc<BloodTest>;
  today: string;
  units: Units;
  c: Palette;
  onMarker: (marker: string) => void;
  onImport: () => void;
  onDeleted: () => void;
}) {
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState<"day" | "nextCheck" | null>(null);
  const test = doc.data;
  const put = (patch: Partial<BloodTest>) => void store.put({ ...test, ...patch }, doc.id);
  const patch = (i: number, change: Partial<Result>) =>
    put({ results: test.results.map((r, j) => (j === i ? { ...r, ...change } : r)) });
  const found = findMarkers(query, language, docs).filter((id) =>
    test.results.every((r) => r.marker !== id),
  );
  const custom = newMarker(query, language, docs);
  const add = (marker: string) => {
    put({ results: [...test.results, { marker, unit: history(docs, marker).unit ?? "" }] });
    setQuery("");
  };
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <View style={{ gap: 12 }}>
      {test.results.length === 0 && (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 16,
            gap: 12,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("blood.importHint")}</Text>
          <View style={{ alignItems: "flex-start" }}>
            <Button label={t("blood.import")} c={c} onPress={onImport} />
          </View>
        </View>
      )}
      <View style={grid}>
        <View style={{ flexBasis: "45%", flexGrow: 1, gap: 4 }}>
          <Text style={[font("caption"), { color: c.dim }]}>{t("blood.day")}</Text>
          <Tap
            accessibilityRole="button"
            accessibilityLabel={t("blood.day")}
            accessibilityState={{ expanded: picking === "day" }}
            onPress={() => setPicking(picking === "day" ? null : "day")}
          >
            <Text style={fieldStyle(c)}>{longDate(test.day)}</Text>
          </Tap>
        </View>
        <TextField
          label={t("blood.lab")}
          value={test.lab}
          parse={(text) => text.trim()}
          c={c}
          onChange={(lab) => put({ lab })}
        />
      </View>
      <TextField
        label={t("blood.advice")}
        placeholder={t("blood.adviceHint")}
        value={test.advice}
        parse={(text) => text.trim()}
        c={c}
        onChange={(advice) => put({ advice })}
      />
      <View style={{ gap: 4 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("blood.nextCheck")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Tap
            style={{ flex: 1 }}
            accessibilityRole="button"
            accessibilityLabel={t("blood.nextCheck")}
            accessibilityState={{ expanded: picking === "nextCheck" }}
            onPress={() => setPicking(picking === "nextCheck" ? null : "nextCheck")}
          >
            <Text style={[fieldStyle(c), !test.nextCheck && { color: c.dim }]}>
              {test.nextCheck ? longDate(test.nextCheck) : t("blood.nextNone")}
            </Text>
          </Tap>
          {test.nextCheck && (
            <Tap
              accessibilityLabel={t("blood.clearNext")}
              onPress={() => {
                put({ nextCheck: undefined });
                if (picking === "nextCheck") setPicking(null);
              }}
              style={{ padding: 10 }}
            >
              <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
            </Tap>
          )}
        </View>
      </View>
      {picking && (
        <Calendar
          key={picking}
          docs={docs}
          day={picking === "day" ? test.day : (test.nextCheck ?? test.day)}
          today={today}
          c={c}
          onPick={(picked) => {
            put(picking === "day" ? { day: picked } : { nextCheck: picked });
            setPicking(null);
          }}
        />
      )}
      {test.results.map((r, i) => {
        const flag = flagOf(r);
        const name = markerName(language, r.marker);
        return (
          <View
            key={r.marker}
            style={{ gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Tap
                style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 4 }}
                onPress={() => onMarker(r.marker)}
              >
                <Text
                  numberOfLines={1}
                  style={[font("body"), { flexShrink: 1, color: c.ink, fontWeight: "600" }]}
                >
                  {name}
                </Text>
                <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
              </Tap>
              {flag && (
                <Text style={[font("caption"), { color: colors.danger }]}>
                  {t(`blood.${flag}`)}
                </Text>
              )}
              <Tap
                accessibilityLabel={t("blood.remove", { marker: name })}
                onPress={() =>
                  undo.change(doc, { ...test, results: test.results.filter((_, j) => j !== i) })
                }
                style={{ padding: 10 }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
              </Tap>
            </View>
            <View style={grid}>
              <NumberField
                label={t("blood.value")}
                zero
                units={units}
                value={r.value}
                onChange={(value) => patch(i, { value })}
                c={c}
              />
              <NumberField
                label={t("blood.from")}
                zero
                units={units}
                value={r.low}
                onChange={(low) => patch(i, { low })}
                c={c}
              />
              <NumberField
                label={t("blood.to")}
                zero
                units={units}
                value={r.high}
                onChange={(high) => patch(i, { high })}
                c={c}
              />
            </View>
            {unitsOf(r.marker).length > 1 ? (
              <Segmented
                options={unitsOf(r.marker).map(([unit]) => unit)}
                value={r.unit}
                label={(unit) => unit}
                onPick={(unit) => patch(i, { unit })}
                c={c}
              />
            ) : unitsOf(r.marker).length ? (
              <Text style={[font("caption"), { color: c.dim }]}>{r.unit}</Text>
            ) : (
              <TextField
                label={t("blood.unit")}
                value={r.unit}
                parse={(text) => text.trim()}
                c={c}
                onChange={(unit) => patch(i, { unit: unit ?? "" })}
              />
            )}
          </View>
        );
      })}
      <TextInput
        accessibilityLabel={t("blood.add")}
        placeholder={t("blood.add")}
        placeholderTextColor={c.dim}
        value={query}
        onChangeText={setQuery}
        style={fieldStyle(c)}
      />
      {(found.length > 0 || custom) && (
        <View>
          {found.map((id) => (
            <Row key={id} c={c} onPress={() => add(id)}>
              <Text style={[font("body"), { color: c.ink }]}>{markerName(language, id)}</Text>
            </Row>
          ))}
          {custom && (
            <Row c={c} onPress={() => add(custom)}>
              <Text style={[font("body"), { color: c.accent }]}>
                {t("blood.addCustom", { name: custom })}
              </Text>
            </Row>
          )}
        </View>
      )}
      <View style={{ marginTop: 20 }}>
        <Button
          label={t("blood.delete")}
          kind="remove"
          c={c}
          onPress={() => {
            undo.change(doc);
            onDeleted();
          }}
        />
      </View>
    </View>
  );
}

function MarkerHistory({ docs, marker, c }: { docs: Doc<Data>[]; marker: string; c: Palette }) {
  const { lo, hi, unit, points } = history(docs, marker);
  const label = [font("caption"), { color: c.dim }];
  if (!points.length)
    return <Text style={[font("body"), { color: c.dim }]}>{t("blood.empty")}</Text>;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 8, height: 160 }}>
        <View style={{ flex: 1, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}>
          <Line points={points} color={c.accent} />
          {points.map((p) => (
            <View
              key={p.day}
              style={{
                position: "absolute",
                left: `${p.x * 100}%`,
                top: `${(1 - p.y) * 100}%`,
                width: 8,
                height: 8,
                margin: -4,
                borderRadius: 4,
                backgroundColor: p.flag ? colors.danger : c.accent,
              }}
            />
          ))}
        </View>
        <View style={{ justifyContent: "space-between", marginVertical: -8 }}>
          <Text style={label}>{decimal(hi)}</Text>
          <Text style={label}>{decimal(lo)}</Text>
        </View>
      </View>
      <View>
        {[...points].reverse().map((p) => (
          <View
            key={p.day}
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              gap: 12,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderColor: c.line,
            }}
          >
            <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{longDate(p.day)}</Text>
            {p.flag && (
              <Text style={[font("caption"), { color: colors.danger }]}>
                {t(`blood.${p.flag}`)}
              </Text>
            )}
            <Text style={[font("body"), { color: c.ink }]}>
              {decimal(p.value)} {unit}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Supplements({
  docs,
  day,
  today,
  reminderAt,
  c,
  onReminderAt,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  reminderAt: string;
  c: Palette;
  onReminderAt: (value: string | undefined) => void;
  onOpen: (id: string, draft?: Supplement) => void;
}) {
  const due = dueSupplements(docs, day);
  const rest = supplementsOf(docs).filter((doc) => due.every((d) => d.id !== doc.id));
  const heading = [font("body"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      <Text style={heading}>
        {day === today ? t("supp.today") : t("supp.due", { day: date(day) })}
      </Text>
      {due.length ? (
        <View>
          {due.map(({ id, data, taken: done }) => {
            const left = stockLeft(data, intakesOf(docs, id));
            return (
              <View key={id} style={listRow(c)}>
                <CheckCircle
                  done={!!done}
                  label={t("supp.take", { name: data.name })}
                  c={c}
                  onPress={() =>
                    done
                      ? void store.remove(done)
                      : void store.put(
                          { kind: "intake", day, supplement: id, doses: 1, at: Date.now() },
                          intakeId(id, day),
                        )
                  }
                />
                <Tap
                  onPress={() => onOpen(id)}
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 12,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[font("body"), { color: c.ink }]}>
                      {data.name}
                    </Text>
                    <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                      {data.dose.toLocaleString(language)}{" "}
                      {isForm(data.form) ? t(`supp.${data.form}`, { count: data.dose }) : data.form}{" "}
                      · {t(`supp.${data.timing}`)}
                    </Text>
                  </View>
                  {left !== undefined && (
                    <Text
                      style={[
                        font("caption"),
                        { color: lowOn(data, left) ? colors.danger : c.dim },
                      ]}
                    >
                      {t(lowOn(data, left) ? "supp.low" : "supp.left", { count: left })}
                    </Text>
                  )}
                </Tap>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[font("body"), { color: c.dim }]}>
          {rest.length ? t("supp.none") : t("supp.empty")}
        </Text>
      )}
      {rest.length > 0 && (
        <>
          <Text style={[heading, { marginTop: 20 }]}>{t("supp.rest")}</Text>
          <View>
            {rest.map(({ id, data }) => (
              <Row key={id} c={c} onPress={() => onOpen(id)}>
                <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
                  {data.name}
                </Text>
                <Text style={[font("caption"), { color: c.dim }]}>
                  {periodOn(data, day) ? t(`supp.every${data.every}`) : t("supp.paused")}
                </Text>
              </Row>
            ))}
          </View>
        </>
      )}
      <View style={{ gap: 8, marginTop: 12 }}>
        <TextField
          label={t("supp.reminderAt")}
          time
          value={reminderAt || undefined}
          parse={parseClock}
          c={c}
          onChange={onReminderAt}
        />
        <Text style={[font("caption"), { color: c.dim }]}>{t("supp.reminderHint")}</Text>
      </View>
      <Button
        label={`+ ${t("supp.add")}`}
        c={c}
        onPress={() => {
          onOpen(`supplement:${newId()}`, {
            kind: "supplement",
            name: t("supp.new"),
            dose: 1,
            form: "capsule",
            timing: "any",
            every: 1,
            ingredients: [],
            periods: [{ from: day }],
          });
        }}
      />
    </View>
  );
}

function SupplementForm({
  doc,
  day,
  units,
  c,
  onDeleted,
}: {
  doc: Doc<Supplement>;
  day: string;
  units: Units;
  c: Palette;
  onDeleted: () => void;
}) {
  const [query, setQuery] = useState("");
  const s = doc.data;
  const put = (patch: Partial<Supplement>) => void store.put({ ...s, ...patch }, doc.id);
  const setIngredient = (i: number, patch: Partial<Ingredient>) =>
    put({ ingredients: s.ingredients.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const q = query.trim().toLowerCase();
  const matches = q
    ? extras.filter(
        (n) =>
          t(`nutrient.${n}`).toLowerCase().includes(q) &&
          s.ingredients.every((x) => x.nutrient !== n),
      )
    : [];
  const add = (ingredient: Ingredient) => {
    put({ ingredients: [...s.ingredients, ingredient] });
    setQuery("");
  };
  const active = periodOn(s, day);
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  const caption = [font("caption"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      <TextField
        label={t("supp.name")}
        value={s.name}
        parse={(text) => text.trim()}
        c={c}
        onChange={(name) => name && put({ name })}
      />
      <View style={grid}>
        <NumberField
          label={t("supp.dose")}
          units={units}
          value={s.dose}
          onChange={(dose) => dose && put({ dose })}
          c={c}
        />
      </View>
      <Text style={caption}>{t("supp.form")}</Text>
      <Segmented
        options={forms}
        value={isForm(s.form) ? s.form : undefined}
        cols={3}
        label={(form) => t(`supp.${form}`, { count: s.dose })}
        onPick={(form) => put({ form })}
        c={c}
      />
      <Text style={caption}>{t("supp.timing")}</Text>
      <Segmented
        options={timings}
        value={s.timing}
        cols={1}
        label={(timing) => t(`supp.${timing}`)}
        onPick={(timing) => put({ timing })}
        c={c}
      />
      <Text style={caption}>{t("supp.every")}</Text>
      <Segmented
        options={intervals}
        value={s.every}
        label={(every) => t(`supp.every${every}`)}
        onPick={(every) => put({ every })}
        c={c}
      />
      <View style={grid}>
        <NumberField
          label={t("supp.stock")}
          zero
          units={units}
          value={stockLeft(s, intakesOf(store.docs(), doc.id))}
          onChange={(count) =>
            put({ stock: count === undefined ? undefined : { count, at: Date.now() } })
          }
          c={c}
        />
        <NumberField
          label={t("supp.lowAt")}
          zero
          units={units}
          value={s.lowAt}
          placeholder={s.dose * (7 / s.every)}
          onChange={(lowAt) => put({ lowAt })}
          c={c}
        />
      </View>
      <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("supp.ingredients")}</Text>
      {s.ingredients.map((x, i) => (
        <View
          key={x.nutrient ?? x.name}
          style={{ gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
              {x.nutrient ? t(`nutrient.${x.nutrient}`) : x.name}
            </Text>
            <Tap
              accessibilityLabel={t("supp.remove", { name: x.name })}
              onPress={() => put({ ingredients: s.ingredients.filter((_, j) => j !== i) })}
              style={{ padding: 10 }}
            >
              <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
            </Tap>
          </View>
          <View style={grid}>
            <NumberField
              label={`${t("supp.amount")}${x.nutrient ? ` (${x.unit})` : ""}`}
              units={units}
              value={x.amount}
              onChange={(amount) => amount !== undefined && setIngredient(i, { amount })}
              c={c}
            />
            {!x.nutrient && (
              <TextField
                label={t("supp.unit")}
                value={x.unit}
                parse={(text) => text.trim()}
                c={c}
                onChange={(unit) => setIngredient(i, { unit: unit ?? "" })}
              />
            )}
          </View>
        </View>
      ))}
      <TextInput
        accessibilityLabel={t("supp.ingredient")}
        placeholder={t("supp.ingredient")}
        placeholderTextColor={c.dim}
        value={query}
        onChangeText={setQuery}
        style={fieldStyle(c)}
      />
      {q !== "" && (
        <View>
          {matches.map((n) => (
            <Row
              key={n}
              c={c}
              onPress={() =>
                add({ name: t(`nutrient.${n}`), amount: 0, unit: nutrients[n].unit, nutrient: n })
              }
            >
              <Text style={[font("body"), { color: c.ink }]}>{t(`nutrient.${n}`)}</Text>
            </Row>
          ))}
          {s.ingredients.every((x) => x.name !== query.trim()) && (
            <Row c={c} onPress={() => add({ name: query.trim(), amount: 0, unit: "mg" })}>
              <Text style={[font("body"), { color: c.dim }]}>
                {t("supp.custom", { name: query.trim() })}
              </Text>
            </Row>
          )}
        </View>
      )}
      <View style={{ marginTop: 20, gap: 4 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("supp.periods")}</Text>
        {s.periods.map((p) => (
          <Text key={p.from} style={[font("body"), { color: c.ink }]}>
            {p.to
              ? t("supp.period", { from: longDate(p.from), to: longDate(p.to) })
              : t("supp.since", { from: longDate(p.from) })}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Button
          label={t(active ? "supp.pause" : "supp.resume")}
          kind="secondary"
          c={c}
          onPress={() => put({ periods: active ? pause(s, day) : resume(s, day) })}
        />
        <Button
          label={t("supp.delete")}
          kind="remove"
          c={c}
          onPress={() => {
            undo.change(doc);
            onDeleted();
          }}
        />
      </View>
    </View>
  );
}

const weekdays = [1, 2, 3, 4, 5, 6, 0];
const weekdayOf = (n: number) => short(shiftDay("2026-11-29", n));

function CheckInForm({
  docs,
  checkin,
  c,
  onDone,
}: {
  docs: Doc<Data>[];
  checkin: CheckIn;
  c: Palette;
  onDone: () => void;
}) {
  const put = (patch: Partial<CheckIn>) =>
    void store.put({ ...checkin, ...patch }, checkinId(checkin.day));
  const extra = followUpQuestions(docs, checkin);
  const weekSleep = sleepSummary(docs, checkin.day, 7);
  return (
    <View style={{ gap: 12 }}>
      {weekSleep.nights > 0 && weekSleep.avgHours !== undefined && (
        <View
          style={{
            padding: 16,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            gap: 4,
            marginBottom: 8,
          }}
        >
          <Text style={[font("caption"), { color: c.dim }]}>{t("sleep.weekTitle")}</Text>
          <Text style={[font("body"), { color: c.ink, fontWeight: "500" }]}>
            {t("sleep.weekAvg", {
              avg: formatSleepHours(weekSleep.avgHours),
              nights: t("sleep.nights", { count: weekSleep.nights }),
            })}
            {weekSleep.shortNights > 0 &&
              ` · ${t("sleep.weekShort", { count: weekSleep.shortNights })}`}
          </Text>
          {weekSleep.patterns.length > 0 && (
            <Text style={[font("caption"), { color: c.dim }]}>
              {weekSleep.patterns.map((p) => t(`sleep.pattern.${p}`)).join(" · ")}
            </Text>
          )}
        </View>
      )}
      <Text style={[font("body"), { color: c.dim }]}>{t("checkin.week")}</Text>
      {scales.map((scale) => (
        <View key={scale} style={{ gap: 6 }}>
          <Text style={[font("body"), { color: c.ink }]}>{t(`scale.${scale}`)}</Text>
          <Segmented
            options={ratings}
            value={checkin.scales[scale]}
            cols={10}
            name={t(`scale.${scale}`)}
            label={String}
            onPick={(n) =>
              put({
                scales: { ...checkin.scales, [scale]: checkin.scales[scale] === n ? undefined : n },
              })
            }
            c={c}
          />
        </View>
      ))}
      {extra.length > 0 && (
        <>
          <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>
            {t("checkin.followUp")}
          </Text>
          {extra.map((key) => (
            <TextField
              key={key}
              label={t(`followup.${key}`)}
              value={checkin.followUps?.[key]}
              parse={(text) => text.trim()}
              c={c}
              onChange={(text) => put({ followUps: { ...checkin.followUps, [key]: text } })}
            />
          ))}
        </>
      )}
      <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("checkin.ahead")}</Text>
      {plans.map((plan) => (
        <TextField
          key={plan}
          label={t(`plan.${plan}`)}
          value={checkin.plan[plan]}
          parse={(text) => text.trim()}
          c={c}
          onChange={(text) => put({ plan: { ...checkin.plan, [plan]: text } })}
        />
      ))}
      <View style={{ marginTop: 20 }}>
        <Button
          label={t("checkin.done")}
          c={c}
          disabled={!answered(checkin)}
          onPress={() => {
            haptic("success");
            put({ status: "done" });
            onDone();
          }}
        />
      </View>
    </View>
  );
}

function CheckInHistory({ docs, c }: { docs: Doc<Data>[]; c: Palette }) {
  const done = doneCheckins(docs);
  const followed = done.filter((x) => followUps.some((key) => x.followUps?.[key])).reverse();
  const planned = done.filter((x) => plans.some((plan) => x.plan[plan])).reverse();
  const caption = [font("caption"), { color: c.dim }];
  if (!done.length)
    return <Text style={[font("body"), { color: c.dim }]}>{t("checkin.empty")}</Text>;
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 8 }}>
        <Text style={caption}>{t("checkin.range")}</Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={caption}>{date(done[0].day)}</Text>
          {done.length > 1 && <Text style={caption}>{date(done.at(-1)!.day)}</Text>}
        </View>
      </View>
      {scales.map((scale) => {
        const points = scaleHistory(docs, scale);
        return (
          <View key={scale} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
                {t(`scale.${scale}`)}
              </Text>
              <Text style={[font("body"), { color: c.dim }]}>{points.at(-1)?.value ?? "–"}</Text>
            </View>
            <View
              style={{ height: 48, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}
            >
              {points.length > 0 && <Line points={points} color={c.accent} />}
              {points.map((p) => (
                <View
                  key={p.day}
                  style={{
                    position: "absolute",
                    left: `${p.x * 100}%`,
                    top: `${(1 - p.y) * 100}%`,
                    width: 6,
                    height: 6,
                    margin: -3,
                    borderRadius: 3,
                    backgroundColor: c.accent,
                  }}
                />
              ))}
            </View>
          </View>
        );
      })}
      {followed.length > 0 && (
        <Text style={[font("body"), { color: c.dim }]}>{t("checkin.followUp")}</Text>
      )}
      {followed.map((x) => (
        <View
          key={`f:${x.day}`}
          style={{ gap: 4, borderBottomWidth: 1, borderColor: c.line, paddingBottom: 12 }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>{longDate(x.day)}</Text>
          {followUps.map(
            (key) =>
              x.followUps?.[key] && (
                <Text key={key} selectable style={[font("body"), { color: c.ink }]}>
                  <Text style={{ color: c.dim }}>{t(`followup.${key}`)} </Text>
                  {x.followUps[key]}
                </Text>
              ),
          )}
        </View>
      ))}
      {planned.length > 0 && (
        <Text style={[font("body"), { color: c.dim }]}>{t("checkin.ahead")}</Text>
      )}
      {planned.map((x) => (
        <View
          key={x.day}
          style={{ gap: 4, borderBottomWidth: 1, borderColor: c.line, paddingBottom: 12 }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>{longDate(x.day)}</Text>
          {plans.map(
            (plan) =>
              x.plan[plan] && (
                <Text key={plan} selectable style={[font("body"), { color: c.ink }]}>
                  <Text style={{ color: c.dim }}>{t(`plan.${plan}`)}: </Text>
                  {x.plan[plan]}
                </Text>
              ),
          )}
        </View>
      ))}
    </View>
  );
}

function About({
  profile,
  part,
  c,
}: {
  profile: Profile;
  part: "diet" | "eating" | "health";
  c: Palette;
}) {
  const put = (patch: Partial<Profile>) => void store.put({ ...profile, ...patch }, profileId);
  const text = (key: (typeof about)[number]) => (
    <TextField
      key={key}
      label={t(`about.${key}`)}
      value={profile.about?.[key]}
      parse={(value) => value.trim()}
      c={c}
      onChange={(value) => put({ about: { ...profile.about, [key]: value } })}
    />
  );
  if (part === "diet")
    return (
      <View style={{ gap: 12 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("diet.title")}</Text>
        <Segmented
          options={diets}
          value={profile.diet}
          label={(diet) => t(`diet.${diet}`)}
          onPick={(diet) => put({ diet: profile.diet === diet ? undefined : diet })}
          c={c}
        />
        {text("allergies")}
        {text("dislikes")}
      </View>
    );
  if (part === "eating")
    return (
      <View style={{ gap: 12 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("pattern.title")}</Text>
        <Segmented
          options={patterns}
          value={profile.pattern}
          cols={1}
          label={(pattern) => t(`pattern.${pattern}`)}
          onPick={(pattern) => put({ pattern: profile.pattern === pattern ? undefined : pattern })}
          c={c}
        />
      </View>
    );
  return (
    <View style={{ gap: 12 }}>
      {text("deficiencies")}
      {text("routine")}
      {text("coach")}
    </View>
  );
}

const steps = ["body", "aim", "diet", "eating", "health", "blood"] as const;

function Onboarding({
  open,
  docs,
  day,
  units,
  c,
  onUnits,
  onDone,
}: {
  open: boolean;
  docs: Doc<Data>[];
  day: string;
  units: Units;
  c: Palette;
  onUnits: (units: Units) => void;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const { profile, goals, personal } = goalsOf(docs, day);
  const put = (patch: Partial<Profile>) => void store.put({ ...profile, ...patch }, profileId);
  const weight = onDay(docs, day, "weight")[0];
  const finish = () => {
    put({ onboarded: true });
    onDone();
  };
  const name = steps[step] ?? "body";
  const last = step === steps.length - 1;
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <Modal visible={open} animationType="fade" onRequestClose={finish} {...edgeToEdge}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          style={{ flex: 1, backgroundColor: c.bg }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 16,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 96,
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              minHeight: font("body").lineHeight,
            }}
          >
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("onboarding.step", { step: step + 1, steps: steps.length })}
            </Text>
            {!last && (
              <Tap onPress={finish}>
                <Text style={[font("body"), { color: c.dim }]}>{t("onboarding.skip")}</Text>
              </Tap>
            )}
          </View>
          {step === 0 && (
            <>
              <Text style={[font("day"), { color: c.ink, fontWeight: "700", marginTop: 16 }]}>
                {t("onboarding.welcome")}
              </Text>
              <Text style={[font("body"), { color: c.dim }]}>{t("onboarding.intro")}</Text>
            </>
          )}
          <Text style={[font("heading"), { color: c.ink, fontWeight: "600", marginTop: 20 }]}>
            {t(`onboarding.${name}`)}
          </Text>
          {name === "body" && (
            <View key={units.weight} style={{ gap: 12 }}>
              <Segmented
                options={[metric, imperial]}
                value={systemOf(units)}
                label={(system) => `${system.weight} · ${system.height}`}
                onPick={onUnits}
                c={c}
              />
              <View style={grid}>
                <NumberField
                  label={t("body.height", { unit: units.height })}
                  units={units}
                  dimension="height"
                  value={profile.height}
                  onChange={(height) => put({ height })}
                  c={c}
                />
                <NumberField
                  label={t("body.born")}
                  units={units}
                  value={profile.born}
                  onChange={(born) => put({ born })}
                  c={c}
                />
              </View>
              <Segmented
                options={sexes}
                value={profile.sex}
                label={(sex) => t(`sex.${sex}`)}
                onPick={(sex) => put({ sex })}
                c={c}
              />
              <View style={grid}>
                <NumberField
                  label={t("onboarding.weight", { unit: units.weight })}
                  units={units}
                  dimension="weight"
                  value={weight?.data.kg}
                  onChange={(kg) =>
                    kg
                      ? void store.put({ day, kind: "weight", kg }, weightId(day))
                      : weight && void store.remove(weight)
                  }
                  c={c}
                />
              </View>
              <Text style={[font("body"), { color: c.dim, marginTop: 12 }]}>
                {t("activity.title")}
              </Text>
              <Segmented
                options={activities}
                value={profile.activity}
                label={(activity) => t(`activity.${activity}`)}
                onPick={(activity) => put({ activity })}
                c={c}
              />
              <Text style={[font("caption"), { color: c.dim }]}>
                {t(`activity.${profile.activity}Hint`)}
              </Text>
            </View>
          )}
          {name === "aim" && (
            <>
              <Segmented
                options={aims}
                value={profile.aim}
                label={(aim) => t(`aim.${aim}`)}
                onPick={(aim) => put(withAim(profile, aim, dayOf(new Date())))}
                c={c}
              />
              {profile.aim !== "keep" && (
                <View style={grid}>
                  <NumberField
                    label={t("profile.targetWeight", { unit: units.weight })}
                    units={units}
                    dimension="weight"
                    value={profile.targetWeight}
                    onChange={(targetWeight) => put({ targetWeight })}
                    c={c}
                  />
                </View>
              )}
              <Text style={[font("caption"), { color: c.dim }]}>
                {profile.aim !== "keep" &&
                  `${t("onboarding.pace", {
                    weight: `${unitNumber(language, units, "weight", weeklyKg(profile.aim), { signDisplay: "exceptZero" })} ${units.weight}`,
                  })} `}
                {personal
                  ? t("onboarding.goals", {
                      energy: unitText(language, units, "energy", goals.kcal),
                      protein: goals.protein,
                      carbs: goals.carbs,
                      fat: goals.fat,
                    })
                  : t("goals.missing")}
              </Text>
            </>
          )}
          {(name === "diet" || name === "eating" || name === "health") && (
            <About profile={profile} part={name} c={c} />
          )}
          {name === "blood" && <BloodPanel c={c} />}
        </ScrollView>
        <EdgeFade top={insets.top} c={c} />
        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: insets.bottom + 8,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          {step > 0 ? (
            <Round label={t("onboarding.back")} c={c} onPress={() => setStep(step - 1)}>
              <Icon c={c.ink} d="M15 5l-7 7 7 7" />
            </Round>
          ) : (
            <View />
          )}
          <Prominent
            label={t(step === steps.length - 1 ? "onboarding.finish" : "onboarding.next")}
            c={c}
            onPress={() => (step === steps.length - 1 ? finish() : setStep(step + 1))}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Entries({
  docs,
  units,
  planned,
  c,
  onPick,
}: {
  docs: EntryDoc<"food">[];
  units: Units;
  planned: boolean;
  c: Palette;
  onPick: (entry: EntryDoc<"food">) => void;
}) {
  return (
    <View style={planned ? { opacity: 0.6 } : undefined}>
      {docs.map((doc) => (
        <Row key={doc.id} c={c} onPress={() => onPick(doc)}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[font("body"), { color: c.ink }]}>
              {doc.data.food.name}
            </Text>
            {doc.data.note ? (
              <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                {doc.data.note}
              </Text>
            ) : null}
          </View>
          <Text style={[font("body"), { color: c.dim }]}>
            {unitText(language, units, amountDimension(doc.data.food), doc.data.grams)}
          </Text>
          <Text style={[font("body"), { color: c.ink, minWidth: 80, textAlign: "right" }]}>
            {unitText(language, units, "energy", nutrientsOf(doc.data.food, doc.data.grams).kcal)}
          </Text>
        </Row>
      ))}
      <View style={{ flexDirection: "row", paddingVertical: 12 }}>
        <Text style={[font("body"), { color: c.ink, fontWeight: "600", flex: 1 }]}>
          {t("meal.total")}
        </Text>
        <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
          {unitText(language, units, "energy", total(docs).kcal)}
        </Text>
      </View>
    </View>
  );
}

let blsRows: BlsRow[] | undefined;

const shrinkPhoto = async (uri: string) => {
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
  const sized =
    scale < 1
      ? await ImageManipulator.manipulate(image)
          .resize({
            width: Math.round(image.width * scale),
            height: Math.round(image.height * scale),
          })
          .renderAsync()
      : image;
  const { base64 } = await sized.saveAsync({
    base64: true,
    compress: 0.8,
    format: SaveFormat.JPEG,
  });
  if (!base64) throw new Error("no photo");
  return `data:image/jpeg;base64,${base64}`;
};

function Shutter({
  c,
  onShot,
  onCancel,
}: {
  c: Palette;
  onShot: (photo: string | undefined) => void;
  onCancel: () => void;
}) {
  const camera = useRef<CameraView>(null);
  const shoot = async () => {
    const picture = await camera.current?.takePictureAsync().catch(() => undefined);
    onShot(picture && (await shrinkPhoto(picture.uri).catch(() => undefined)));
  };
  return (
    <>
      <CameraView ref={camera} style={{ height: 280, borderRadius: 12, overflow: "hidden" }} />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Button label={t("mealLog.photo")} c={c} onPress={() => void shoot()} />
        <Button label={t("cancel")} kind="secondary" c={c} onPress={onCancel} />
      </View>
    </>
  );
}

const useBls = () => {
  const [rows, setRows] = useState(blsRows);
  useEffect(() => {
    if (!rows) void loadBls().then((loaded) => setRows((blsRows = loaded)));
  }, [rows]);
  return rows;
};

function DescribeMeal({
  sentence: initial,
  day,
  meal,
  canUseAi,
  units,
  c,
  onLogged,
  onRecipe,
}: {
  sentence: string;
  day: string;
  meal: string;
  canUseAi: boolean;
  units: Units;
  c: Palette;
  onLogged: () => void;
  onRecipe: (draft: Recipe) => void;
}) {
  const [sentence, setSentence] = useState(initial);
  const [photo, setPhoto] = useState<string>();
  const [shooting, setShooting] = useState(false);
  const [questions, setQuestions] = useState<MealQuestion[]>([]);
  const [items, setItems] = useState<(MealItem & { id: string })[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dish, setDish] = useState<{ name?: string; servings?: number }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<"empty" | "unavailable">();
  const [permission, requestPermission] = useCameraPermissions();
  const run = async (refine: boolean) => {
    setBusy(true);
    setFailed(undefined);
    let reply: string;
    try {
      reply = await askAi(
        mealEstimateChat(
          {
            sentence,
            imageDataUrl: photo,
            ...(refine && {
              previous: items,
              answers: questions.map((q) => ({
                question: q.question,
                answer: answers[q.id] ?? "",
              })),
            }),
          },
          language,
        ),
      );
    } catch {
      setBusy(false);
      setFailed("unavailable");
      return;
    }
    const next = parseMealEstimate(reply);
    setBusy(false);
    if (!next?.items.length) {
      setFailed("empty");
      return;
    }
    setItems(next.items.map((item) => ({ ...item, id: newId() })));
    setDish({
      ...(next.name && { name: next.name }),
      ...(next.servings && { servings: next.servings }),
    });
    setQuestions(next.questions);
    setAnswers({});
  };
  const editItem = (id: string, patch: Partial<MealItem>) =>
    setItems((cur) => cur.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const toRecipe = () =>
    onRecipe({
      kind: "recipe",
      name: dish.name || sentence.trim().split("\n")[0]?.slice(0, 80) || t("recipe.new"),
      items: items.map(({ food, grams }) => ({ food, grams })),
      servings: dish.servings ?? 1,
    });
  const log = () => {
    for (const { food, grams, note } of items)
      void store.put({ kind: "food", day, meal, food, grams, ...(note && { note }) });
    onLogged();
  };
  const caption = [font("caption"), { color: c.dim }];
  const cameraDenied = permission?.granted === false && !permission.canAskAgain;
  return (
    <View style={{ gap: 16 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("mealLog.hint")}</Text>
      <View style={{ gap: 4 }}>
        <Text style={caption}>{t("mealLog.sentence")}</Text>
        <TextInput
          accessibilityLabel={t("mealLog.sentence")}
          placeholder={t("mealLog.placeholder")}
          placeholderTextColor={c.dim}
          multiline
          value={sentence}
          onChangeText={setSentence}
          style={[fieldStyle(c), { minHeight: 96, textAlignVertical: "top" }]}
        />
      </View>
      {shooting ? (
        <View style={{ gap: 12 }}>
          <Shutter
            c={c}
            onShot={(shot) => {
              setShooting(false);
              if (shot) setPhoto(shot);
              else setFailed("empty");
            }}
            onCancel={() => setShooting(false)}
          />
        </View>
      ) : photo ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Tap
            accessibilityLabel={t("photos.view")}
            onPress={() => openImageViewer({ uri: photo, title: t("mealLog.photo") })}
          >
            <Image source={{ uri: photo }} style={{ width: 80, height: 80, borderRadius: 12 }} />
          </Tap>
          <Button
            label={t("mealLog.removePhoto")}
            kind="secondary"
            c={c}
            onPress={() => setPhoto(undefined)}
          />
        </View>
      ) : (
        !cameraDenied && (
          <Button
            label={t("mealLog.photo")}
            kind="secondary"
            c={c}
            onPress={async () =>
              setShooting(permission?.granted || (await requestPermission()).granted)
            }
          />
        )
      )}
      {cameraDenied && <Text style={caption}>{t("food.cameraDenied")}</Text>}
      {!canUseAi && <ServiceWarning text={t("mealLog.needsAi")} c={c} />}
      <Button
        label={busy ? t("mealLog.estimating") : t("mealLog.estimate")}
        kind={items.length ? "secondary" : "primary"}
        disabled={!canUseAi || busy || (!sentence.trim() && !photo)}
        c={c}
        onPress={() => void run(false)}
      />
      {failed && (
        <ServiceWarning
          text={t(failed === "unavailable" ? "service.aiUnavailable" : "mealLog.failed")}
          c={c}
        />
      )}
      {questions.length > 0 && (
        <View style={{ gap: 12 }}>
          <Text style={caption}>{t("mealLog.questions")}</Text>
          {questions.map((q) => (
            <View key={q.id} style={{ gap: 8 }}>
              <Text style={[font("body"), { color: c.ink }]}>{q.question}</Text>
              {q.options.length > 0 && (
                <Segmented
                  options={q.options}
                  value={answers[q.id]}
                  cols={2}
                  name={q.question}
                  label={(option) => option}
                  c={c}
                  onPick={(option) => setAnswers((cur) => ({ ...cur, [q.id]: option }))}
                />
              )}
              <TextInput
                accessibilityLabel={`${q.question} ${t("mealLog.ownAnswer")}`}
                placeholder={t("mealLog.ownAnswer")}
                placeholderTextColor={c.dim}
                value={q.options.includes(answers[q.id] ?? "") ? "" : (answers[q.id] ?? "")}
                onChangeText={(answer) => setAnswers((cur) => ({ ...cur, [q.id]: answer }))}
                style={fieldStyle(c)}
              />
            </View>
          ))}
          <Button
            label={busy ? t("mealLog.estimating") : t("mealLog.refine")}
            kind="secondary"
            disabled={busy || !questions.some((q) => answers[q.id]?.trim())}
            c={c}
            onPress={() => void run(true)}
          />
        </View>
      )}
      {items.length > 0 && (
        <View>
          <Text style={caption}>{t("mealLog.items")}</Text>
          {items.map((item) => (
            <View
              key={item.id}
              style={{ gap: 4, paddingVertical: 8, borderBottomWidth: 1, borderColor: c.line }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TextInput
                  accessibilityLabel={t("food.name")}
                  value={item.food.name}
                  onChangeText={(name) => editItem(item.id, { food: { ...item.food, name } })}
                  style={[
                    font("body"),
                    { flex: 1, color: c.ink, paddingVertical: 4, paddingHorizontal: 0 },
                  ]}
                />
                <Tap
                  accessibilityLabel={t("mealLog.remove", { name: item.food.name })}
                  onPress={() => setItems((cur) => cur.filter((it) => it !== item))}
                  style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon c={c.dim} d="M6 6l12 12M18 6 6 18" size={18} />
                </Tap>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={[caption, { flex: 1 }]}>
                  {unitText(language, units, "energy", nutrientsOf(item.food, item.grams).kcal)}
                  {item.note && ` · ${item.note}`}
                </Text>
                <TextInput
                  accessibilityLabel={t("food.amount", { unit: units[amountDimension(item.food)] })}
                  keyboardType="decimal-pad"
                  defaultValue={
                    item.grams ? unitInput(units, amountDimension(item.food), item.grams) : ""
                  }
                  onChangeText={(text) =>
                    editItem(item.id, {
                      grams: fromUnit(units, amountDimension(item.food), parseAmount(text) ?? 0),
                    })
                  }
                  style={[fieldStyle(c), { width: 80, textAlign: "right" }]}
                />
                <Text style={[font("body"), { color: c.dim, width: 40 }]}>
                  {units[amountDimension(item.food)]}
                </Text>
              </View>
            </View>
          ))}
          <View style={{ marginTop: 16 }}>
            <Button
              label={t("mealLog.log", { count: items.length })}
              disabled={items.some((it) => !it.grams || !it.food.name.trim())}
              c={c}
              onPress={log}
            />
            <Button
              label={t("mealLog.saveRecipe")}
              kind="secondary"
              c={c}
              disabled={items.length === 0}
              onPress={toRecipe}
            />
          </View>
        </View>
      )}
    </View>
  );
}

function AddFood({
  docs,
  units,
  title,
  meal,
  day,
  query: initial,
  c,
  onPick,
  onNew,
  onDescribe,
  onRecipe,
  onDone,
}: {
  docs: Doc<Data>[];
  units: Units;
  title: string;
  meal: string;
  day: string;
  query: string;
  c: Palette;
  onPick: (food: Food, query: string) => void;
  onDescribe: (sentence: string) => void;
  onNew: (name: string) => void;
  onRecipe: (name: string) => void;
  onDone: () => void;
}) {
  const [query, setQuery] = useState(initial);
  const rows = useBls();
  const [off, setOff] = useState<{ query: string; hits?: (Food | OffHit)[] }>();
  const [picked, setPicked] = useState<{ source: string; failed?: true }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [list, setList] = useState<(typeof lists)[number]>("food.frequent");
  const [added, setAdded] = useState<string[]>([]);
  const typing = useKeyboardState((state) => state.isVisible);
  const q = query.trim();
  useEffect(() => {
    const timer =
      q.length >= offMinLength &&
      setTimeout(
        () =>
          searchOnline(q, language, server).then(
            (hits) => setOff({ query: q, hits }),
            () => setOff({ query: q }),
          ),
        800,
      );
    return () => clearTimeout(timer || undefined);
  }, [q]);
  const searching = q.length >= offMinLength && off?.query !== q;
  const offHits = off?.query === q ? off.hits : [];
  const log = foodLog(docs);
  const recent = log.recent(q);
  const found = uniqueFoods<Food | OffHit>([
    ...recent,
    ...recipeFoods(docs, q),
    ...(rows ? searchBls(rows, q, language) : []),
    ...(offHits ?? []),
  ]);
  const rest = found.slice(recent.length);
  const sections: [Key | undefined, (Food | OffHit)[]][] = q
    ? [
        ["food.recentTitle", found.slice(0, recent.length)],
        ["food.recipesTitle", rest.filter((item) => item.source?.startsWith("recipe:"))],
        ["food.resultsTitle", rest.filter((item) => !item.source?.startsWith("recipe:"))],
      ]
    : [
        [
          undefined,
          list === "food.frequent"
            ? log.frequent
            : list === "food.recentTitle"
              ? log.recent()
              : recipeFoods(docs, ""),
        ],
      ];
  const pick = (item: Food | OffHit) => {
    if ("per100g" in item) return onPick(item, query);
    const failed = () => setPicked({ source: item.source, failed: true });
    setPicked({ source: item.source });
    offFood(item).then((food) => (food ? onPick(food, query) : failed()), failed);
  };
  const usual = (food: Food) => log.usual(food) ?? food.serving ?? 100;
  const quick = (food: Food) => {
    void store.put({ kind: "food", day, meal, food, grams: usual(food) });
    haptic("success");
    setAdded((keys) => [...keys, foodKey(food)]);
    setQuery("");
  };
  const detail = (item: OffHit) =>
    picked?.source !== item.source ? t("food.off") : picked.failed ? t("food.offMissing") : "…";
  const note = [font("caption"), { color: c.dim, marginTop: 16 }];
  const canScan = !(permission?.granted === false && !permission.canAskAgain);
  return (
    <Page
      title={title}
      c={c}
      footer={
        !typing && (
          <Prominent
            label={added.length ? `${t("food.done")} (${added.length})` : t("food.done")}
            c={c}
            onPress={onDone}
          />
        )
      }
    >
      <View
        style={[
          fieldStyle(c),
          { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 0 },
        ]}
      >
        <Icon c={c.dim} d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4" size={18} />
        <TextInput
          accessibilityLabel={t("food.search")}
          placeholder={t("food.search")}
          placeholderTextColor={c.dim}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          style={{ flex: 1, fontSize: type.body[0], minHeight: 48, color: c.ink }}
        />
        {canScan && (
          <Tap
            accessibilityLabel={t(scanning ? "close" : "food.scan")}
            onPress={async () =>
              setScanning(!scanning && (permission?.granted || (await requestPermission()).granted))
            }
            style={{ padding: 8, marginRight: -8 }}
          >
            <Icon
              c={scanning ? c.accent : c.ink}
              d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10.5 8v8M14 8v8M17 8v8"
            />
          </Tap>
        )}
      </View>
      {!canScan && <Text style={note}>{t("food.cameraDenied")}</Text>}
      {scanning && (
        <CameraView
          barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
          onBarcodeScanned={({ data }) => {
            setScanning(false);
            setQuery(data);
          }}
          style={{ height: 240, marginTop: 12, borderRadius: 12, overflow: "hidden" }}
        />
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 }}>
        <Button label={`+ ${t("food.new")}`} c={c} kind="secondary" onPress={() => onNew(q)} />
        <Button label={`+ ${t("recipe.new")}`} kind="secondary" c={c} onPress={() => onRecipe(q)} />
        <Button label={t("mealLog.button")} kind="secondary" c={c} onPress={() => onDescribe(q)} />
      </View>
      {!q && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -16, marginTop: 16 }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        >
          {lists.map((key) => (
            <Chip
              key={key}
              label={t(key)}
              pressed={key === list}
              c={c}
              onPress={() => setList(key)}
            />
          ))}
        </ScrollView>
      )}
      <View style={{ marginVertical: 16 }}>
        {sections.map(
          ([heading, items]) =>
            items.length > 0 && (
              <View key={heading ?? list} style={{ marginTop: 8 }}>
                {heading && <Text style={[font("caption"), { color: c.dim }]}>{t(heading)}</Text>}
                {items.map((item) => {
                  const food = "per100g" in item ? item : undefined;
                  const grams = food && usual(food);
                  const done = food && added.includes(foodKey(food));
                  return (
                    <View
                      key={item.source ?? item.name}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        borderBottomWidth: 1,
                        borderColor: c.line,
                      }}
                    >
                      <Tap
                        onPress={() => pick(item)}
                        style={{
                          flex: 1,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 12,
                          paddingVertical: 12,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text numberOfLines={2} style={[font("body"), { color: c.ink }]}>
                            {item.name}
                          </Text>
                          <Text style={[font("caption"), { color: c.dim }]}>
                            {"per100g" in item
                              ? unitText(language, units, amountDimension(item), usual(item))
                              : detail(item)}
                          </Text>
                        </View>
                        {food && grams && (
                          <Text style={[font("body"), { color: c.ink }]}>
                            {unitText(language, units, "energy", nutrientsOf(food, grams).kcal)}
                          </Text>
                        )}
                      </Tap>
                      {food && grams && (
                        <GlassTap
                          accessibilityLabel={t(done ? "food.added" : "food.quickAdd", {
                            food: food.name,
                            amount: unitText(language, units, amountDimension(food), grams),
                          })}
                          onPress={() => quick(food)}
                          c={c}
                          tint={done ? c.accent : undefined}
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon
                            c={done ? "#ffffff" : c.ink}
                            d={done ? "M5 12l5 5L20 7" : "M12 5v14M5 12h14"}
                          />
                        </GlassTap>
                      )}
                    </View>
                  );
                })}
              </View>
            ),
        )}
        {sections.every(([, items]) => !items.length) && !searching && (
          <Text style={[font("body"), { color: c.dim, marginTop: 8 }]}>
            {t(q ? "food.none" : "food.recent")}
          </Text>
        )}
        {searching && <Text style={note}>{t("food.offSearching")}</Text>}
        {!searching && !offHits && (
          <View style={{ marginTop: 8 }}>
            <ServiceWarning text={t("service.offUnavailable")} c={c} />
          </View>
        )}
      </View>
      <Text style={note}>{t("food.sources")}</Text>
    </Page>
  );
}

function RecipeForm({
  doc,
  docs,
  units,
  c,
  onLog,
  onDeleted,
}: {
  doc: Doc<Recipe>;
  docs: Doc<Data>[];
  units: Units;
  c: Palette;
  onLog: (food: Food) => void;
  onDeleted: () => void;
}) {
  const [query, setQuery] = useState("");
  const rows = useBls();
  const recipe = doc.data;
  const put = (patch: Partial<Recipe>) => void store.put({ ...recipe, ...patch }, doc.id);
  const q = query.trim();
  const found = q
    ? uniqueFoods([
        ...recipeFoods(docs, q),
        ...foodLog(docs).recent(q),
        ...(rows ? searchBls(rows, q, language, 10) : []),
      ])
        .filter((food) => food.source !== `recipe:${doc.id}`)
        .slice(0, 10)
    : [];
  const food = recipeFood(doc.id, recipe);
  const serving = nutrientsOf(food, food.serving ?? 0);
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <View style={{ gap: 12 }}>
      <TextField
        label={t("recipe.name")}
        value={recipe.name}
        parse={(text) => text.trim()}
        c={c}
        onChange={(name) => name && put({ name })}
      />
      <View style={grid}>
        <NumberField
          label={t("recipe.servings")}
          units={units}
          value={recipe.servings}
          onChange={(servings) => servings && put({ servings })}
          c={c}
        />
        <NumberField
          label={t("recipe.cooked", { unit: units.mass })}
          units={units}
          dimension="mass"
          value={recipe.cookedGrams}
          {...(rawGrams(recipe) > 0 && { placeholder: rawGrams(recipe) })}
          onChange={(cookedGrams) => put({ cookedGrams })}
          c={c}
        />
      </View>
      <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("recipe.items")}</Text>
      {recipe.items.map((item, i) => (
        <View
          key={item.food.source ?? item.food.name}
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 8,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderColor: c.line,
          }}
        >
          <Text
            numberOfLines={2}
            style={[font("body"), { color: c.ink, flex: 1, paddingBottom: 12 }]}
          >
            {item.food.name}
          </Text>
          <View style={{ width: 112, flexDirection: "row" }}>
            <NumberField
              label={units.mass}
              units={units}
              dimension="mass"
              value={item.grams}
              onChange={(grams) =>
                grams && put({ items: recipe.items.map((x, j) => (j === i ? { ...x, grams } : x)) })
              }
              c={c}
            />
          </View>
          <Tap
            accessibilityLabel={t("recipe.remove", { name: item.food.name })}
            onPress={() =>
              undo.change(doc, { ...recipe, items: recipe.items.filter((_, j) => j !== i) })
            }
            style={{ padding: 10 }}
          >
            <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
          </Tap>
        </View>
      ))}
      <TextInput
        accessibilityLabel={t("recipe.add")}
        placeholder={t("recipe.add")}
        placeholderTextColor={c.dim}
        value={query}
        onChangeText={setQuery}
        style={fieldStyle(c)}
      />
      {found.length > 0 && (
        <View>
          {found.map((item) => (
            <Row
              key={item.source ?? item.name}
              c={c}
              onPress={() => {
                if (
                  recipe.items.some(
                    (x) => (x.food.source ?? x.food.name) === (item.source ?? item.name),
                  )
                )
                  return;
                put({ items: [...recipe.items, { food: item, grams: 100 }] });
                setQuery("");
              }}
            >
              <Text numberOfLines={2} style={[font("body"), { color: c.ink, flex: 1 }]}>
                {item.name}
              </Text>
              <Text style={[font("body"), { color: c.dim }]}>
                {unitText(language, units, "energy", item.per100g.kcal)} / {per100(item)}
              </Text>
            </Row>
          ))}
        </View>
      )}
      {food.serving !== undefined && (
        <View style={{ marginTop: 20, gap: 4 }}>
          <Text style={[font("body"), { color: c.dim }]}>
            {t("recipe.perServing", { amount: unitText(language, units, "mass", food.serving) })}
          </Text>
          <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
            {unitText(language, units, "energy", serving.kcal)}
          </Text>
          <Text style={[font("body"), { color: c.dim }]}>
            {macros
              .map((m) => `${t(`macro.${m}`)} ${Math.round(serving[m]).toLocaleString(language)} g`)
              .join("   ")}
          </Text>
        </View>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
        <Button
          label={t("recipe.log")}
          c={c}
          disabled={!food.serving}
          onPress={() => onLog(food)}
        />
        <Button
          label={t("recipe.delete")}
          kind="remove"
          c={c}
          onPress={() => {
            undo.change(doc);
            onDeleted();
          }}
        />
      </View>
      <Text style={[font("caption"), { color: c.dim }]}>{t("recipe.hint")}</Text>
    </View>
  );
}

function NewFood({
  name: initial,
  food: editing,
  units,
  c,
  onDone,
}: {
  name: string;
  food?: Food;
  units: Units;
  c: Palette;
  onDone: (food: Food) => void | Promise<void>;
}) {
  const code = barcodeOf(initial);
  const [name, setName] = useState(code ? "" : initial);
  const [values, setValues] = useState<{ [N in Nutrient]?: string }>(() =>
    editing ? foodInput(editing, units) : {},
  );
  const [more, setMore] = useState(false);
  const [state, setState] = useState<"busy" | "failed">();
  const [offState, setOffState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const parsed = parseFood(name, values, units, code);
  const food = parsed && editing?.source ? { ...parsed, source: editing.source } : parsed;
  const offCode =
    code ??
    (editing?.source?.startsWith("barcode:") ? barcodeOf(editing.source.slice(8)) : undefined);
  const signedIn = !!configured?.state().session;
  const submitOff = () => {
    if (!food || !offCode || !configured || !signedIn || offState === "sending") return;
    setOffState("sending");
    void configured
      .publishOffProduct({ ...food, source: `barcode:${offCode}` })
      .then((ok) => setOffState(ok ? "sent" : "failed"))
      .catch(() => setOffState("failed"));
  };
  const submit = () => {
    if (!food) return;
    setState("busy");
    Promise.resolve(onDone(food)).then(
      () => setState(undefined),
      () => setState("failed"),
    );
  };
  const input = (n: Nutrient, label: string) => (
    <View key={n} style={{ width: "47%", gap: 4 }}>
      <Text style={[font("caption"), { color: c.dim }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        placeholder={main.some((m) => m === n) ? "0" : "–"}
        placeholderTextColor={c.dim}
        value={values[n] ?? ""}
        onChangeText={(text) => setValues({ ...values, [n]: text })}
        style={fieldStyle(c)}
      />
    </View>
  );
  const grid = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <View style={{ gap: 12 }}>
      <Text style={[font("caption"), { color: c.dim }]}>{t("food.name")}</Text>
      <TextInput
        autoFocus
        accessibilityLabel={t("food.name")}
        value={name}
        onChangeText={setName}
        style={fieldStyle(c)}
      />
      <Text style={[font("body"), { color: c.dim, marginTop: 12 }]}>{t("food.per100g")}</Text>
      <View style={grid}>
        {main.map((n) => input(n, n === "kcal" ? units.energy : `${t(`macro.${n}`)} (g)`))}
      </View>
      <Tap
        accessibilityRole="button"
        accessibilityState={{ expanded: more }}
        onPress={() => setMore(!more)}
        style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 8 }}
      >
        <Text style={[font("body"), { color: c.dim }]}>{t("food.more")}</Text>
        <View style={{ transform: [{ rotate: more ? "90deg" : "0deg" }] }}>
          <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
        </View>
      </Tap>
      {more && (
        <View style={grid}>
          {extras.map((n) => input(n, `${t(`nutrient.${n}`)} (${nutrients[n].unit})`))}
        </View>
      )}
      <Button
        label={t(editing ? "food.save" : "food.next")}
        c={c}
        disabled={!food || state === "busy"}
        onPress={submit}
      />
      {state === "failed" && (
        <Text style={[font("body"), { color: colors.danger }]}>{t("food.editFailed")}</Text>
      )}
      {server && offCode && (
        <View
          style={{
            marginTop: 8,
            backgroundColor: c.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 16,
            gap: 8,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
            {t("food.offTitle")}
          </Text>
          {food && (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("food.offSummary", {
                code: offCode,
                name: food.name,
                kcal: unitText(language, units, "energy", food.per100g.kcal),
                protein: Math.round(food.per100g.protein),
                carbs: Math.round(food.per100g.carbs),
                fat: Math.round(food.per100g.fat),
              })}
            </Text>
          )}
          {!signedIn ? (
            <Text style={[font("caption"), { color: c.dim }]}>{t("food.offNotSignedIn")}</Text>
          ) : (
            <View style={{ gap: 8, alignItems: "flex-start" }}>
              <Button
                label={t(
                  offState === "sending"
                    ? "food.offSending"
                    : offState === "failed"
                      ? "food.offRetry"
                      : "food.offSubmit",
                )}
                kind="secondary"
                disabled={!food || offState === "sending"}
                c={c}
                onPress={submitOff}
              />
              {offState === "sent" && (
                <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
                  {t("food.offSent")}
                </Text>
              )}
              {offState === "failed" && (
                <Text style={[font("caption"), { color: colors.danger, fontWeight: "600" }]}>
                  {t("food.offSubmitFailed")}
                </Text>
              )}
            </View>
          )}
        </View>
      )}
      {server && !offCode && (
        <Text style={[font("caption"), { color: c.dim }]}>
          {t(editing ? "food.editHint" : "food.shared")}
        </Text>
      )}
    </View>
  );
}

function Amount({
  food,
  settings,
  title,
  meal: initialMeal,
  day: initialDay,
  grams,
  note: initialNote,
  social: initialSocial,
  editing,
  c,
  onSave,
  onAskCoach,
  onEdit,
  onRecipe,
  onDelete,
}: {
  food: Food;
  settings: Settings;
  title: string;
  meal: string;
  day: string;
  grams: number | undefined;
  note?: string | undefined;
  social?: true | undefined;
  editing: boolean;
  c: Palette;
  onSave: (
    grams: number,
    meal: string,
    day: string,
    extra: {
      note: string;
      social: boolean;
      leftoverGrams: number;
      cookedFactor: number | undefined;
    },
  ) => void;
  onAskCoach?: ((prompt: string) => void) | undefined;
  onEdit: (() => void) | undefined;
  onRecipe: (() => void) | undefined;
  onDelete: (() => void) | undefined;
}) {
  const { units } = settings;
  const d = amountDimension(food);
  const [text, setText] = useState(unitInput(units, d, grams ?? food.serving ?? 100));
  const [meal, setMeal] = useState(initialMeal);
  const [day, setDay] = useState(initialDay);
  const [note, setNote] = useState(initialNote ?? "");
  const [social, setSocial] = useState(!!initialSocial);
  const [weightMode, setWeightMode] = useState<"raw" | "cooked">("raw");
  const [manualMode, setManualMode] = useState(false);
  const [cookedPreset, setCookedPreset] = useState(() => inferCookedPreset(food.name, initialNote));
  const [shareId, setShareId] = useState<PortionShareId>("all");
  const [manualShare, setManualShare] = useState(false);
  const [examples, setExamples] = useState(false);
  const meals = [...new Set([...settings.meals.filter((m) => !m.removed).map((m) => m.id), meal])];
  const value = parseAmount(text);
  const enteredGrams = fromUnit(units, d, value ?? 0);
  const cooked = d === "mass" && weightMode === "cooked";
  const factor = cooked ? cookedFactorOf(cookedPreset) : undefined;
  const baseGrams = toBaseGrams(enteredGrams, factor);
  const shareValue = portionShares.find((s) => s.id === shareId)?.share ?? 1;
  const split = editing
    ? { eatenGrams: baseGrams, remainingGrams: 0 }
    : splitBatch(baseGrams, shareValue);
  const n = nutrientsOf(food, split.eatenGrams);
  const handleNoteChange = (nextNote: string) => {
    setNote(nextNote);
    if (d === "mass") {
      if (!manualMode) setWeightMode(noteMentionsCooked(nextNote) ? "cooked" : "raw");
      if (noteMentionsCooked(nextNote))
        setCookedPreset((preset) => inferCookedPreset(food.name, nextNote) ?? preset);
    }
    if (!editing && !manualShare) {
      setShareId(parseShareFromNote(nextNote) ?? "all");
    }
  };
  const submit = () =>
    value &&
    split.eatenGrams > 0 &&
    onSave(split.eatenGrams, meal, day, {
      note,
      social,
      leftoverGrams: split.remainingGrams,
      cookedFactor: factor,
    });
  const label = t("food.amount", { unit: units[d] });
  const dim = [font("caption"), { color: c.dim }];
  const dietWarn = dietWarning(food, profileOf(store.docs()).diet);
  return (
    <Page
      title={title}
      c={c}
      footer={
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <TextInput
              accessibilityLabel={label}
              keyboardType="decimal-pad"
              value={text}
              onChangeText={setText}
              onSubmitEditing={submit}
              selectTextOnFocus
              style={[fieldStyle(c), { width: 96, fontSize: type.title[0], fontWeight: "600" }]}
            />
            <Text style={[font("body"), { color: c.dim }]}>{units[d]}</Text>
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {quickAmounts(food).map((amount) => (
                <Chip
                  key={amount}
                  label={
                    amount === food.serving
                      ? t("food.serving", { amount: unitText(language, units, d, amount) })
                      : unitText(language, units, d, amount)
                  }
                  pressed={value !== undefined && fromUnit(units, d, value) === amount}
                  c={c}
                  onPress={() => setText(unitInput(units, d, amount))}
                />
              ))}
            </ScrollView>
          </View>
          {onDelete && (
            <GlassTap
              accessibilityRole="button"
              onPress={onDelete}
              c={c}
              style={{
                minHeight: 48,
                borderRadius: 24,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[font("body"), { color: colors.danger, fontWeight: "600" }]}>
                {t("food.delete")}
              </Text>
            </GlassTap>
          )}
          <Prominent label={t(editing ? "food.save" : "food.add")} c={c} onPress={submit} />
        </>
      }
    >
      {dietWarn && (
        <View
          style={{
            borderRadius: 12,
            borderWidth: 1,
            borderColor: mix(colors.danger, c.bg, 0.7),
            backgroundColor: mix(colors.danger, c.bg, 0.9),
            paddingHorizontal: 12,
            paddingVertical: 8,
            marginBottom: 4,
          }}
        >
          <Text style={[font("caption"), { color: colors.danger, fontWeight: "600" }]}>
            {t(`food.dietWarn.${dietWarn}`)}
          </Text>
        </View>
      )}
      <View style={{ flexDirection: "row", marginTop: -8 }}>
        {(
          [
            ["nutrient.kcal", unitText(language, units, "energy", n.kcal), c.ink],
            ["macro.carbs", `${Math.round(n.carbs).toLocaleString(language)} g`, colors.carbs],
            [
              "macro.protein",
              `${Math.round(n.protein).toLocaleString(language)} g`,
              colors.protein,
            ],
            ["macro.fat", `${Math.round(n.fat).toLocaleString(language)} g`, colors.fat],
          ] as const
        ).map(([key, shown, color]) => (
          <View key={key} style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[font("title"), { color, fontWeight: "600" }]}>
              {shown}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={dim}>
              {t(key)}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[dim, { marginTop: 32, marginBottom: 8 }]}>{t("food.meal")}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      >
        {meals.map((id) => (
          <Chip
            key={id}
            label={mealName(t, settings, id)}
            pressed={id === meal}
            c={c}
            onPress={() => setMeal(id)}
          />
        ))}
      </ScrollView>
      <Text style={[dim, { marginTop: 24, marginBottom: 8 }]}>{t("food.day")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Round label={t("day.previous")} c={c} onPress={() => setDay(shiftDay(day, -1))}>
          <Icon c={c.ink} d="M15 5l-7 7 7 7" />
        </Round>
        <Text
          accessibilityLiveRegion="polite"
          style={[font("body"), { color: c.ink, fontWeight: "600", flex: 1, textAlign: "center" }]}
        >
          {longDate(day)}
        </Text>
        <Round label={t("day.next")} c={c} onPress={() => setDay(shiftDay(day, 1))}>
          <Icon c={c.ink} d="M9 5l7 7-7 7" />
        </Round>
      </View>
      <View style={{ marginTop: 24, gap: 6 }}>
        <Text style={dim}>{t("leftover.note")}</Text>
        <TextInput
          accessibilityLabel={t("leftover.note")}
          placeholder={t("leftover.notePlaceholder")}
          placeholderTextColor={c.dim}
          value={note}
          onChangeText={handleNoteChange}
          style={fieldStyle(c)}
        />
      </View>
      <View style={{ marginTop: 12, flexDirection: "row" }}>
        <Chip label={t("food.social")} pressed={social} c={c} onPress={() => setSocial(!social)} />
      </View>
      {d === "mass" && (
        <View style={{ marginTop: 20, gap: 10 }}>
          <Text style={dim}>{t("leftover.weightMode")}</Text>
          <Segmented
            options={["raw", "cooked"] as const}
            value={weightMode}
            label={(mode) => t(mode === "cooked" ? "leftover.weightCooked" : "leftover.weightRaw")}
            c={c}
            onPick={(mode) => {
              setManualMode(true);
              setWeightMode(mode);
            }}
          />
          {cooked && (
            <>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {cookedPresets.map((preset) => (
                  <Chip
                    key={preset.id}
                    label={t(`leftover.preset.${preset.id}`)}
                    pressed={cookedPreset === preset.id}
                    c={c}
                    onPress={() => setCookedPreset(preset.id)}
                  />
                ))}
              </View>
              {!!factor && enteredGrams > 0 && (
                <Text style={dim}>
                  {t("leftover.converted", {
                    cooked: unitText(language, units, d, enteredGrams),
                    base: unitText(language, units, d, baseGrams),
                  })}
                </Text>
              )}
            </>
          )}
        </View>
      )}
      {!editing && (
        <View style={{ marginTop: 20, gap: 8 }}>
          <Text style={dim}>{t("leftover.share")}</Text>
          <Segmented
            options={portionShares.map((s) => s.id)}
            value={shareId}
            label={(id) => t(`leftover.share.${id}`)}
            c={c}
            onPick={(id) => {
              setManualShare(true);
              setShareId(id);
            }}
          />
          {split.remainingGrams > 0 && (
            <Text style={dim}>
              {t("leftover.splitPreview", {
                eaten: unitText(language, units, d, split.eatenGrams),
                rest: unitText(language, units, d, split.remainingGrams),
              })}
            </Text>
          )}
        </View>
      )}
      {onAskCoach && note.trim() && value ? (
        <View style={{ marginTop: 16, flexDirection: "row" }}>
          <Button
            label={t("leftover.askCoach")}
            kind="secondary"
            c={c}
            onPress={() =>
              onAskCoach(
                t("leftover.coachPrompt", {
                  amount: unitText(language, units, d, enteredGrams),
                  food: food.name,
                  note: note.trim(),
                }),
              )
            }
          />
        </View>
      ) : null}
      <Text
        accessibilityRole="header"
        style={[
          font("title"),
          { color: c.ink, fontWeight: "600", marginTop: 40, marginBottom: 16 },
        ]}
      >
        {t("details.facts")}
      </Text>
      <NutritionTable values={n} units={units} c={c} />
      <View style={{ marginTop: 24 }}>
        <Row c={c} onPress={() => setExamples(true)}>
          <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{t("serving.title")}</Text>
          <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
        </Row>
      </View>
      {(onEdit || onRecipe) && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
          {onEdit && (
            <Button label={t("food.editValues")} c={c} kind="secondary" onPress={onEdit} />
          )}
          {onRecipe && (
            <Button label={t("recipe.edit")} c={c} kind="secondary" onPress={onRecipe} />
          )}
        </View>
      )}
      <Sheet
        open={examples}
        title={t("serving.title")}
        c={c}
        full
        onClose={() => setExamples(false)}
      >
        <Text style={[font("body"), { color: c.dim, marginBottom: 16 }]}>{t("serving.intro")}</Text>
        <View style={{ borderRadius: 16, paddingHorizontal: 16, backgroundColor: c.surface }}>
          {servingExamples.map(({ key, image }, i) => (
            <View
              key={key}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 12,
                borderTopWidth: i ? 1 : 0,
                borderColor: c.line,
              }}
            >
              <Image source={image} style={{ width: 64, height: 64, borderRadius: 12 }} />
              <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{t(key)}</Text>
            </View>
          ))}
        </View>
      </Sheet>
    </Page>
  );
}

function Picked({
  values,
  goals,
  settings,
  c,
  onDetails,
}: {
  values: Nutrients;
  goals: Record<Main, number>;
  settings: Settings;
  c: Palette;
  onDetails: () => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      <Tap
        accessibilityRole="button"
        onPress={onDetails}
        style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44 }}
      >
        <Text style={[font("body"), { color: c.dim, flex: 1 }]}>{t("nutrients.title")}</Text>
        <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
          {t("details.title")}
        </Text>
        <Icon c={c.dim} d="M9 6l6 6-6 6" size={16} />
      </Tap>
      {shownExtras(settings).map((n) => (
        <NutrientBar key={n} n={n} value={values[n]} goals={goals} units={settings.units} c={c} />
      ))}
    </View>
  );
}

function DayDetails({
  foods,
  eaten,
  goals,
  settings,
  meal,
  c,
  onMeal,
}: {
  foods: EntryDoc<"food">[];
  eaten: Nutrients;
  goals: Record<Main, number>;
  settings: Settings;
  meal: string;
  c: Palette;
  onMeal: (meal: string) => void;
}) {
  const { units } = settings;
  const inMeal = total(foods.filter((doc) => doc.data.meal === meal));
  const split = macroSplit(eaten);
  const target = macroSplit(goals);
  const heading = (key: Key) => (
    <Text
      accessibilityRole="header"
      style={[font("title"), { color: c.ink, fontWeight: "600", marginTop: 40, marginBottom: 16 }]}
    >
      {t(key)}
    </Text>
  );
  const bars = (values: Nutrients) => (
    <View style={{ gap: 16 }}>
      {main.map((n) => (
        <NutrientBar key={n} n={n} value={values[n]} goals={goals} units={units} c={c} />
      ))}
    </View>
  );
  return (
    <View style={{ marginTop: -40 }}>
      {heading("details.day")}
      {bars(eaten)}
      {heading("details.meals")}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      >
        {settings.meals
          .filter((m) => !m.removed)
          .map(({ id }) => (
            <Chip
              key={id}
              label={mealName(t, settings, id)}
              pressed={id === meal}
              c={c}
              onPress={() => onMeal(id)}
            />
          ))}
      </ScrollView>
      <View style={{ marginTop: 16 }}>{bars(inMeal)}</View>
      {heading("details.split")}
      {(
        [
          ["details.eaten", eaten],
          ["details.goal", goals],
        ] as const
      ).map(([key, values]) => (
        <View
          key={key}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}
        >
          <Text style={[font("caption"), { color: c.dim, width: 64 }]}>{t(key)}</Text>
          <View style={{ flex: 1, marginTop: -6 }}>
            {macroSplit(values) ? (
              <MacroSplit values={values} />
            ) : (
              <Text style={[font("caption"), { color: c.dim }]}>–</Text>
            )}
          </View>
        </View>
      ))}
      <View style={{ flexDirection: "row", gap: 16, marginTop: 4 }}>
        {macros.map((m) => (
          <View key={m} style={{ flex: 1, flexDirection: "row", gap: 6 }}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                marginTop: 6,
                backgroundColor: colors[m],
              }}
            />
            <View>
              <Text style={[font("caption"), { color: c.dim }]}>{t(`macro.${m}`)}</Text>
              <Text style={[font("body"), { color: c.ink }]}>
                {split ? `${Math.round(split[m] * 100)} %` : "–"}
                <Text style={[font("caption"), { color: c.dim }]}>
                  {" "}
                  / {target ? Math.round(target[m] * 100) : 0} %
                </Text>
              </Text>
            </View>
          </View>
        ))}
      </View>
      {heading("details.facts")}
      <NutritionTable values={eaten} units={units} c={c} />
      <Text style={[font("caption"), { color: c.dim, marginTop: 24 }]}>
        {t("nutrients.reference")}
      </Text>
    </View>
  );
}

function NutritionTable({ values, units, c }: { values: Nutrients; units: Units; c: Palette }) {
  const row = (label: string, value: string, strong: boolean) => (
    <View
      key={label}
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
        paddingVertical: 8,
        paddingLeft: strong ? 0 : 16,
        borderTopWidth: strong ? 1 : 0,
        borderColor: c.line,
      }}
    >
      <Text
        style={[
          font("body"),
          { color: strong ? c.ink : c.dim, fontWeight: strong ? "600" : "400" },
        ]}
      >
        {label}
      </Text>
      <Text style={[font("body"), { color: c.ink, fontWeight: strong ? "600" : "400" }]}>
        {value}
      </Text>
    </View>
  );
  return (
    <View>
      {row(t("nutrient.kcal"), unitText(language, units, "energy", values.kcal), true)}
      {row(t("macro.protein"), nutrientText(language, "protein", values.protein), true)}
      {nutrientGroups.map(([group, items]) => (
        <View key={group}>
          {group === "carbs" || group === "fat"
            ? row(t(`macro.${group}`), nutrientText(language, group, values[group]), true)
            : row(t(`details.${group}`), "", true)}
          {items.map((n) => row(t(`nutrient.${n}`), nutrientText(language, n, values[n]), false))}
        </View>
      ))}
    </View>
  );
}

function NutrientBar({
  n,
  value,
  goals,
  units,
  c,
}: {
  n: Nutrient;
  value: number | undefined;
  goals: Record<Main, number>;
  units: Units;
  c: Palette;
}) {
  const share = shareOf(n, value, goals);
  const limit = limits.includes(n);
  const name =
    n === "kcal"
      ? t("nutrient.kcal")
      : n === "protein" || n === "carbs" || n === "fat"
        ? t(`macro.${n}`)
        : t(`nutrient.${n}`);
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
        <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
          {name}
          {limit && (
            <Text style={[font("caption"), { color: c.dim }]}> {t("nutrients.limit")}</Text>
          )}
        </Text>
        <Text style={[font("caption"), { color: c.dim }]}>
          {n === "kcal"
            ? unitText(language, units, "energy", value ?? 0)
            : nutrientText(language, n, value ?? 0)}
        </Text>
        <Text style={[font("caption"), { color: c.ink, width: 44, textAlign: "right" }]}>
          {Math.round(share * 100)} %
        </Text>
      </View>
      <Bar
        value={share}
        color={
          limit
            ? share > 1
              ? colors.danger
              : c.dim
            : n === "protein" || n === "carbs" || n === "fat"
              ? colors[n]
              : c.accent
        }
        c={c}
      />
    </View>
  );
}

const MacroSplit = ({ values, width }: { values: Nutrients; width?: number }) => {
  const split = macroSplit(values);
  if (!split) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 2,
        height: width ? 6 : 8,
        width: width ?? "100%",
        marginTop: 6,
        borderRadius: 999,
        overflow: "hidden",
      }}
    >
      {macros
        .filter((m) => split[m] > 0.005)
        .map((m) => (
          <View key={m} style={{ width: `${split[m] * 100}%`, backgroundColor: colors[m] }} />
        ))}
    </View>
  );
};

function Weight({
  docs,
  start,
  units,
  c,
}: {
  docs: Doc<Data>[];
  start: string;
  units: Units;
  c: Palette;
}) {
  const [day, setDay] = useState(start);
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[0]);
  const shown = chart(weighIns(docs), day, range[1], units);
  const label = [font("caption"), { color: c.dim }];
  const trend = weekTrend(docs, day);
  const target = targetKg(profileOf(docs));
  return (
    <View style={{ gap: 12 }}>
      <View style={{ marginBottom: 20 }}>
        <WeightValue {...trend} units={units} c={c} />
        <Text style={[label, { marginTop: 4 }]}>{t("weight.trend")}</Text>
        {target !== undefined && trend.kg !== undefined && (
          <Text style={[font("body"), { color: c.dim, marginTop: 4 }]}>
            {t("weight.target", {
              target: unitText(language, units, "weight", target),
              left: unitText(language, units, "weight", Math.abs(trend.kg - target)),
            })}
          </Text>
        )}
      </View>
      <WeighInForm key={day} docs={docs} day={day} units={units} c={c} />
      <View style={{ marginTop: 20 }}>
        <Segmented
          options={ranges}
          value={range}
          label={(r) => t(`weight.${r[0]}`)}
          onPick={setRange}
          c={c}
        />
      </View>
      {shown ? (
        <>
          <View style={{ flexDirection: "row", gap: 8, height: 160, marginTop: 12 }}>
            <View style={{ flex: 1, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}>
              <Line points={shown.points} color={c.accent} />
              {shown.points.map((p) => (
                <View
                  key={p.day}
                  style={{
                    position: "absolute",
                    left: `${p.x * 100}%`,
                    top: `${(1 - p.y) * 100}%`,
                    width: 8,
                    height: 8,
                    margin: -4,
                    borderRadius: 4,
                    backgroundColor: c.accent,
                  }}
                />
              ))}
            </View>
            <View style={{ justifyContent: "space-between", marginVertical: -8 }}>
              <Text style={label}>{shown.hi}</Text>
              <Text style={label}>{shown.lo}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginRight: 40 }}>
            <Text style={label}>{date(shiftDay(day, -range[1]))}</Text>
            <Text style={label}>{date(day)}</Text>
          </View>
          <View style={{ marginTop: 12 }}>
            {[...shown.points].reverse().map((p) => (
              <Row key={p.day} c={c} onPress={() => setDay(p.day)}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      font("body"),
                      { color: c.ink, fontWeight: p.day === day ? "600" : "400" },
                    ]}
                  >
                    {date(p.day)}
                  </Text>
                  {(p.weighIn.time || p.weighIn.fasted) && (
                    <Text numberOfLines={1} style={label}>
                      {[hhmm(p.weighIn.time), p.weighIn.fasted && t("weight.fasted")]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    font("body"),
                    { color: c.ink, fontWeight: p.day === day ? "600" : "400" },
                  ]}
                >
                  {unitText(language, units, "weight", p.kg)}
                </Text>
              </Row>
            ))}
          </View>
        </>
      ) : (
        <Text style={[font("body"), { color: c.dim, marginTop: 12 }]}>{t("weight.empty")}</Text>
      )}
      <ProgressPhotos docs={docs} day={day} units={units} c={c} />
    </View>
  );
}

const progressPhotoFile = (id: string) => {
  const dir = new Directory(Paths.document, "progress-photos");
  if (!dir.exists) dir.create({ intermediates: true });
  return new File(dir, `${id.replace(/[^a-zA-Z0-9_-]/g, "_")}.jpg`);
};

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/heic": "heic",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/mpeg": "mp3",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
};

const localFile = (id: string, mime: string) => {
  if (id.startsWith("photo:")) return progressPhotoFile(id);
  const dir = new Directory(Paths.document, "journal-media");
  if (!dir.exists) dir.create({ intermediates: true });
  return new File(dir, `${id.replace(/[^a-zA-Z0-9_-]/g, "_")}.${extensions[mime] ?? "bin"}`);
};

const filesFor = async (docs: Doc<Data>[], options?: { journalMedia?: boolean }): Promise<Files> =>
  Object.fromEntries(
    (
      await Promise.all(
        localFiles(docs, options).map(async ({ id, mime }) => {
          const file = localFile(id, mime);
          return file.exists ? [[id, `data:${mime};base64,${await file.base64()}`] as const] : [];
        }),
      )
    ).flat(),
  );

const restoreFiles = (files: Files) =>
  Promise.all(
    Object.entries(files).map(async ([id, dataUrl]) => {
      const file = localFile(id, mimeOf(dataUrl));
      if (file.exists) file.delete();
      await file.write(dataUrl.slice(dataUrl.indexOf(",") + 1), { encoding: "base64" });
    }),
  );

type ViewedImage = { uri: string; title: string; meta?: string | undefined };
let viewedImage: ViewedImage | null = null;
const viewerListeners = new Set<() => void>();
const openImageViewer = (img: ViewedImage | null) => {
  viewedImage = img;
  for (const fn of viewerListeners) fn();
};
const subscribeViewer = (fn: () => void) => {
  viewerListeners.add(fn);
  return () => viewerListeners.delete(fn);
};

const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });

function ServiceWarning({ text, c }: { text: string; c: Palette }) {
  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: 1,
        borderColor: mix(colors.danger, c.bg, 0.7),
        backgroundColor: mix(colors.danger, c.bg, 0.9),
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Text style={[font("caption"), { color: colors.danger, fontWeight: "600" }]}>{text}</Text>
    </View>
  );
}

function SettingsGroup({
  title,
  hint,
  open,
  onToggle,
  c,
  children,
}: {
  title: string;
  hint: string;
  open: boolean;
  onToggle: () => void;
  c: Palette;
  children: ReactNode;
}) {
  return (
    <View style={{ borderRadius: 16, backgroundColor: c.surface, overflow: "hidden" }}>
      <Tap
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 14,
          minHeight: 56,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>{title}</Text>
          <Text numberOfLines={1} style={[font("caption"), { color: c.dim, marginTop: 2 }]}>
            {hint}
          </Text>
        </View>
        <Icon c={c.dim} d={open ? "M6 9l6 6 6-6" : "M9 6l6 6-6 6"} size={16} />
      </Tap>
      {open ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: c.line,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 20,
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}

function ImageViewer() {
  const item = useSyncExternalStore(subscribeViewer, () => viewedImage);
  return item ? <ImageViewerModal key={item.uri} item={item} /> : null;
}

function ImageViewerModal({ item }: { item: ViewedImage }) {
  const { width, height } = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => openImageViewer(null)}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.95)" }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 52,
            paddingHorizontal: 16,
            paddingBottom: 12,
            gap: 12,
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[font("body"), { color: "#fff", fontWeight: "600" }]}>
              {item.title}
            </Text>
            {item.meta ? (
              <Text
                numberOfLines={1}
                style={[font("caption"), { color: "rgba(255,255,255,0.75)" }]}
              >
                {item.meta}
              </Text>
            ) : null}
          </View>
          <Tap
            accessibilityLabel={t(zoom > 1 ? "photos.zoomReset" : "photos.zoomIn")}
            onPress={() => setZoom((z) => (z > 1 ? 1 : 2))}
            style={{
              minHeight: 40,
              paddingHorizontal: 12,
              borderRadius: 20,
              backgroundColor: "rgba(255,255,255,0.16)",
              justifyContent: "center",
            }}
          >
            <Text style={[font("caption"), { color: "#fff", fontWeight: "600" }]}>{zoom}×</Text>
          </Tap>
          <Tap
            accessibilityLabel={t("close")}
            onPress={() => openImageViewer(null)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: "rgba(255,255,255,0.16)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon c="#ffffff" d="M6 6l12 12M18 6 6 18" />
          </Tap>
        </View>
        <ScrollView
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          horizontal={zoom > 1}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Image
            source={{ uri: item.uri }}
            resizeMode="contain"
            style={{ width: width * zoom, height: (height - 140) * zoom }}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

function ProgressPhotos({
  docs,
  day,
  units,
  c,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  c: Palette;
}) {
  const [angle, setAngle] = useState<PhotoAngle>("front");
  const list = photosOf(docs, angle);
  const pair = defaultComparePair(list);
  const [beforeId, setBeforeId] = useState<string>();
  const [afterId, setAfterId] = useState<string>();

  const before = list.find((p) => p.id === beforeId) ?? pair?.before;
  const after = list.find((p) => p.id === afterId) ?? pair?.after;
  const cmp = before && after ? photoComparison(docs, before.data, after.data) : null;

  const cycle = (currentId: string, set: (id: string) => void) => {
    const idx = list.findIndex((p) => p.id === currentId);
    const next = list[(idx + 1) % list.length];
    if (next) set(next.id);
  };

  const addPhoto = async () => {
    const picked = await getDocumentAsync({ type: "image/*", copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets[0]?.uri) return;
    try {
      const image = await ImageManipulator.manipulate(picked.assets[0].uri).renderAsync();
      const scale = Math.min(1, 1080 / Math.max(image.width, image.height));
      const sized =
        scale < 1
          ? await ImageManipulator.manipulate(image)
              .resize({
                width: Math.round(image.width * scale),
                height: Math.round(image.height * scale),
              })
              .renderAsync()
          : image;
      const saved = await sized.saveAsync({ compress: 0.78, format: SaveFormat.JPEG });
      const id = `photo:${newId()}`;
      const dest = progressPhotoFile(id);
      if (dest.exists) dest.delete();
      await new File(saved.uri).copy(dest);
      const kg = latestWeight(docs, day)?.kg;
      await store.put({ kind: "photo", day, angle, ...(kg !== undefined ? { kg } : {}) }, id);
    } catch {}
  };

  return (
    <View
      style={{ marginTop: 24, paddingTop: 20, borderTopWidth: 1, borderColor: c.line, gap: 14 }}
    >
      <View style={{ gap: 2 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("photos.title")}</Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("photos.hint")}</Text>
      </View>
      <Segmented
        options={photoAngles}
        value={angle}
        cols={3}
        label={(a) => t(`photos.angle.${a}`)}
        onPick={(next) => {
          setAngle(next);
          setBeforeId(undefined);
          setAfterId(undefined);
        }}
        c={c}
      />
      <View style={{ alignItems: "flex-start" }}>
        <Button
          label={`+ ${t("photos.add")}`}
          kind="secondary"
          c={c}
          onPress={() => void addPhoto()}
        />
      </View>
      {before && after && cmp ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 14,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
              {t("photos.compare")}
            </Text>
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("photos.daysApart", { days: Math.abs(cmp.days) })}
              {cmp.kgDelta !== undefined
                ? ` · ${cmp.kgDelta > 0 ? "+" : ""}${unitText(language, units, "weight", cmp.kgDelta)}`
                : ""}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {[
              { label: t("photos.before"), item: before, set: setBeforeId },
              { label: t("photos.after"), item: after, set: setAfterId },
            ].map(({ label, item, set }) => {
              const file = progressPhotoFile(item.id);
              const kg = photoKg(docs, item.data);
              return (
                <Tap key={label} style={{ flex: 1, gap: 6 }} onPress={() => cycle(item.id, set)}>
                  {file.exists ? (
                    <Tap
                      accessibilityLabel={t("photos.view")}
                      onPress={() =>
                        openImageViewer({
                          uri: file.uri,
                          title: t(`photos.angle.${item.data.angle}`),
                          meta: [
                            longDate(item.data.day),
                            formatTime(item.updatedAt),
                            kg !== undefined ? unitText(language, units, "weight", kg) : undefined,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        })
                      }
                    >
                      <Image
                        source={{ uri: file.uri }}
                        style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 12 }}
                      />
                    </Tap>
                  ) : (
                    <View
                      style={{
                        width: "100%",
                        aspectRatio: 3 / 4,
                        borderRadius: 12,
                        backgroundColor: c.surface,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={[font("caption"), { color: c.dim }]}>–</Text>
                    </View>
                  )}
                  <Text style={[font("caption"), { color: c.dim }]}>
                    {label} · {date(item.data.day)}
                    {kg !== undefined ? ` · ${unitText(language, units, "weight", kg)}` : ""}
                  </Text>
                </Tap>
              );
            })}
          </View>
        </View>
      ) : null}
      {list.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {list.map((item) => {
            const file = progressPhotoFile(item.id);
            const kg = photoKg(docs, item.data);
            return (
              <View key={item.id} style={{ width: "31%", gap: 4 }}>
                <View style={{ position: "relative" }}>
                  {file.exists ? (
                    <Tap
                      accessibilityLabel={t("photos.view")}
                      onPress={() =>
                        openImageViewer({
                          uri: file.uri,
                          title: t(`photos.angle.${item.data.angle}`),
                          meta: [
                            longDate(item.data.day),
                            formatTime(item.updatedAt),
                            kg !== undefined ? unitText(language, units, "weight", kg) : undefined,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        })
                      }
                    >
                      <Image
                        source={{ uri: file.uri }}
                        style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 12 }}
                      />
                    </Tap>
                  ) : (
                    <View
                      style={{
                        width: "100%",
                        aspectRatio: 3 / 4,
                        borderRadius: 12,
                        backgroundColor: c.surface,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={[font("caption"), { color: c.dim }]}>–</Text>
                    </View>
                  )}
                  <Tap
                    accessibilityLabel={t("photos.remove")}
                    onPress={() => {
                      if (file.exists) file.delete();
                      void store.remove({ id: item.id });
                    }}
                    style={{
                      position: "absolute",
                      top: 4,
                      right: 4,
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: c.bg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon d="M6 6l12 12M18 6 6 18" c={c.ink} size={14} />
                  </Tap>
                </View>
                <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                  {date(item.data.day)}
                  {kg !== undefined ? ` · ${unitText(language, units, "weight", kg)}` : ""}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[font("caption"), { color: c.dim }]}>{t("photos.empty")}</Text>
      )}
    </View>
  );
}

function WeighInForm({
  docs,
  day,
  units,
  c,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  c: Palette;
}) {
  const entry = onDay(docs, day, "weight")[0];
  const saved = entry && unitInput(units, "weight", entry.data.kg);
  const [form, setForm] = useState(() => ({
    text: saved ?? "",
    time: hhmm(entry?.data.time ?? clockOn(day, new Date())),
    fasted: entry?.data.fasted ?? false,
    stomach: entry?.data.stomach,
  }));
  const change = (patch: Partial<typeof form>) => {
    const next = { ...form, ...patch };
    setForm(next);
    const value = parseAmount(next.text);
    const at = parseClock(next.time);
    if (!value || (next.time && !at)) return;
    const weighIn: WeighIn = {
      day,
      kind: "weight",
      kg: entry && value === Number(saved) ? entry.data.kg : fromUnit(units, "weight", value),
      ...(at && { time: at }),
      ...(next.fasted && { fasted: true }),
      ...(next.stomach && { stomach: next.stomach }),
    };
    if (!sameWeighIn(entry?.data, weighIn)) void store.put(weighIn, weightId(day));
  };
  const latest = latestWeight(docs, day);
  const at = parseClock(form.time);
  const label = [font("caption"), { color: c.dim }];
  const title = t("weight.in", { unit: units.weight, day: date(day) });
  return (
    <View style={{ gap: 12 }}>
      <Text style={label}>{title}</Text>
      <TextInput
        accessibilityLabel={title}
        keyboardType="decimal-pad"
        placeholder={latest && unitNumber(language, units, "weight", latest.kg)}
        placeholderTextColor={c.dim}
        value={form.text}
        onChangeText={(text) => change({ text })}
        style={fieldStyle(c)}
      />
      <Text style={label}>{t("weight.time")}</Text>
      <TextInput
        accessibilityLabel={t("weight.time")}
        keyboardType="numbers-and-punctuation"
        value={form.time}
        onChangeText={(time) => change({ time })}
        style={[fieldStyle(c), { width: 128, color: at || !form.time ? c.ink : colors.danger }]}
      />
      <View style={{ flexDirection: "row" }}>
        <Chip
          label={t("weight.fasted")}
          pressed={form.fasted}
          c={c}
          onPress={() => change({ fasted: !form.fasted })}
        />
      </View>
      <Text style={label}>{t("weight.flags")}</Text>
      <Text style={label}>{t("stomach.title")}</Text>
      <Segmented
        options={stomachs}
        value={form.stomach}
        name={t("stomach.title")}
        label={(s) => t(`stomach.${s}`)}
        onPick={(s) => change({ stomach: form.stomach === s ? undefined : s })}
        c={c}
      />
      {entry && (
        <View style={{ flexDirection: "row" }}>
          <Button
            label={t("food.delete")}
            c={c}
            kind="remove"
            onPress={() => {
              undo.change(entry);
              setForm({ ...form, text: "" });
            }}
          />
        </View>
      )}
    </View>
  );
}

const suggestions = [
  "coach.suggestDinner",
  "coach.suggestTired",
  "coach.suggestWeek",
  "coach.suggestGoals",
] as const;

const coachIcons = {
  plus: "M12 5v14M5 12h14",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM19 11a7 7 0 0 1-14 0M12 18v3",
  stop: "M7 7h10v10H7Z",
  note: "M6 4h12v16l-6-4-6 4Z",
  send: "M12 19V5M5 12l7-7 7 7",
  close: "M6 6l12 12M18 6 6 18",
  camera:
    "M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  photos:
    "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8ZM14 3v5h5",
  session: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  sessions: "M4 7h16M4 12h16M4 17h10",
  compose: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
  clip: "M21 11.5l-8.5 8.5a5 5 0 0 1-7-7L14 4.5a3.5 3.5 0 0 1 5 5L10.5 18a2 2 0 0 1-3-3L15 7.5",
  chevron: "M9 6l6 6-6 6",
  check: "M5 12l5 5L20 7",
};

const Card = ({ c, children }: { c: Palette; children: ReactNode }) => (
  <View style={{ borderRadius: 16, paddingHorizontal: 16, backgroundColor: c.surface }}>
    {children}
  </View>
);

const Option = ({
  icon,
  label,
  hint,
  value,
  checked,
  first,
  c,
  onPress,
}: {
  icon?: string;
  label: string;
  hint?: string;
  value?: string;
  checked?: boolean;
  first?: boolean;
  c: Palette;
  onPress?: () => void;
}) => (
  <Tap
    accessibilityRole="button"
    accessibilityState={{ disabled: !onPress, selected: checked }}
    disabled={!onPress}
    onPress={onPress}
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 48,
      paddingVertical: 12,
      borderTopWidth: first ? 0 : 1,
      borderColor: c.line,
    }}
  >
    {icon && <Icon c={onPress ? c.ink : c.dim} d={icon} />}
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={[font("body"), { color: onPress ? c.ink : c.dim }]}>{label}</Text>
      {hint && <Text style={[font("caption"), { color: c.dim }]}>{hint}</Text>}
    </View>
    {value && (
      <Text numberOfLines={1} style={[font("body"), { color: c.dim, maxWidth: "45%" }]}>
        {value}
      </Text>
    )}
    {checked && <Icon c={c.accent} d={coachIcons.check} />}
    {value !== undefined && <Icon c={c.dim} d={coachIcons.chevron} size={16} />}
  </Tap>
);

const joined = (text: string, heard: string) =>
  [text.trim(), heard.trim()].filter(Boolean).join(" ");

const aiTargets: AiTarget[] = ["server", "custom"];

function AiSettings({
  config,
  serverInfo,
  signedIn,
  c,
  onChange,
}: {
  config: AiConfig;
  serverInfo: ServerAiInfo;
  signedIn: boolean;
  c: Palette;
  onChange: (next: AiConfig) => void;
}) {
  const [url, setUrl] = useState(config.custom?.url ?? "");
  const [model, setModel] = useState(config.custom?.model ?? "");
  const [key, setKey] = useState(config.custom?.key ?? "");
  const active = activeAi(config, serverInfo);
  const candidate = normalizeCustomAi({ url, model, key });
  const dirty =
    url.trim() !== (config.custom?.url ?? "") ||
    model.trim() !== (config.custom?.model ?? "") ||
    key.trim() !== (config.custom?.key ?? "");
  const statusLine =
    active.kind === "custom"
      ? t("ai.statusCustom", { model: active.model, host: active.host })
      : active.kind === "server"
        ? active.model && active.host
          ? t("ai.statusServer", { model: active.model, host: active.host })
          : active.host
            ? t("ai.statusServerSimple", { host: active.host })
            : t("ai.statusServerUnknown")
        : t("ai.statusNone");
  const dataLine =
    active.kind === "custom"
      ? t("ai.dataCustom", { host: active.host })
      : active.kind === "server"
        ? active.host
          ? t("ai.dataServer", { host: active.host })
          : t("ai.dataServerUnknown")
        : undefined;
  return (
    <View style={{ gap: 12 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("ai.title")}</Text>
      <View
        style={{
          padding: 16,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.line,
          gap: 4,
        }}
      >
        <Text style={[font("body"), { color: c.ink, fontWeight: "500" }]}>{statusLine}</Text>
        {dataLine && <Text style={[font("caption"), { color: c.dim }]}>{dataLine}</Text>}
      </View>
      <Segmented
        options={aiTargets}
        value={config.target}
        label={(target) => t(`ai.${target}`)}
        onPick={(target) => onChange({ ...config, target })}
        c={c}
      />
      {config.target === "server" && !serverInfo.available && (
        <Text style={[font("caption"), { color: c.dim }]}>
          {t(configured && !signedIn ? "ai.serverSignIn" : "ai.serverUnavailable")}
        </Text>
      )}
      {config.target === "custom" && (
        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("ai.url")}</Text>
            <TextInput
              accessibilityLabel={t("ai.url")}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder={t("ai.urlHint")}
              placeholderTextColor={c.dim}
              value={url}
              onChangeText={setUrl}
              style={fieldStyle(c)}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("ai.model")}</Text>
            <TextInput
              accessibilityLabel={t("ai.model")}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t("ai.modelHint")}
              placeholderTextColor={c.dim}
              value={model}
              onChangeText={setModel}
              style={fieldStyle(c)}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("ai.key")}</Text>
            <TextInput
              accessibilityLabel={t("ai.key")}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              placeholder={t("ai.keyHint")}
              placeholderTextColor={c.dim}
              value={key}
              onChangeText={setKey}
              style={fieldStyle(c)}
            />
          </View>
          {(url.trim() || model.trim()) && !candidate ? (
            <Text style={[font("caption"), { color: colors.danger }]}>{t("ai.invalid")}</Text>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Button
              label={t("ai.save")}
              disabled={!candidate || (!dirty && active.kind === "custom")}
              c={c}
              onPress={() => {
                if (candidate) onChange({ target: "custom", custom: candidate });
              }}
            />
            {config.custom && (
              <Button
                label={t("ai.clear")}
                kind="secondary"
                c={c}
                onPress={() => {
                  setUrl("");
                  setModel("");
                  setKey("");
                  onChange({ target: "server" });
                }}
              />
            )}
          </View>
        </View>
      )}
    </View>
  );
}

function WeatherSettings({
  location,
  weather,
  units,
  c,
  onPick,
}: {
  location?: WeatherLocation | undefined;
  weather: WeatherSnapshot | null;
  units: Units;
  c: Palette;
  onPick: (loc: WeatherLocation | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<WeatherLocation[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const search = async () => {
    if (query.trim().length < 2) return;
    setBusy(true);
    try {
      setHits(await searchCities(query, language));
      setSearched(true);
    } catch {
      setHits([]);
      setSearched(true);
    } finally {
      setBusy(false);
    }
  };
  const locate = async () => {
    setBusy(true);
    try {
      if (!(await requestForegroundPermissionsAsync()).granted) return;
      const { coords } = await getCurrentPositionAsync({ accuracy: Accuracy.Lowest });
      onPick(deviceLocation(coords.latitude, coords.longitude));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 12, marginTop: 32 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("weather.title")}</Text>
      <Text style={[font("caption"), { color: c.dim }]}>{t("weather.hint")}</Text>
      <View
        style={{
          padding: 16,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.line,
          gap: 4,
        }}
      >
        <Text style={[font("body"), { color: c.ink, fontWeight: "500" }]}>
          {location ? placeName(t, location.name) : t("weather.none")}
        </Text>
        {location && weather ? (
          <Text style={[font("caption"), { color: c.dim }]}>
            {weatherSummaryLine(t, language, units, weather)}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: 6 }}>
        <Text style={[font("caption"), { color: c.dim }]}>{t("weather.city")}</Text>
        <TextInput
          accessibilityLabel={t("weather.city")}
          placeholder={t("weather.cityPlaceholder")}
          placeholderTextColor={c.dim}
          returnKeyType="search"
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setSearched(false);
          }}
          onSubmitEditing={() => void search()}
          style={fieldStyle(c)}
        />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Button
          label={t("weather.search")}
          kind="secondary"
          disabled={busy || query.trim().length < 2}
          c={c}
          onPress={() => void search()}
        />
        <Button
          label={t("weather.useLocation")}
          kind="secondary"
          disabled={busy}
          c={c}
          onPress={() => void locate().catch(() => {})}
        />
        {location && (
          <Button
            label={t("weather.clear")}
            kind="secondary"
            c={c}
            onPress={() => {
              setHits([]);
              setSearched(false);
              onPick(undefined);
            }}
          />
        )}
      </View>
      {hits.length > 0 ? (
        <View>
          {hits.map((city) => (
            <Row
              key={city.name}
              c={c}
              onPress={() => {
                onPick(city);
                setQuery("");
                setHits([]);
                setSearched(false);
              }}
            >
              <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{city.name}</Text>
            </Row>
          ))}
        </View>
      ) : null}
      {searched && hits.length === 0 ? (
        <Text style={[font("caption"), { color: c.dim }]}>{t("weather.noMatch")}</Text>
      ) : null}
    </View>
  );
}

function Coach({
  coach,
  docs,
  settings,
  signedIn,
  active,
  serverInfo,
  config,
  onConfig,
  top,
  bottom,
  c,
  onProfile,
}: {
  coach: typeof coaching;
  docs: Doc<Data>[];
  settings: Settings;
  signedIn: boolean;
  active: Extract<ReturnType<typeof activeAi>, { ready: true }>;
  serverInfo: ServerAiInfo;
  config: AiConfig;
  onConfig: (next: AiConfig) => void;
  top: number;
  bottom: number;
  c: Palette;
  onProfile: () => void;
}) {
  const state = useSyncExternalStore(coach.subscribe, coach.state);
  const list = useRef<ScrollViewInstance>(null);
  const sessions = sessionsOf(docs);
  const [picked, setPicked] = useState<string>();
  const session = picked ?? sessions[0]?.id ?? firstSession;
  const named = sessions.find(({ id }) => id === session)?.title || t("coach.newSession");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [sheet, setSheet] = useState<"add" | "camera" | "model" | "sessions" | "session">();
  const [notice, setNotice] = useState<Key>();
  const [permission, requestPermission] = useCameraPermissions();
  const [heard, setHeard] = useState<string>();
  const [level, setLevel] = useState(-2);
  const messages = messagesOf(docs, session);
  const ask = (question: string) => {
    setText("");
    setFiles([]);
    void coach.ask(question, session, files);
  };
  const body = [font("body"), { color: c.ink }];
  const canSend = !state.pending && (!!text.trim() || files.length > 0);

  useSpeechRecognitionEvent("result", ({ results, isFinal }) => {
    const said = results[0]?.transcript ?? "";
    if (!isFinal) return setHeard(said);
    setText((before) => joined(before, said));
    setHeard("");
  });
  useSpeechRecognitionEvent("volumechange", ({ value }) => setLevel(value));
  useSpeechRecognitionEvent("end", () => setHeard(undefined));
  useSpeechRecognitionEvent("error", ({ error }) => {
    if (error !== "aborted" && error !== "no-speech") setNotice("coach.dictationFailed");
    setHeard(undefined);
  });
  const dictate = async () => {
    const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!granted) return setNotice("coach.dictationFailed");
    setNotice(undefined);
    setHeard("");
    ExpoSpeechRecognitionModule.start({
      lang: language === "de" ? "de-DE" : "en-US",
      interimResults: true,
      continuous: true,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
    });
  };
  const add = (read: Attachment[]) => {
    const added = attach(files, read);
    setNotice(added.notice);
    setFiles(added.files);
    setSheet(undefined);
  };
  const addFiles = async (photos: boolean) => {
    const result = await getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
      ...(photos && { type: "image/*" }),
    });
    if (result.canceled) return;
    add(
      await Promise.all(
        result.assets.map(async ({ uri, name, mimeType }) =>
          photos || mimeType?.startsWith("image/")
            ? { name, text: "", image: await shrinkPhoto(uri).catch(() => "") }
            : { name, text: await new File(uri).text().catch(() => "") },
        ),
      ),
    );
  };
  const openCamera = async () => {
    if (permission?.granted || (await requestPermission()).granted) setSheet("camera");
    else {
      setNotice("food.cameraDenied");
      setSheet(undefined);
    }
  };

  const heading = (
    <View style={{ gap: 4 }}>
      <Text style={[font("number"), { color: c.ink, fontWeight: "700", letterSpacing: -0.9 }]}>
        {t("tab.coach")}
      </Text>
      {(signedIn || active.kind === "custom") && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Tap
            accessibilityLabel={`${t("coach.session")}: ${named}`}
            onPress={() => setSheet("session")}
            style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44 }}
          >
            <Text numberOfLines={1} style={[font("title"), { color: c.dim, flexShrink: 1 }]}>
              {named}
            </Text>
            <Icon c={c.dim} d={coachIcons.chevron} size={16} />
          </Tap>
          <Round label={t("coach.sessions")} c={c} onPress={() => setSheet("sessions")}>
            <Icon c={c.ink} d={coachIcons.sessions} />
          </Round>
          <Round
            label={t("coach.newSession")}
            c={c}
            onPress={() => {
              setPicked(newId());
              setText("");
              setFiles([]);
            }}
          >
            <Icon c={c.ink} d={coachIcons.compose} />
          </Round>
        </View>
      )}
    </View>
  );
  if (active.kind === "server" && !signedIn)
    return (
      <View style={{ gap: 24, paddingTop: top, paddingHorizontal: 16 }}>
        {heading}
        <Text style={[font("body"), { color: c.dim }]}>{t("coach.signIn")}</Text>
        <View style={{ flexDirection: "row" }}>
          <Button label={t("settings.title")} c={c} onPress={onProfile} />
        </View>
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      <KeyboardChatScrollView
        ref={list}
        offset={bottom}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => list.current?.scrollToEnd()}
        onLayout={() => list.current?.scrollToEnd()}
        contentContainerStyle={{
          paddingTop: top,
          paddingHorizontal: 16,
          paddingBottom: 16,
          gap: 16,
        }}
      >
        {heading}
        {messages.length === 0 && (
          <>
            <Text style={[font("body"), { color: c.dim }]}>{t("coach.intro")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {suggestions.map((key) => (
                <Button
                  key={key}
                  label={t(key)}
                  kind="secondary"
                  c={c}
                  onPress={() => ask(t(key))}
                />
              ))}
            </View>
          </>
        )}
        {messages.map(({ id, data }) =>
          data.role === "user" ? (
            <View key={id} style={{ alignSelf: "flex-end", maxWidth: "85%", gap: 4 }}>
              {!!data.text && (
                <Text
                  selectable
                  style={[
                    body,
                    {
                      alignSelf: "flex-end",
                      borderRadius: 16,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      backgroundColor: c.surface,
                      overflow: "hidden",
                    },
                  ]}
                >
                  {data.text}
                </Text>
              )}
              {data.files?.map((file) => (
                <View
                  key={file.name}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    alignSelf: "flex-end",
                  }}
                >
                  <Icon c={c.dim} d={coachIcons.clip} size={16} />
                  <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                    {file.name}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View key={id} style={{ gap: 8, alignItems: "flex-start" }}>
              {!!data.text && (
                <Text selectable style={body}>
                  {data.text}
                </Text>
              )}
              {data.actions?.map((action, i) =>
                data.done?.includes(i) ? (
                  <View
                    key={JSON.stringify(action)}
                    style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                  >
                    <Icon c={c.dim} d={coachIcons.check} size={16} />
                    <Text style={[font("body"), { color: c.dim, flexShrink: 1 }]}>
                      {t(actionVerb(action, true))} · {actionText(action, settings, language)}
                    </Text>
                    {data.logged?.[i] && (
                      <Tap
                        accessibilityRole="button"
                        onPress={() => void coach.undo(id, i)}
                        style={{ paddingHorizontal: 8, minHeight: 32, justifyContent: "center" }}
                      >
                        <Text style={[font("body"), { color: c.accent, fontWeight: "600" }]}>
                          {t("undo.undo")}
                        </Text>
                      </Tap>
                    )}
                  </View>
                ) : (
                  <Tap
                    key={JSON.stringify(action)}
                    accessibilityRole="button"
                    onPress={() => void coach.confirm(id, i)}
                    style={{
                      borderRadius: 16,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      backgroundColor: c.surface,
                    }}
                  >
                    <Text style={body}>
                      <Text style={{ color: c.accent, fontWeight: "600" }}>
                        {t(actionVerb(action, false))}
                      </Text>{" "}
                      · {actionText(action, settings, language)}
                    </Text>
                  </Tap>
                ),
              )}
            </View>
          ),
        )}
        {state.pending && (
          <Text accessibilityLiveRegion="polite" style={[font("body"), { color: c.dim }]}>
            {t("coach.pending")}
          </Text>
        )}
        {!state.pending && messages.at(-1)?.data.role === "user" && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
            {state.error && <ServiceWarning text={t(state.error)} c={c} />}
            <Button
              label={t("coach.retry")}
              kind="secondary"
              c={c}
              onPress={() => void coach.retry(session)}
            />
          </View>
        )}
      </KeyboardChatScrollView>
      <KeyboardStickyView
        offset={{ opened: bottom }}
        style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 8, gap: 8 }}
      >
        {notice && (
          <Tap onPress={() => setNotice(undefined)}>
            <Text style={[font("caption"), { color: c.dim, textAlign: "center" }]}>
              {t(notice)}
            </Text>
          </Tap>
        )}
        <Glass c={c} style={{ borderRadius: 24, padding: 12, gap: 8 }}>
          {files.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {files.map((file, i) => (
                <View
                  key={file.name}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    borderRadius: 12,
                    paddingLeft: 10,
                    backgroundColor: c.surface,
                  }}
                >
                  <Icon c={c.dim} d={coachIcons.file} size={16} />
                  <Text
                    numberOfLines={1}
                    style={[font("caption"), { color: c.ink, maxWidth: 160 }]}
                  >
                    {file.name}
                  </Text>
                  <Tap
                    accessibilityLabel={t("coach.removeFile", { name: file.name })}
                    onPress={() => setFiles(files.filter((_, j) => j !== i))}
                    style={{ padding: 8 }}
                  >
                    <Icon c={c.dim} d={coachIcons.close} size={14} />
                  </Tap>
                </View>
              ))}
            </ScrollView>
          )}
          <TextInput
            accessibilityLabel={t("coach.placeholder")}
            placeholder={t("coach.placeholder")}
            placeholderTextColor={c.dim}
            multiline
            editable={heard === undefined}
            value={heard === undefined ? text : joined(text, heard)}
            onChangeText={setText}
            style={[
              font("body"),
              { color: c.ink, maxHeight: 144, paddingHorizontal: 4, paddingTop: 4 },
            ]}
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {heard === undefined ? (
              <>
                <Tap
                  accessibilityLabel={t("coach.add")}
                  onPress={() => setSheet("add")}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: c.line,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon c={c.ink} d={coachIcons.plus} />
                </Tap>
                <Tap
                  accessibilityLabel={`${t("coach.model")}: ${active.model ?? t("coach.modelTrackio")}`}
                  onPress={() => setSheet("model")}
                  style={{
                    height: 36,
                    maxWidth: 180,
                    justifyContent: "center",
                    borderRadius: 18,
                    paddingHorizontal: 12,
                    backgroundColor: c.surface,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={[font("caption"), { color: c.ink, fontWeight: "600" }]}
                  >
                    {active.model ?? t("coach.modelTrackio")}
                  </Text>
                </Tap>
                <View style={{ flex: 1 }} />
                {text.trim() ? (
                  <Tap
                    accessibilityLabel={t("notes.save")}
                    onPress={() => {
                      void store.put({ kind: "note", text: text.trim() }, `note:${newId()}`);
                      setText("");
                      setNotice("notes.saved");
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon c={c.ink} d={coachIcons.note} />
                  </Tap>
                ) : null}
                <Tap
                  accessibilityLabel={t("coach.dictate")}
                  onPress={() => void dictate()}
                  style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon c={c.ink} d={coachIcons.mic} />
                </Tap>
              </>
            ) : (
              <>
                <Tap
                  accessibilityLabel={t("coach.cancelDictation")}
                  onPress={() => ExpoSpeechRecognitionModule.abort()}
                  style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon c={c.ink} d={coachIcons.close} />
                </Tap>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 3 }}
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <View
                      key={i}
                      style={{
                        width: 3,
                        height: 3 + Math.max(0, level + 2) * 1.6 * Math.abs(Math.sin(i * 1.7)),
                        borderRadius: 2,
                        backgroundColor: c.dim,
                      }}
                    />
                  ))}
                </View>
                <Tap
                  accessibilityLabel={t("coach.stopDictation")}
                  onPress={() => ExpoSpeechRecognitionModule.stop()}
                  style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
                >
                  <Icon c={c.ink} d={coachIcons.stop} size={16} />
                </Tap>
              </>
            )}
            <Tap
              accessibilityLabel={t("coach.send")}
              disabled={!canSend || heard !== undefined}
              onPress={() => ask(text)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.accent,
                opacity: canSend && heard === undefined ? 1 : 0.4,
              }}
            >
              <Icon c="#ffffff" d={coachIcons.send} />
            </Tap>
          </View>
        </Glass>
      </KeyboardStickyView>
      <Sheet
        open={sheet === "add"}
        title={t("coach.add")}
        c={c}
        onClose={() => setSheet(undefined)}
      >
        <View style={{ gap: 16 }}>
          <Card c={c}>
            <Option
              first
              icon={coachIcons.camera}
              label={t("coach.camera")}
              c={c}
              onPress={() => void openCamera()}
            />
            <Option
              icon={coachIcons.photos}
              label={t("coach.photos")}
              c={c}
              onPress={() => void addFiles(true)}
            />
            <Option
              icon={coachIcons.file}
              label={t("coach.files")}
              c={c}
              onPress={() => void addFiles(false)}
            />
          </Card>
          <Card c={c}>
            <Option
              first
              icon={coachIcons.session}
              label={t("coach.session")}
              value={named}
              c={c}
              onPress={() => setSheet("sessions")}
            />
          </Card>
        </View>
      </Sheet>
      <Sheet
        open={sheet === "camera"}
        title={t("coach.camera")}
        c={c}
        onClose={() => setSheet(undefined)}
      >
        <View style={{ gap: 12 }}>
          <Shutter
            c={c}
            onShot={(image) =>
              add([
                {
                  name: `${t("coach.camera")} ${clock.format(new Date())}.jpg`,
                  text: "",
                  image: image ?? "",
                },
              ])
            }
            onCancel={() => setSheet(undefined)}
          />
        </View>
      </Sheet>
      <Sheet
        open={sheet === "model"}
        title={t("coach.model")}
        c={c}
        onClose={() => setSheet(undefined)}
      >
        <Card c={c}>
          {serverInfo.available && (
            <Option
              first
              label={serverInfo.model ?? t("coach.modelTrackio")}
              hint={serverInfo.host ?? t("coach.modelTrackioHint")}
              checked={active.kind === "server"}
              c={c}
              onPress={() => {
                onConfig({ ...config, target: "server" });
                setSheet(undefined);
              }}
            />
          )}
          {config.custom && (
            <Option
              first={!serverInfo.available}
              label={config.custom.model}
              hint={hostOf(config.custom.url) ?? config.custom.url}
              checked={active.kind === "custom"}
              c={c}
              onPress={() => {
                onConfig({ ...config, target: "custom" });
                setSheet(undefined);
              }}
            />
          )}
          <Option
            first={!serverInfo.available && !config.custom}
            label={t("coach.configureModel")}
            hint={t("coach.modelOwnHint")}
            c={c}
            onPress={() => {
              setSheet(undefined);
              onProfile();
            }}
          />
        </Card>
      </Sheet>
      <Sheet
        open={sheet === "sessions"}
        title={t("coach.sessions")}
        full
        c={c}
        onClose={() => setSheet(undefined)}
      >
        <View style={{ gap: 16 }}>
          <Button
            label={`+ ${t("coach.newSession")}`}
            kind="secondary"
            c={c}
            onPress={() => {
              setPicked(newId());
              setSheet(undefined);
            }}
          />
          {sessions.length > 0 && (
            <Card c={c}>
              {sessions.map(({ id, title, at }, i) => (
                <Option
                  key={id}
                  first={i === 0}
                  label={title || t("coach.newSession")}
                  hint={at ? longDate(dayOf(new Date(at))) : undefined}
                  checked={id === session}
                  c={c}
                  onPress={() => {
                    setPicked(id);
                    setSheet(undefined);
                  }}
                />
              ))}
            </Card>
          )}
        </View>
      </Sheet>
      <Sheet
        open={sheet === "session"}
        title={t("coach.session")}
        c={c}
        onClose={() => setSheet(undefined)}
      >
        <View style={{ gap: 16 }}>
          <View style={{ gap: 4 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("coach.sessionName")}</Text>
            <TextInput
              accessibilityLabel={t("coach.sessionName")}
              key={session}
              defaultValue={named}
              selectTextOnFocus
              onEndEditing={({ nativeEvent }) =>
                nativeEvent.text.trim() && void coach.rename(session, nativeEvent.text.trim())
              }
              style={fieldStyle(c)}
            />
          </View>
          <Button
            label={t("coach.deleteSession")}
            kind="remove"
            c={c}
            onPress={() => {
              void coach.clear(session);
              setPicked(undefined);
              setSheet(undefined);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

function MemorySection({ docs, c }: { docs: Doc<Data>[]; c: Palette }) {
  const memories = memoriesOf(docs);
  return (
    <View style={{ gap: 12, marginTop: 32 }}>
      <View>
        <Text style={[font("body"), { color: c.dim }]}>{t("memory.title")}</Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("memory.hint")}</Text>
      </View>
      {memories.length === 0 && (
        <Text style={[font("body"), { color: c.dim }]}>{t("memory.empty")}</Text>
      )}
      {memories.map(({ id, data }) => (
        <View key={id} style={listRow(c)}>
          <Text selectable style={[font("body"), { color: c.ink, flex: 1 }]}>
            {data.text}
          </Text>
          <RemoveButton
            label={t("memory.remove")}
            c={c}
            onPress={() => undo.change({ id, data })}
          />
        </View>
      ))}
      {memories.length > 0 && (
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={t("memory.clear")}
            kind="remove"
            c={c}
            onPress={() => void clearMemory(store)}
          />
        </View>
      )}
    </View>
  );
}

function Notes({ docs, day, c }: { docs: Doc<Data>[]; day: string; c: Palette }) {
  const [text, setText] = useState("");
  const [span, setSpan] = useState<(typeof spans)[number]>("always");
  const add = () => {
    const until = untilOf(span, day);
    void store.put({ kind: "note", text: text.trim(), ...(until && { until }) }, `note:${newId()}`);
    setText("");
  };
  return (
    <View style={{ gap: 12, marginTop: 32 }}>
      <View>
        <Text style={[font("body"), { color: c.dim }]}>{t("notes.title")}</Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("notes.hint")}</Text>
      </View>
      {notesOf(docs).map(({ id, data }) => (
        <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <TextInput
              accessibilityLabel={t("notes.title")}
              defaultValue={data.text}
              onEndEditing={({ nativeEvent }) => {
                const next = nativeEvent.text.trim();
                if (next === data.text) return;
                if (next) void store.put({ ...data, text: next }, id);
                else undo.change({ id, data });
              }}
              style={fieldStyle(c)}
            />
            {data.until && (
              <Text style={[font("caption"), { color: c.dim }]}>
                {t(data.until < day ? "notes.ended" : "notes.until", { date: date(data.until) })}
              </Text>
            )}
          </View>
          <Tap
            accessibilityLabel={t("notes.remove")}
            onPress={() => undo.change({ id, data })}
            style={{ padding: 10 }}
          >
            <Icon d="M6 6l12 12M18 6 6 18" c={c.dim} />
          </Tap>
        </View>
      ))}
      <TextInput
        accessibilityLabel={t("notes.new")}
        placeholder={t("notes.new")}
        placeholderTextColor={c.dim}
        value={text}
        onChangeText={setText}
        style={fieldStyle(c)}
      />
      <Segmented
        options={spans}
        value={span}
        label={(s) => t(`notes.${s}`)}
        onPick={setSpan}
        c={c}
      />
      <Button label={t("notes.add")} kind="secondary" disabled={!text.trim()} c={c} onPress={add} />
    </View>
  );
}

const toggled = <T,>(list: readonly T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

const Check = ({
  label,
  checked,
  c,
  onPress,
}: {
  label: string;
  checked: boolean;
  c: Palette;
  onPress: () => void;
}) => (
  <Tap
    accessibilityRole="checkbox"
    accessibilityState={{ checked }}
    onPress={onPress}
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: c.line,
    }}
  >
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 7,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: checked ? c.accent : undefined,
        borderWidth: checked ? 0 : 1.5,
        borderColor: c.dim,
      }}
    >
      {checked && <Icon c="#ffffff" d="M5 12l5 5L20 7" size={16} />}
    </View>
    <Text numberOfLines={1} style={[font("body"), { color: c.ink, flex: 1 }]}>
      {label}
    </Text>
  </Tap>
);

function Export({
  docs,
  today,
  open,
  c,
  onClose,
}: {
  docs: Doc<Data>[];
  today: string;
  open: boolean;
  c: Palette;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<readonly ExportGroup[]>(exportGroups);
  const [journalFiles, setJournalFiles] = useState(true);
  const [format, setFormat] = useState<(typeof formats)[number]>("md");
  const [range, setRange] = useState<"all" | "last" | "since">("all");
  const [count, setCount] = useState("30");
  const [period, setPeriod] = useState<(typeof periods)[number]>("days");
  const [phase, setPhase] = useState(profileOf(docs).aim);
  const span = exportRange(docs, today, { range, count: Number(count), period, aim: phase });
  const ready = picked.length > 0 && (range !== "since" || !!span.from);
  const label = [font("body"), { color: c.dim, marginTop: 24, marginBottom: 8 }];
  const share = async () => {
    const exported = exportOf(store.docs(), picked, span);
    const files =
      format === "json"
        ? await filesFor(
            exported.flatMap((group) => group.docs),
            { journalMedia: journalFiles },
          )
        : {};
    const { name, text, mimeType, UTI } = exportFile(exported, format, span, today, t, files);
    const file = new File(Paths.cache, name);
    await file.write(text);
    await shareAsync(file.uri, { mimeType, UTI });
  };
  return (
    <>
      <Sheet open={open} title={t("export.title")} full c={c} onClose={onClose}>
        <Text style={[label, { marginTop: 0 }]}>{t("export.what")}</Text>
        <Check
          label={t("export.allGroups")}
          checked={picked.length === exportGroups.length}
          c={c}
          onPress={() => setPicked(picked.length === exportGroups.length ? [] : exportGroups)}
        />
        {exportGroups.map((group) => (
          <Check
            key={group}
            label={t(`export.group.${group}`)}
            checked={picked.includes(group)}
            c={c}
            onPress={() => setPicked(toggled(picked, group))}
          />
        ))}
        <Text style={label}>{t("export.format")}</Text>
        <Segmented
          options={formats}
          value={format}
          label={(f) => t(`export.${f}`)}
          onPick={setFormat}
          c={c}
        />
        <Text style={[font("caption"), { color: c.dim, marginTop: 8 }]}>
          {t("export.filesJsonOnly")}
        </Text>
        {picked.includes("journal") && format === "json" && (
          <Check
            label={t("export.journalFiles")}
            checked={journalFiles}
            c={c}
            onPress={() => setJournalFiles((v) => !v)}
          />
        )}
        <Text style={label}>{t("export.range")}</Text>
        <Segmented
          options={["all", "last", "since"] as const}
          value={range}
          label={(r) => t(`export.${r}`)}
          onPick={setRange}
          c={c}
        />
        {range === "last" && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
            <TextInput
              accessibilityLabel={t("export.last")}
              keyboardType="number-pad"
              value={count}
              onChangeText={setCount}
              selectTextOnFocus
              style={[fieldStyle(c), { width: 72, textAlign: "center" }]}
            />
            <View style={{ flex: 1 }}>
              <Segmented
                options={periods}
                value={period}
                label={(p) => t(`export.${p}`)}
                onPick={setPeriod}
                c={c}
              />
            </View>
          </View>
        )}
        {range === "since" && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {aims.map((aim) => {
              const start = phaseStart(docs, aim);
              return (
                <Chip
                  key={aim}
                  label={`${t(`export.phase.${aim}`)} · ${start ? t("export.phaseFrom", { date: longDate(start) }) : t("export.noPhase")}`}
                  pressed={aim === phase}
                  c={c}
                  onPress={() => setPhase(aim)}
                />
              );
            })}
          </View>
        )}
        <View style={{ marginTop: 24, marginBottom: 8 }}>
          <Button label={t("export.share")} disabled={!ready} c={c} onPress={() => void share()} />
        </View>
      </Sheet>
    </>
  );
}

function AppVersion({ c }: { c: Palette }) {
  const [release, setRelease] = useState<Release | null>(null);
  useEffect(() => {
    if (__DEV__) return undefined;
    let active = true;
    void latestRelease()
      .then((r) => active && setRelease(r))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const installed = nativeApplicationVersion ?? "";
  const update = release && isNewer(release.version, installed) ? release : null;
  return (
    <View style={{ marginTop: 32 }}>
      <Row c={c} onPress={update ? () => void Linking.openURL(update.url) : undefined}>
        <Text style={[font("body"), { color: c.ink, flex: 1 }]}>
          {t("version.installed", { version: installed })}
        </Text>
        {release && (
          <Text style={[font("caption"), { color: update ? c.accent : c.dim }]}>
            {update ? t("version.update", { version: update.version }) : t("version.current")}
          </Text>
        )}
      </Row>
    </View>
  );
}

function Wrapped({
  docs,
  today,
  units,
  c,
}: {
  docs: Doc<Data>[];
  today: string;
  units: Units;
  c: Palette;
}) {
  const w = wrapped(docs, `${today.slice(0, 4)}-01-01`, today);
  if (!w.daysLogged && !w.workouts)
    return <Text style={[font("body"), { color: c.dim }]}>{t("wrapped.empty")}</Text>;
  const stats: [Key, string][] = [
    ["wrapped.days", String(w.daysLogged)],
    ["wrapped.streak", t("wrapped.streakDays", { count: w.longestStreak })],
    ["wrapped.kcal", unitText(language, units, "energy", w.kcal)],
    ["wrapped.water", unitText(language, units, "volume", w.waterMl)],
    ["wrapped.workouts", String(w.workouts)],
    ["wrapped.training", formatSleepHours(w.trainingMin / 60)],
  ];
  if (w.weightChangeKg !== undefined)
    stats.push([
      "wrapped.weight",
      `${w.weightChangeKg > 0 ? "+" : ""}${unitText(language, units, "weight", w.weightChangeKg)}`,
    ]);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {stats.map(([label, value]) => (
          <View
            key={label}
            style={{
              flexBasis: "45%",
              flexGrow: 1,
              padding: 16,
              borderRadius: 16,
              backgroundColor: c.surface,
            }}
          >
            <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>{value}</Text>
            <Text style={[font("caption"), { color: c.dim }]}>{t(label)}</Text>
          </View>
        ))}
      </View>
      {w.topFoods.length > 0 && (
        <Text style={[font("body"), { color: c.dim, marginTop: 20 }]}>{t("wrapped.topFoods")}</Text>
      )}
      {w.topFoods.map(({ name, count }, i) => (
        <View key={name} style={listRow(c)}>
          <Text style={[font("body"), { color: c.dim, width: 20 }]}>{i + 1}</Text>
          <Text style={[font("body"), { color: c.ink, flex: 1 }]}>{name}</Text>
          <Text style={[font("body"), { color: c.dim }]}>{count}×</Text>
        </View>
      ))}
    </View>
  );
}

const crashKey = "crash";
const device = () =>
  `${Platform.OS} ${Platform.Version} · Trackio ${nativeApplicationVersion ?? ""}`;
const previousHandler = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
  if (isFatal) SecureStore.setItem(crashKey, crashText(error).slice(0, 1800));
  previousHandler(error, isFatal);
});

function BugReport({ c }: { c: Palette }) {
  const [text, setText] = useState("");
  return (
    <View style={{ marginTop: 32, gap: 8 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("bug.title")}</Text>
      <Text style={[font("caption"), { color: c.dim }]}>{t("bug.hint")}</Text>
      <TextInput
        accessibilityLabel={t("bug.title")}
        placeholder={t("bug.placeholder")}
        placeholderTextColor={c.dim}
        multiline
        value={text}
        onChangeText={setText}
        style={[fieldStyle(c), { minHeight: 96, textAlignVertical: "top" }]}
      />
      <View style={{ alignItems: "flex-start" }}>
        <Button
          label={t("bug.open")}
          kind="secondary"
          c={c}
          disabled={!text.trim()}
          onPress={() => void Linking.openURL(issueUrl({ description: text, device: device() }))}
        />
      </View>
    </View>
  );
}

const trackerSourceName = (source: HealthSource) =>
  source === "apple_health"
    ? t("healthImport.apple")
    : source === "health_connect"
      ? t("healthImport.android")
      : source[0].toUpperCase() + source.slice(1);

function TrackerSettings({
  settings,
  today,
  c,
}: {
  settings: Settings;
  today: string;
  c: Palette;
}) {
  const conn = settings.tracker;
  return (
    <View style={{ gap: 10, marginTop: 32 }}>
      <View style={{ gap: 4 }}>
        <Text style={[font("body"), { color: c.dim }]}>{t("tracker.title")}</Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("tracker.hint")}</Text>
      </View>
      {conn ? (
        <View
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.line,
            padding: 16,
            gap: 8,
          }}
        >
          <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
            {t("tracker.connected", { source: trackerSourceName(conn.source) })}
          </Text>
          {conn.lastSyncAt ? (
            <Text style={[font("caption"), { color: c.dim }]}>
              {t("tracker.lastSync", { time: stamp.format(conn.lastSyncAt) })}
            </Text>
          ) : null}
          <Text style={[font("caption"), { color: c.dim }]}>
            {t("tracker.reads", { metrics: conn.metrics.join(", ") })}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
            {healthSyncSource === conn.source ? (
              <Button
                label={t("healthImport.sync")}
                kind="secondary"
                c={c}
                onPress={() => void syncHealthDay(store, today, (sport) => t(`sport.${sport}`))}
              />
            ) : null}
            <Button
              label={t("tracker.disconnect")}
              kind="secondary"
              c={c}
              onPress={() => void disconnectHealthSync(store, false)}
            />
            <Button
              label={t("tracker.disconnectRemove")}
              kind="remove"
              c={c}
              onPress={() => void disconnectHealthSync(store, true)}
            />
          </View>
        </View>
      ) : healthSyncSource ? (
        <View style={{ alignItems: "flex-start" }}>
          <Button
            label={t("healthImport.connect", { source: trackerSourceName(healthSyncSource) })}
            kind="primary"
            c={c}
            onPress={() =>
              void connectHealthSync(store).then((ok) => {
                if (ok) void syncHealthDay(store, today, (sport) => t(`sport.${sport}`));
              })
            }
          />
        </View>
      ) : (
        <Text style={[font("caption"), { color: c.dim }]}>{t("tracker.none")}</Text>
      )}
    </View>
  );
}

function Backup({ docs, today, c }: { docs: Doc<Data>[]; today: string; c: Palette }) {
  const [note, setNote] = useState<{ text: string; failed?: true }>();
  const [exporting, setExporting] = useState(false);
  const save = async () => {
    try {
      const file = (await Directory.pickDirectoryAsync()).createFile(
        `trackio-${today}.json`,
        "application/json",
      );
      await file.write(toJson(store.all(), await filesFor(store.docs())));
      setNote({ text: t("data.saved", { name: file.name }) });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ERR_PICKER_CANCELLED")
        return;
      setNote({ text: t("data.failed"), failed: true });
    }
  };
  const pick = async () => {
    const picked = await getDocumentAsync({
      type: "application/json",
      copyToCacheDirectory: false,
    });
    if (picked.canceled) return;
    let text: string;
    try {
      text = await new File(picked.assets[0].uri).text();
    } catch {
      return setNote({ text: t("data.failed"), failed: true });
    }
    try {
      if (isTrainioBackupText(text)) {
        const res = await importTrainioBackup(store, text, language);
        setNote({
          text:
            res.total > 0
              ? t("data.trainioImported", {
                  workouts: res.workouts,
                  templates: res.templates,
                  plans: res.plans,
                })
              : t("data.trainioNone"),
        });
      } else {
        const { count, files } = await importJson(store, text);
        await restoreFiles(files);
        setNote({ text: t("data.imported", { count }) });
      }
    } catch {
      setNote({ text: t("data.invalid"), failed: true });
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View>
        <Text style={[font("body"), { color: c.dim, marginTop: 32, marginBottom: 4 }]}>
          {t("data.title")}
        </Text>
        <Text style={[font("caption"), { color: c.dim }]}>{t("data.hint")}</Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Button
          label={t("data.export")}
          kind="secondary"
          c={c}
          onPress={() => setExporting(true)}
        />
        {Platform.OS === "android" && (
          <Button label={t("data.save")} kind="secondary" c={c} onPress={() => void save()} />
        )}
        <Button label={t("data.import")} kind="secondary" c={c} onPress={() => void pick()} />
      </View>
      {note && (
        <Text style={[font("body"), { color: note.failed ? colors.danger : c.dim }]}>
          {note.text}
        </Text>
      )}
      <Export
        docs={docs}
        today={today}
        open={exporting}
        c={c}
        onClose={() => setExporting(false)}
      />
    </View>
  );
}

function Account({
  account,
  today,
  c,
}: {
  account: NonNullable<typeof configured>;
  today: string;
  c: Palette;
}) {
  const state = useSyncExternalStore(account.subscribe, account.state);
  const activeServer = account.server();
  const [serverDraft, setServerDraft] = useState(activeServer ?? "");
  const [passphrase, setPassphrase] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<Key>();
  const [verifiedFor, setVerifiedFor] = useState<{ email: string; ok: boolean }>();
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Key>();
  const verified =
    state.session && verifiedFor?.email === state.session.email ? verifiedFor.ok : undefined;
  useEffect(() => {
    const emailNow = state.session?.email;
    if (!emailNow) return undefined;
    let active = true;
    let done = false;
    const stop = () => {
      done = true;
      sub.remove();
    };
    const refresh = () => {
      if (done) return;
      void account.emailVerified().then((ok) => {
        if (!active || ok === undefined) return;
        setVerifiedFor({ email: emailNow, ok });
        if (ok) stop();
      });
    };
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") refresh();
    });
    refresh();
    return () => {
      active = false;
      stop();
    };
  }, [account, state.session]);
  const act = (run: () => Promise<void>) => async () => {
    setBusy(true);
    setFailed(undefined);
    try {
      await run();
      setPassword("");
      setDeleting(false);
    } catch (error) {
      setFailed(errorKey(error));
    }
    setBusy(false);
  };
  const error = failed ?? state.error;
  const field = fieldStyle(c);
  const passwordInput = (
    <TextInput
      accessibilityLabel={t("account.password")}
      placeholder={t("account.password")}
      placeholderTextColor={c.dim}
      secureTextEntry
      autoComplete="current-password"
      value={password}
      onChangeText={setPassword}
      style={field}
    />
  );

  return (
    <View style={{ gap: 12, marginBottom: 32 }}>
      <Text style={[font("body"), { color: c.dim }]}>{t("account.title")}</Text>
      <View style={{ gap: 8 }}>
        <Text style={[font("caption"), { color: c.dim }]}>
          {t("account.server")}:{" "}
          <Text style={{ color: c.ink }}>{activeServer ?? t("account.serverNone")}</Text>
        </Text>
        <TextInput
          accessibilityLabel={t("account.server")}
          placeholder={t("account.serverPlaceholder")}
          placeholderTextColor={c.dim}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          value={serverDraft}
          onChangeText={setServerDraft}
          style={field}
        />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button
            label={t("account.serverSave")}
            kind="secondary"
            disabled={busy || !serverDraft.trim()}
            c={c}
            onPress={act(async () => {
              try {
                await account.setServer(serverDraft);
                setServerDraft(account.server() ?? "");
              } catch {
                setFailed("account.serverInvalid");
              }
            })}
          />
          {account.defaultServer && activeServer !== account.defaultServer ? (
            <Button
              label={t("account.serverReset")}
              kind="secondary"
              disabled={busy}
              c={c}
              onPress={act(async () => {
                await account.setServer(null);
                setServerDraft(account.server() ?? "");
              })}
            />
          ) : null}
          {activeServer ? (
            <Button
              label={t("account.serverLeave")}
              kind="secondary"
              disabled={busy}
              c={c}
              onPress={act(async () => {
                await account.setServer("");
                setServerDraft("");
              })}
            />
          ) : null}
        </View>
      </View>
      {state.session ? (
        <>
          <View>
            <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
              {state.session.email}
            </Text>
            {verified === true ? (
              <Text style={[font("caption"), { color: c.dim }]}>{t("account.verified")}</Text>
            ) : null}
            {state.syncedAt && (
              <Text style={[font("body"), { color: c.dim }]}>
                {t("account.synced", {
                  time: (dayOf(new Date(state.syncedAt)) === today ? clock : stamp).format(
                    state.syncedAt,
                  ),
                })}
              </Text>
            )}
          </View>
          {verified === false ? (
            <View
              style={{
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.line,
                padding: 12,
                gap: 8,
              }}
            >
              <Text style={[font("caption"), { color: c.dim }]}>{t("account.unverified")}</Text>
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t("account.resendVerify")}
                  kind="secondary"
                  disabled={busy}
                  c={c}
                  onPress={act(async () => {
                    await account.sendVerificationEmail(state.session?.email);
                    setNotice("account.verifySent");
                  })}
                />
              </View>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <Text style={[font("caption"), { color: c.dim }]}>{t("vault.title")}</Text>
            {account.encrypted() ? (
              <>
                <Text style={[font("body"), { color: c.dim }]}>{t("vault.on")}</Text>
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    label={t("vault.lock")}
                    kind="secondary"
                    disabled={busy}
                    c={c}
                    onPress={act(account.lock)}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={[font("caption"), { color: c.dim }]}>{t("vault.hint")}</Text>
                <TextInput
                  accessibilityLabel={t("vault.passphrase")}
                  placeholder={t("vault.passphrase")}
                  placeholderTextColor={c.dim}
                  secureTextEntry
                  autoComplete="new-password"
                  value={passphrase}
                  onChangeText={setPassphrase}
                  style={fieldStyle(c)}
                />
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    label={t("vault.unlock")}
                    kind="secondary"
                    disabled={busy || passphrase.length < 8}
                    c={c}
                    onPress={act(async () => {
                      await account.unlock(passphrase);
                      setPassphrase("");
                    })}
                  />
                </View>
              </>
            )}
          </View>
          {deleting ? (
            <>
              <Text style={[font("body"), { color: c.dim }]}>{t("account.deleteConfirm")}</Text>
              {passwordInput}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                <Button
                  label={t("account.delete")}
                  kind="danger"
                  disabled={busy}
                  c={c}
                  onPress={act(() => account.deleteAccount(password))}
                />
                <Button
                  label={t("cancel")}
                  kind="secondary"
                  disabled={busy}
                  c={c}
                  onPress={() => setDeleting(false)}
                />
              </View>
            </>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              <Button
                label={t("account.logOut")}
                kind="secondary"
                disabled={busy}
                c={c}
                onPress={act(account.logOut)}
              />
              <Button
                label={t("account.delete")}
                kind="remove"
                disabled={busy}
                c={c}
                onPress={() => setDeleting(true)}
              />
            </View>
          )}
        </>
      ) : activeServer ? (
        <>
          <Text style={[font("body"), { color: c.dim }]}>{t("account.intro")}</Text>
          <TextInput
            accessibilityLabel={t("account.email")}
            placeholder={t("account.email")}
            placeholderTextColor={c.dim}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            style={field}
          />
          {passwordInput}
          <Text style={[font("caption"), { color: c.dim }]}>{t("account.rules")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Button
              label={t("account.logIn")}
              kind="primary"
              disabled={busy}
              c={c}
              onPress={act(() => account.logIn(email, password))}
            />
            <Button
              label={t("account.signUp")}
              kind="secondary"
              disabled={busy}
              c={c}
              onPress={act(() => account.signUp(email, password))}
            />
            <Button
              label={t("account.forgot")}
              kind="secondary"
              disabled={busy}
              c={c}
              onPress={() => {
                setResetting(!resetting);
                setNotice(undefined);
              }}
            />
          </View>
          {resetting ? (
            <View
              style={{
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.line,
                padding: 14,
                gap: 10,
              }}
            >
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t("account.resetSend")}
                  kind="secondary"
                  disabled={busy || !email.trim()}
                  c={c}
                  onPress={act(async () => {
                    await account.requestPasswordReset(email);
                    setNotice("account.resetSent");
                  })}
                />
              </View>
              <TextInput
                accessibilityLabel={t("account.resetCode")}
                placeholder={t("account.resetCode")}
                placeholderTextColor={c.dim}
                autoCapitalize="none"
                autoCorrect={false}
                value={resetCode}
                onChangeText={setResetCode}
                style={field}
              />
              <TextInput
                accessibilityLabel={t("account.newPassword")}
                placeholder={t("account.newPassword")}
                placeholderTextColor={c.dim}
                secureTextEntry
                autoComplete="new-password"
                value={newPassword}
                onChangeText={setNewPassword}
                style={field}
              />
              <View style={{ alignItems: "flex-start" }}>
                <Button
                  label={t("account.resetSubmit")}
                  kind="primary"
                  disabled={busy || !resetCode.trim() || newPassword.length < 8}
                  c={c}
                  onPress={act(async () => {
                    await account.resetPassword(resetCode, newPassword);
                    setResetCode("");
                    setNewPassword("");
                    setResetting(false);
                    setNotice("account.resetDone");
                  })}
                />
              </View>
            </View>
          ) : null}
        </>
      ) : null}
      {notice ? <Text style={[font("caption"), { color: c.dim }]}>{t(notice)}</Text> : null}
      {error ? <ServiceWarning text={t(error)} c={c} /> : null}
    </View>
  );
}

const UndoHere = createContext(true);

function UndoBar({ c, bottom }: { c: Palette; bottom?: number }) {
  const here = useContext(UndoHere);
  const pending = useSyncExternalStore(undo.subscribe, undo.pending);
  const insets = useSafeAreaInsets();
  if (!pending || !here) return null;
  return (
    <Glass
      c={c}
      accessibilityLiveRegion="polite"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: bottom ?? insets.bottom + 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderRadius: 24,
        paddingLeft: 20,
        padding: 4,
      }}
    >
      <Text style={[font("body"), { color: c.ink }]}>{t(undo.label())}</Text>
      <Tap
        onPress={undo.undo}
        style={{ paddingHorizontal: 16, minHeight: 40, justifyContent: "center" }}
      >
        <Text style={[font("body"), { color: c.accent, fontWeight: "600" }]}>{t("undo.undo")}</Text>
      </Tap>
    </Glass>
  );
}

function Page({
  title,
  footer,
  c,
  children,
}: {
  title: string;
  footer?: ReactNode;
  c: Palette;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + 68,
          paddingHorizontal: 16,
          paddingBottom: footer ? 24 : insets.bottom + 96,
        }}
      >
        <Text
          numberOfLines={2}
          style={[font("number"), { color: c.ink, fontWeight: "700", marginBottom: 24 }]}
        >
          {title}
        </Text>
        {children}
      </ScrollView>
      {footer && (
        <View
          style={{
            gap: 12,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 8,
            borderTopWidth: 1,
            borderColor: c.line,
          }}
        >
          {footer}
        </View>
      )}
    </>
  );
}

let presentations = 0;
const presentationWatchers = new Set<() => void>();
const watchPresentations = (onChange: () => void) => {
  presentationWatchers.add(onChange);
  return () => void presentationWatchers.delete(onChange);
};
const changePresentations = (by: number) => {
  presentations += by;
  for (const onChange of presentationWatchers) onChange();
};
const holdPresentation = () => {
  changePresentations(1);
  return () => changePresentations(-1);
};

function Sheet({
  open,
  title,
  back,
  autosave,
  full,
  fill,
  action,
  c,
  onBack,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  back?: string;
  autosave?: boolean;
  full?: boolean;
  fill?: boolean;
  action?: { label: string; onPress: () => void };
  c: Palette;
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const free = useSyncExternalStore(watchPresentations, () => presentations === 0);
  const [presented, setPresented] = useState(false);
  const shown = open && (presented || free);
  const [kept, setKept] = useState(children);
  if (open && kept !== children) setKept(children);
  const content = open ? children : kept;
  const page = full || expoGo;
  useEffect(
    () => (presented && Platform.OS === "ios" ? holdPresentation() : undefined),
    [presented],
  );
  const appeared = () => setPresented(true);
  const gone = () => setPresented(false);
  const note = autosave && (
    <Text
      style={[
        font("caption"),
        { color: c.dim, marginTop: -16, marginBottom: 24 },
        page ? undefined : { textAlign: "center" },
      ]}
    >
      {t("autosave")}
    </Text>
  );
  if (page)
    return (
      <Modal
        visible={shown}
        onShow={appeared}
        onDismiss={gone}
        animationType="slide"
        onRequestClose={onBack ?? onClose}
        {...edgeToEdge}
      >
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
          {fill ? (
            content
          ) : (
            <Page title={title} c={c}>
              {note}
              {content}
            </Page>
          )}
          <EdgeFade top={insets.top} c={c} />
          <View style={{ position: "absolute", top: insets.top + 8, left: 16 }}>
            <Round label={back ?? t("close")} c={c} onPress={onBack ?? onClose}>
              <Icon c={c.ink} d="M15 5l-7 7 7 7" />
            </Round>
          </View>
          {action && (
            <View
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                bottom: insets.bottom + 8,
                alignItems: "center",
              }}
            >
              <Prominent label={action.label} c={c} onPress={action.onPress} />
            </View>
          )}
        </KeyboardAvoidingView>
        <UndoBar c={c} />
      </Modal>
    );
  if (!open && !presented) return null;
  const stepBack = back && onBack;
  return (
    <FormSheet
      isOpen={shown}
      onWillAppear={appeared}
      onDidDisappear={gone}
      detents={[0.6, 1]}
      prefersGrabberVisible
      {...(Platform.OS === "android"
        ? { nativeContainerStyle: { backgroundColor: c.bg } }
        : undefined)}
      onNativeDismiss={onClose}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingBottom: 24 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Round label={stepBack ? back : t("close")} c={c} onPress={stepBack ? onBack : onClose}>
            <Icon c={c.ink} d={stepBack ? "M15 5l-7 7 7 7" : "M6 6l12 12M18 6 6 18"} />
          </Round>
          <Text
            accessibilityRole="header"
            numberOfLines={2}
            style={[
              font("title"),
              { color: c.ink, fontWeight: "600", flex: 1, textAlign: "center" },
            ]}
          >
            {title}
          </Text>
          <View style={{ width: 44 }} />
        </View>
        {note}
        {content}
      </ScrollView>
      <UndoBar c={c} />
    </FormSheet>
  );
}

const weatherTried = new Set<string>();

const forgetFileLater = (id: string, mime: string) =>
  setTimeout(() => {
    const file = localFile(id, mime);
    if (!localFiles(store.docs()).some((item) => item.id === id) && file.exists) file.delete();
  }, 6000);

function VideoItem({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: "#000" }}
    />
  );
}

function AudioItem({ uri, seconds, c }: { uri: string; seconds?: number | undefined; c: Palette }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  return (
    <Tap
      accessibilityLabel={t("journal.record")}
      onPress={() => {
        if (status.playing) player.pause();
        else {
          if (status.didJustFinish || status.currentTime >= status.duration) void player.seekTo(0);
          player.play();
        }
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 48,
        paddingHorizontal: 12,
        paddingRight: 48,
        borderRadius: 12,
        backgroundColor: c.surface,
      }}
    >
      <Icon c={c.ink} d={status.playing ? "M8 5v14M16 5v14" : "M7 5l12 7-12 7Z"} size={20} />
      <Text style={[font("body"), { color: c.ink }]}>{t("journal.record")}</Text>
      {seconds !== undefined && (
        <Text style={[font("caption"), { color: c.dim }]}>{formatClock(seconds)}</Text>
      )}
    </Tap>
  );
}

function JournalMedia({ docs, day, c }: { docs: Doc<Data>[]; day: string; c: Palette }) {
  const entry = journalOn(docs, day);
  const media = entry?.data.media ?? [];
  const [note, setNote] = useState<string>();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recording = useAudioRecorderState(recorder);
  const save = async (uri: string, mime: string, seconds?: number) => {
    const kind = mediaKindOf(mime);
    if (!kind) return;
    const source = new File(uri);
    if (source.size > maxMediaBytes) {
      setNote(t("journal.mediaTooBig"));
      return;
    }
    let from = uri;
    let stored = mime;
    if (kind === "image") {
      const image = await ImageManipulator.manipulate(uri).renderAsync();
      const scale = Math.min(1, 1080 / Math.max(image.width, image.height));
      const sized =
        scale < 1
          ? await ImageManipulator.manipulate(image)
              .resize({
                width: Math.round(image.width * scale),
                height: Math.round(image.height * scale),
              })
              .renderAsync()
          : image;
      from = (await sized.saveAsync({ compress: 0.78, format: SaveFormat.JPEG })).uri;
      stored = "image/jpeg";
    }
    const id = `media:${newId()}`;
    const dest = localFile(id, stored);
    if (dest.exists) dest.delete();
    await new File(from).copy(dest);
    const item: Media = {
      id,
      kind,
      mime: stored,
      at: Date.now(),
      ...(seconds !== undefined && { seconds }),
    };
    await store.put(withMedia(journalOn(store.docs(), day)?.data, day, item), journalId(day));
  };
  const saveAssets = async (assets: ImagePickerAsset[]) => {
    setNote(undefined);
    await assets.reduce(
      (done, asset) =>
        done.then(() =>
          save(
            asset.uri,
            asset.mimeType ?? (asset.type === "video" ? "video/mp4" : "image/jpeg"),
            asset.duration ? Math.round(asset.duration / 1000) : undefined,
          ).catch(() => setNote(t("data.failed"))),
        ),
      Promise.resolve(),
    );
  };
  const pick = async () => {
    const picked = await launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
    });
    if (!picked.canceled) await saveAssets(picked.assets);
  };
  const shoot = async () => {
    const shot = await launchCameraAsync({ mediaTypes: ["images", "videos"] }).catch(
      () => undefined,
    );
    if (shot && !shot.canceled) await saveAssets(shot.assets);
  };
  const record = async () => {
    setNote(undefined);
    if (recording.isRecording) {
      const seconds = Math.round(recording.durationMillis / 1000);
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (recorder.uri)
        await save(recorder.uri, "audio/mp4", seconds).catch(() => setNote(t("data.failed")));
      return;
    }
    if (!(await requestRecordingPermissionsAsync()).granted) {
      setNote(t("journal.micDenied"));
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
  };
  const remove = (item: Media) => {
    if (!entry) return;
    undo.change(entry, withoutMedia(entry.data, item.id));
    forgetFileLater(item.id, item.mime);
  };
  return (
    <View style={{ marginTop: 24, gap: 12 }}>
      {media.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {media.map((item) => {
            const file = localFile(item.id, item.mime);
            return (
              <View
                key={item.id}
                style={
                  item.kind === "image" ? { width: "48.5%", aspectRatio: 1 } : { width: "100%" }
                }
              >
                {!file.exists ? (
                  <Text
                    style={[
                      font("caption"),
                      { color: c.dim, padding: 12, borderRadius: 12, backgroundColor: c.surface },
                    ]}
                  >
                    {t("journal.mediaMissing")}
                  </Text>
                ) : item.kind === "image" ? (
                  <Tap
                    accessibilityLabel={t("photos.view")}
                    style={{ flex: 1 }}
                    onPress={() =>
                      openImageViewer({
                        uri: file.uri,
                        title: t("journal.title"),
                        meta: [longDate(day), formatTime(item.at)].filter(Boolean).join(" · "),
                      })
                    }
                  >
                    <Image source={{ uri: file.uri }} style={{ flex: 1, borderRadius: 12 }} />
                  </Tap>
                ) : item.kind === "video" ? (
                  <VideoItem uri={file.uri} />
                ) : (
                  <AudioItem uri={file.uri} seconds={item.seconds} c={c} />
                )}
                <View style={{ position: "absolute", top: 4, right: 4 }}>
                  <Round label={t("journal.removeMedia")} c={c} onPress={() => remove(item)}>
                    <Icon c={c.ink} d="M6 6l12 12M18 6 6 18" size={16} />
                  </Round>
                </View>
              </View>
            );
          })}
        </View>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button
          label={`+ ${t("journal.addMedia")}`}
          kind="secondary"
          c={c}
          onPress={() => void pick()}
        />
        <Button label={t("journal.camera")} kind="secondary" c={c} onPress={() => void shoot()} />
        <Button
          label={
            recording.isRecording
              ? `■ ${t("journal.stop")} · ${formatClock(Math.round(recording.durationMillis / 1000))}`
              : `+ ${t("journal.record")}`
          }
          kind={recording.isRecording ? "primary" : "secondary"}
          c={c}
          onPress={() => void record()}
        />
      </View>
      <Text style={[font("caption"), { color: c.dim }]}>{note ?? t("journal.mediaLocal")}</Text>
    </View>
  );
}

const fullDate = dayFormat(language, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function JournalCard({
  docs,
  day,
  c,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  c: Palette;
  onOpen: () => void;
}) {
  const entry = journalOn(docs, day);
  const { opening, moments } = dayStory(t, language, docs, day);
  const mediaCount = entry?.data.media?.length ?? 0;
  const text = entry?.data.text?.trim();
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.line,
        padding: 16,
        gap: 12,
      }}
    >
      <Tap
        onPress={onOpen}
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
          <Text style={[font("caption"), { color: c.accent, fontWeight: "600" }]}>
            {t("journal.title")}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={[font("caption"), { color: c.dim, fontWeight: "500" }]}>
            {t("journal.openEntry")}
          </Text>
          <Icon c={c.dim} d="M9 6l6 6-6 6" size={14} />
        </View>
      </Tap>
      <Tap onPress={onOpen} style={{ gap: 4 }}>
        <Text style={[font("title"), { color: c.ink, fontWeight: "600" }]}>
          {entry?.data.intro ?? opening}
        </Text>
        <Text numberOfLines={2} style={[font("body"), { color: c.dim }]}>
          {text || t("journal.write")}
        </Text>
      </Tap>
      <Segmented
        options={moods}
        value={entry?.data.mood}
        label={(mood) => moodFaces[mood]}
        cols={moods.length}
        c={c}
        onPick={(mood) =>
          void store.put(
            {
              kind: "journal",
              day,
              ...entry?.data,
              mood: mood === entry?.data.mood ? undefined : mood,
            },
            journalId(day),
          )
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <Button label={t(text ? "journal.openEntry" : "journal.write")} c={c} onPress={onOpen} />
        {mediaCount > 0 && (
          <Tap
            onPress={onOpen}
            style={{
              minHeight: 36,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 12,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: c.line,
              backgroundColor: c.bg,
            }}
          >
            <Icon c={c.ink} d={cameraIcon} size={14} />
            <Text style={[font("caption"), { color: c.ink, fontWeight: "500" }]}>{mediaCount}</Text>
          </Tap>
        )}
        {moments.length > 0 && (
          <Text style={[font("caption"), { color: c.dim, marginLeft: "auto" }]}>
            {t("journal.momentsCount", { count: moments.length })}
          </Text>
        )}
      </View>
    </View>
  );
}

function Journal({
  docs,
  day,
  today,
  c,
  setDay,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  c: Palette;
  setDay: SetDay;
  onOpen: (panel: Panel) => void;
}) {
  const [picking, setPicking] = useState(false);
  const place = settingsOf(docs).weatherLocation;
  useEffect(() => {
    if (!place || day >= today || weatherOn(store.docs(), day) || weatherTried.has(day)) return;
    weatherTried.add(day);
    void fetchDayWeather(place, day, today)
      .then((weather) => {
        if (weather && !weatherOn(store.docs(), day)) void store.put(weather, weatherId(day));
      })
      .catch(() => {});
  }, [place, day, today]);
  const entry = journalOn(docs, day);
  const [editing, setEditing] = useState(false);
  const { opening, moments, meals, facts } = dayStory(t, language, docs, day);
  const edited = editedLate(entry);
  const put = (patch: Partial<JournalEntry>) =>
    void store.put({ kind: "journal", day, ...entry?.data, ...patch }, journalId(day));
  const ink = { color: c.ink };
  const dim = { color: c.dim };
  const heading = [font("body"), dim, { marginTop: 32, marginBottom: 12 }];
  if (picking)
    return (
      <Calendar
        docs={docs}
        day={day}
        today={today}
        c={c}
        onPick={(d) => {
          setDay(d);
          setPicking(false);
        }}
      />
    );
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Round label={t("day.calendar")} c={c} onPress={() => setPicking(true)}>
          <Icon
            c={c.ink}
            d="M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3ZM3.5 10h17M8 3v4M16 3v4"
          />
        </Round>
        <View style={{ flex: 1 }} />
        {([-1, 1] as const).map((by) => (
          <Round
            key={by}
            label={t(by < 0 ? "day.previous" : "day.next")}
            c={c}
            onPress={() => setDay((d) => shiftDay(d, by))}
          >
            <Icon c={c.ink} d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </Round>
        ))}
      </View>
      <Text style={[font("body"), dim, { marginTop: 24 }]}>{fullDate(day)}</Text>
      {editing ? (
        <>
          <TextInput
            key={day}
            accessibilityLabel={t("journal.introEdit")}
            multiline
            defaultValue={entry?.data.intro ?? opening}
            onChangeText={(text) => put({ intro: text.trim() ? text : undefined })}
            style={[
              fieldStyle(c),
              font("title"),
              { marginTop: 8, minHeight: 96, textAlignVertical: "top" },
            ]}
          />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
            <Button
              label={t("journal.introAuto")}
              kind="secondary"
              c={c}
              onPress={() => {
                put({ intro: undefined });
                setEditing(false);
              }}
            />
            <Button label={t("journal.introDone")} c={c} onPress={() => setEditing(false)} />
          </View>
        </>
      ) : (
        <Tap
          accessibilityLabel={`${entry?.data.intro ?? opening}, ${t("journal.introEdit")}`}
          onPress={() => setEditing(true)}
          style={{ flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 8 }}
        >
          <Text style={[font("title"), ink, { flex: 1 }]}>{entry?.data.intro ?? opening}</Text>
          <Icon c={c.dim} d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4Z" size={18} />
        </Tap>
      )}
      {!profileOf(docs).birthday && (
        <Tap onPress={() => onOpen("profile")}>
          <Text style={[font("body"), { color: c.accent, marginTop: 8 }]}>
            {t("journal.birthday")}
          </Text>
        </Tap>
      )}
      <Text style={heading}>{t("journal.mood")}</Text>
      <Segmented
        options={moods}
        value={entry?.data.mood}
        label={(mood) => moodFaces[mood]}
        name={t("journal.mood")}
        cols={moods.length}
        c={c}
        onPick={(mood) => put({ mood: mood === entry?.data.mood ? undefined : mood })}
      />
      <TextInput
        key={day}
        accessibilityLabel={t("journal.text")}
        multiline
        placeholder={t("journal.text")}
        placeholderTextColor={c.dim}
        defaultValue={entry?.data.text}
        onChangeText={(text) => put({ text: text || undefined })}
        style={[fieldStyle(c), { marginTop: 12, minHeight: 128, textAlignVertical: "top" }]}
      />
      {edited !== undefined && (
        <Text style={[font("caption"), dim, { marginTop: 8 }]}>
          {t("journal.edited", { date: longDate(dayOf(new Date(edited))) })}
        </Text>
      )}
      <JournalMedia docs={docs} day={day} c={c} />
      {!moments.length && !meals.length && !facts.length && (
        <Text style={[font("body"), dim, { marginTop: 32 }]}>{t("journal.empty")}</Text>
      )}
      {moments.length > 0 && <Text style={heading}>{t("journal.moments")}</Text>}
      {moments.map(({ time, text, detail, panel }) => (
        <Tap
          key={`${time}:${text}`}
          disabled={!panel}
          onPress={() => panel && onOpen(panel)}
          style={{ flexDirection: "row", gap: 12, paddingVertical: 8 }}
        >
          <Text style={[font("caption"), dim, { width: 48, paddingTop: 4 }]}>
            {time ? hhmm(time) : ""}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={[font("body"), ink]}>{text}</Text>
            {!!detail && <Text style={[font("caption"), dim]}>{detail}</Text>}
          </View>
        </Tap>
      ))}
      {meals.length > 0 && <Text style={heading}>{t("journal.eaten")}</Text>}
      {meals.map(({ text, detail, panel }) => (
        <Tap key={text} onPress={() => onOpen(panel)} style={{ paddingVertical: 8 }}>
          <Text style={[font("body"), ink]}>{text}</Text>
          <Text style={[font("caption"), dim]}>{detail}</Text>
        </Tap>
      ))}
      {facts.length > 0 && <Text style={heading}>{t("journal.also")}</Text>}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {facts.map(({ text, panel }) => (
          <Button
            key={text}
            label={text}
            kind="secondary"
            c={c}
            onPress={() => panel && onOpen(panel)}
          />
        ))}
      </View>
    </>
  );
}

function Calendar({
  docs,
  day,
  today,
  c,
  onPick,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  c: Palette;
  onPick: (day: string) => void;
}) {
  const [month, setMonth] = useState(shiftMonth(day, 0));
  const [pickingYear, setPickingYear] = useState(false);
  const [pickedYear, setPickedYear] = useState(() => Number(month.slice(0, 4)));
  const grid = monthGrid(month);
  const cells = kcalOn(docs, grid);
  const weeks = Array.from({ length: grid.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const shortMonth = dayFormat(language, { month: "short" });
  const cell = { flex: 1, alignItems: "center", gap: 4, paddingVertical: 4 } as const;
  const toggleYearPicker = () => {
    setPickedYear(Number(month.slice(0, 4)));
    setPickingYear((v) => !v);
  };
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
        <Round
          label={t("month.previous")}
          c={c}
          onPress={() =>
            pickingYear ? setPickedYear((y) => y - 1) : setMonth(shiftMonth(month, -1))
          }
        >
          <Icon c={c.ink} d="M15 5l-7 7 7 7" />
        </Round>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Tap
            accessibilityRole="button"
            accessibilityState={{ expanded: pickingYear }}
            onPress={toggleYearPicker}
            style={{
              minHeight: 40,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 16,
              borderRadius: 999,
              backgroundColor: c.surface,
            }}
          >
            <Text style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
              {pickingYear ? pickedYear : monthName(month)}
            </Text>
            <Icon c={c.dim} d={pickingYear ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} size={14} />
          </Tap>
        </View>
        <Round
          label={t("month.next")}
          c={c}
          onPress={() =>
            pickingYear ? setPickedYear((y) => y + 1) : setMonth(shiftMonth(month, 1))
          }
        >
          <Icon c={c.ink} d="M9 5l7 7-7 7" />
        </Round>
      </View>
      {pickingYear ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {Array.from({ length: 12 }, (_, m) => {
            const target = `${pickedYear}-${String(m + 1).padStart(2, "0")}-01`;
            const active = target.slice(0, 7) === month.slice(0, 7);
            return (
              <Tap
                key={target}
                onPress={() => {
                  setMonth(target);
                  setPickingYear(false);
                }}
                style={{
                  width: "31%",
                  minHeight: 44,
                  borderRadius: 16,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? c.accent : c.surface,
                }}
              >
                <Text
                  style={[font("body"), { color: active ? "#ffffff" : c.ink, fontWeight: "500" }]}
                >
                  {shortMonth(target)}
                </Text>
              </Tap>
            );
          })}
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row" }}>
            {grid.slice(0, 7).map((d) => (
              <View key={d} style={[cell, { paddingBottom: 8 }]}>
                <Text style={[font("caption"), { color: c.dim }]}>{short(d)}</Text>
              </View>
            ))}
          </View>
          {weeks.map((row) => (
            <View key={row[0].day} style={{ flexDirection: "row" }}>
              {row.map(({ day: d, kcal, goal }) => (
                <Tap
                  key={d}
                  style={[cell, { opacity: d.slice(0, 7) === month.slice(0, 7) ? 1 : 0.5 }]}
                  accessibilityState={{ selected: d === day }}
                  onPress={() => onPick(d)}
                >
                  <Ring size={40} stroke={3} value={kcal / goal} c={c}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: d === day ? c.accent : undefined,
                      }}
                    >
                      <Text
                        style={[
                          font("body"),
                          {
                            color:
                              d === day
                                ? "#ffffff"
                                : d.slice(0, 7) === month.slice(0, 7)
                                  ? c.ink
                                  : c.dim,
                            fontWeight: d === day ? "600" : "400",
                          },
                        ]}
                      >
                        {Number(d.slice(8))}
                      </Text>
                    </View>
                  </Ring>
                  <View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: d === today ? c.accent : undefined,
                    }}
                  />
                </Tap>
              ))}
            </View>
          ))}
        </>
      )}
    </>
  );
}

function Ring({
  size,
  stroke,
  value,
  c,
  children,
}: {
  size: number;
  stroke: number;
  value: number;
  c: Palette;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Defs>
          <LinearGradient id="ring" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={mix(c.accent, c.bg, 0.45)} />
            <Stop offset="1" stopColor={c.accent} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={c.line}
          strokeWidth={stroke}
        />
        <Arc size={size} stroke={stroke} color="url(#ring)" share={Math.min(value, 1)} />
        <Arc
          size={size}
          stroke={stroke}
          color={colors.danger}
          share={Math.min(Math.max(value - 1, 0), 1)}
        />
      </Svg>
      {children}
    </View>
  );
}

function Arc({
  size,
  stroke,
  color,
  share,
}: {
  size: number;
  stroke: number;
  color: string;
  share: number;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const [progress] = useState(() => new Animated.Value(share));
  useEffect(() => {
    Animated.timing(progress, {
      toValue: share,
      duration: 500,
      easing: Easing.out((x) => Easing.cubic(x)),
      useNativeDriver: false,
    }).start();
  }, [progress, share]);
  return (
    <AnimatedCircle
      cx={size / 2}
      cy={size / 2}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeDasharray={`${length} ${length}`}
      strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
      opacity={share > 0 ? 1 : 0}
    />
  );
}

const Bar = ({ value, color, c }: { value: number; color: string; c: Palette }) => (
  <View style={{ height: 8, borderRadius: 4, backgroundColor: c.line }}>
    <View
      style={{
        height: 8,
        borderRadius: 4,
        width: `${Math.min(value, 1) * 100}%`,
        backgroundColor: color,
      }}
    />
    <View
      style={{
        position: "absolute",
        height: 8,
        borderRadius: 4,
        width: `${Math.min(Math.max(value - 1, 0), 1) * 100}%`,
        backgroundColor: colors.danger,
      }}
    />
  </View>
);

const EdgeFade = ({ top, c }: { top: number; c: Palette }) => (
  <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
    <Svg pointerEvents="none" width="100%" height={top + 32}>
      <Defs>
        <LinearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
          <Stop offset={top / (top + 32)} stopColor={c.bg} stopOpacity={0.9} />
          <Stop offset="1" stopColor={c.bg} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#edge)" />
    </Svg>
  </View>
);

const WeightValue = ({
  kg,
  delta,
  units,
  c,
}: {
  kg: number | undefined;
  delta: number | undefined;
  units: Units;
  c: Palette;
}) => (
  <Text numberOfLines={1} style={[font("number"), { color: c.ink, fontWeight: "600" }]}>
    {kg === undefined ? "–" : unitNumber(language, units, "weight", kg)}{" "}
    <Text style={[font("body"), { color: c.dim, fontWeight: "400" }]}>{units.weight}</Text>
    {delta !== undefined && (
      <Text style={[font("caption"), { color: c.dim, fontWeight: "400" }]}>
        {" "}
        {t("weight.vsWeek", {
          delta: unitNumber(language, units, "weight", delta, { signDisplay: "exceptZero" }),
        })}
      </Text>
    )}
  </Text>
);

const Plus = ({ label, c, onPress }: { label: string; c: Palette; onPress: () => void }) => (
  <GlassTap
    accessibilityLabel={label}
    hitSlop={6}
    onPress={onPress}
    c={c}
    tint={c.ink}
    style={{
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Text style={[font("title"), { color: c.bg }]}>+</Text>
  </GlassTap>
);

const TileTitle = ({ c, children }: { c: Palette; children: string }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 }}>
    <Text
      numberOfLines={1}
      accessibilityRole="header"
      style={[font("body"), { color: c.dim, flexShrink: 1 }]}
    >
      {children}
    </Text>
    <Icon d="M9 6l6 6-6 6" c={c.dim} size={16} />
  </View>
);

const cameraIcon =
  "M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Zm8 8a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z";

const friendsIcon =
  "M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 20v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75";

function useFriends(account: NonNullable<typeof configured>) {
  const [friends, setFriends] = useState<Friends>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Key>();
  const run = async (...change: Parameters<typeof account.friends>) => {
    setBusy(true);
    setFailed(undefined);
    try {
      setFriends(await account.friends(...change));
      return true;
    } catch (error) {
      setFailed(errorKey(error, friendErrors));
      return false;
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    let active = true;
    account.friends().then(
      (got) => active && setFriends(got),
      (error: unknown) => active && setFailed(errorKey(error, friendErrors)),
    );
    return () => {
      active = false;
    };
  }, [account]);
  return { friends, busy, failed, run };
}

function FriendRows({
  people,
  caption,
  details,
  open,
  onOpen,
  below,
  c,
  children,
}: {
  people: Friend[];
  caption?: string | undefined;
  details?: Record<string, string>;
  open?: string | null;
  onOpen?: (friend: Friend) => void;
  below?: ReactNode;
  c: Palette;
  children?: (friend: Friend) => ReactNode;
}) {
  return people.map((friend) => (
    <View key={friend.id} style={{ borderBottomWidth: 1, borderColor: c.line, paddingBottom: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56 }}>
        <Tap
          accessibilityRole="button"
          accessibilityState={open === undefined ? undefined : { expanded: open === friend.id }}
          disabled={!onOpen}
          onPress={() => onOpen?.(friend)}
          style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 }}
        >
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[font("body"), { color: c.ink, fontWeight: "600" }]}>
              {friend.name}
            </Text>
            {details?.[friend.id] && (
              <Text numberOfLines={1} style={[font("caption"), { color: c.dim }]}>
                {details[friend.id]}
              </Text>
            )}
          </View>
          {onOpen && (
            <Icon c={c.dim} d={open === friend.id ? "M6 15l6-6 6 6" : "M9 6l6 6-6 6"} size={16} />
          )}
        </Tap>
        {caption && <Text style={[font("caption"), { color: c.dim }]}>{caption}</Text>}
        {children?.(friend)}
      </View>
      {open === friend.id && below}
    </View>
  ));
}

function ShareChips({
  value,
  same,
  encrypted,
  c,
  onPick,
  onSame,
}: {
  value: Category[];
  same?: boolean;
  encrypted: boolean;
  c: Palette;
  onPick: (value: Category[]) => void;
  onSame?: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {onSame && <Chip label={t("share.default")} pressed={!!same} c={c} onPress={onSame} />}
      {shareable.map((category) => (
        <Chip
          key={category}
          label={t(`share.${category}`)}
          pressed={value.includes(category)}
          disabled={isEncryptedCategory(category) && !encrypted}
          c={c}
          onPress={() => onPick(toggleShare(value, category))}
        />
      ))}
    </View>
  );
}

function FriendDayView({
  account,
  friend,
  today,
  start,
  units,
  c,
}: {
  account: NonNullable<typeof configured>;
  friend: Friend;
  today: string;
  start: string;
  units: Units;
  c: Palette;
}) {
  const [day, setDay] = useState(start);
  const [got, setGot] = useState<{ day: string; data?: FriendDay; failed?: Key }>();
  useEffect(() => {
    let active = true;
    account.friendDay(friend.id, day).then(
      (data) => active && setGot({ day, data }),
      (error: unknown) => active && setGot({ day, failed: errorKey(error, friendErrors) }),
    );
    return () => {
      active = false;
    };
  }, [account, friend.id, day]);
  const view = got?.day === day && got.data ? friendDay(got.data, day) : undefined;
  const unlocked = account.encrypted();
  const hasOwnerKey = !!got?.data?.publicKey;
  const ink = [font("body"), { color: c.ink }];
  const dim = [font("body"), { color: c.dim }];
  const caption = [font("caption"), { color: c.dim }];
  const empty = <Text style={dim}>{t("share.empty")}</Text>;
  const line = (text: string) => <Text style={ink}>{text}</Text>;
  const encryptedFallback = !unlocked ? (
    <Text style={dim}>{t("share.unlockToView")}</Text>
  ) : !hasOwnerKey ? (
    <Text style={dim}>{t("share.waitingKey", { name: friend.name })}</Text>
  ) : null;
  const healthParts = view?.health
    ? [
        view.health.sleepHours !== undefined &&
          (view.health.rested !== undefined
            ? `${formatSleepHours(view.health.sleepHours)} · ${t("share.rested", { rested: view.health.rested })}`
            : formatSleepHours(view.health.sleepHours)),
        view.health.sleepHours === undefined &&
          view.health.rested !== undefined &&
          t("share.rested", { rested: view.health.rested }),
        view.health.steps !== undefined &&
          view.health.steps > 0 &&
          t("health.stepCount", { steps: view.health.steps.toLocaleString(language) }),
        view.health.status && t(`health.${view.health.status}`),
        view.health.feverC !== undefined && `${view.health.feverC.toLocaleString(language)} °C`,
        view.health.symptoms,
        view.health.medication,
      ].filter((part): part is string => typeof part === "string" && part.length > 0)
    : [];
  const lines: Record<Category, ReactNode> = view
    ? {
        meals:
          view.foods.length > 0
            ? view.foods.map((food) => (
                <View key={food.id} style={{ flexDirection: "row", gap: 12 }}>
                  <Text numberOfLines={1} style={[ink, { flex: 1 }]}>
                    {food.name}
                  </Text>
                  <Text style={dim}>{unitText(language, units, "energy", food.kcal)}</Text>
                </View>
              ))
            : empty,
        water: view.water ? line(unitText(language, units, "volume", view.water)) : empty,
        weight:
          view.weight === undefined
            ? empty
            : line(unitText(language, units, "weight", view.weight)),
        supplements: view.supplements.length > 0 ? line(view.supplements.join(", ")) : empty,
        workouts:
          view.workouts.length > 0
            ? view.workouts.map((workout) => (
                <Text key={workout.id} style={ink}>
                  {t("share.minutes", workout)}
                </Text>
              ))
            : empty,
        alcohol: view.drinks ? line(t("share.drinks", { drinks: decimal(view.drinks) })) : empty,
        health:
          encryptedFallback ?? (healthParts.length > 0 ? line(healthParts.join(" · ")) : empty),
        habits:
          encryptedFallback ??
          (view.habits.length > 0
            ? view.habits.map((habit) => (
                <Text key={habit.id} style={ink}>
                  {habit.count > 1 ? `${habit.name} (${habit.count}×)` : habit.name}
                </Text>
              ))
            : empty),
        digestion:
          encryptedFallback ??
          (view.bowels.length > 0
            ? view.bowels.map((bowel) => (
                <Text key={bowel.id} style={ink}>
                  {[
                    bowel.time,
                    t(`bowel.${bowel.consistency}`),
                    bowel.bristol !== undefined && t("bowel.bristolType", { type: bowel.bristol }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ))
            : empty),
        urine:
          encryptedFallback ??
          (view.urines.length > 0
            ? view.urines.map((urine) => (
                <Text key={urine.id} style={ink}>
                  {[urine.time, t(`urine.${urine.amount}`), t(`urine.${urine.color}`)]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ))
            : empty),
        blood:
          encryptedFallback ??
          (view.bloods.length > 0
            ? view.bloods.map((blood) => (
                <View key={blood.id} style={{ gap: 2 }}>
                  {blood.lab && <Text style={caption}>{blood.lab}</Text>}
                  {blood.results.map((result) => (
                    <View
                      key={`${blood.id}-${result.marker}`}
                      style={{ flexDirection: "row", gap: 12 }}
                    >
                      <Text numberOfLines={1} style={[ink, { flex: 1 }]}>
                        {markerName(language, result.marker)}
                      </Text>
                      <Text style={dim}>
                        {result.value !== undefined
                          ? `${result.value.toLocaleString(language)} ${result.unit}`
                          : "—"}
                      </Text>
                    </View>
                  ))}
                </View>
              ))
            : empty),
      }
    : {
        meals: null,
        water: null,
        weight: null,
        supplements: null,
        workouts: null,
        alcohol: null,
        health: null,
        habits: null,
        digestion: null,
        urine: null,
        blood: null,
      };
  return (
    <View style={{ gap: 24 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={[font("title"), { flex: 1, color: c.dim }]}>{date(day)}</Text>
        {([-1, 1] as const).map((by) => (
          <Tap
            key={by}
            accessibilityRole="button"
            accessibilityLabel={t(by < 0 ? "day.previous" : "day.next")}
            disabled={by > 0 && day >= today}
            onPress={() => setDay((d) => shiftDay(d, by))}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.surface,
              opacity: by > 0 && day >= today ? 0.4 : 1,
            }}
          >
            <Icon c={c.dim} d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </Tap>
        ))}
      </View>
      {got?.day === day && got.failed && (
        <Text style={[font("body"), { color: colors.danger }]}>{t(got.failed)}</Text>
      )}
      {view?.shared.length === 0 && (
        <Text style={dim}>{t("share.nothing", { name: friend.name })}</Text>
      )}
      {view?.shared.map((category) => (
        <View key={category} style={{ gap: 4 }}>
          <Text style={dim}>
            {category === "meals" && view.foods.length > 0
              ? `${t("share.meals")} · ${unitText(language, units, "energy", view.kcal)}`
              : t(`share.${category}`)}
          </Text>
          {lines[category]}
        </View>
      ))}
      <FriendNotes key={day} account={account} friend={friend} day={day} c={c} />
    </View>
  );
}

function FriendNotes({
  account,
  friend,
  day,
  c,
}: {
  account: NonNullable<typeof configured>;
  friend: Friend;
  day: string;
  c: Palette;
}) {
  const [notes, setNotes] = useState<FriendNote[]>();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Key>();
  useEffect(() => {
    let active = true;
    account.notes(friend.id, day).then(
      (got) => active && setNotes(got),
      (error: unknown) => active && setFailed(errorKey(error, noteErrors)),
    );
    return () => {
      active = false;
    };
  }, [account, friend.id, day]);
  const send = async (add: { text: string } | { cheer: Cheer }) => {
    setBusy(true);
    setFailed(undefined);
    try {
      setNotes(await account.notes(friend.id, day, add));
      if ("text" in add) setText("");
    } catch (error) {
      setFailed(errorKey(error, noteErrors));
    }
    setBusy(false);
  };
  const remove = async (id: string) => {
    setFailed(undefined);
    try {
      await account.deleteNote(id);
      setNotes((old) => old?.filter((note) => note.id !== id));
    } catch (error) {
      setFailed(errorKey(error, noteErrors));
    }
  };
  const ink = [font("body"), { color: c.ink }];
  const dim = [font("body"), { color: c.dim }];
  return (
    <View style={{ gap: 12 }}>
      <Text style={dim}>{t("comment.title")}</Text>
      {notes?.length === 0 && <Text style={dim}>{t("comment.empty")}</Text>}
      {notes?.map((note) => (
        <View key={note.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={[ink, { flex: 1 }]}>
            <Text style={{ fontWeight: "600" }}>
              {note.from === friend.id ? friend.name : t("comment.you")}
            </Text>{" "}
            {note.cheer ? t(`cheer.${note.cheer}`) : note.text}
          </Text>
          {note.from !== friend.id && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel={t("comment.delete")}
              onPress={() => void remove(note.id)}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Icon c={c.dim} d="M6 6l12 12M18 6L6 18" size={16} />
            </Tap>
          )}
        </View>
      ))}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {cheers.map((cheer) => (
          <Chip
            key={cheer}
            label={t(`cheer.${cheer}`)}
            pressed={false}
            c={c}
            onPress={() => {
              if (!busy) void send({ cheer });
            }}
          />
        ))}
      </View>
      <TextInput
        accessibilityLabel={t("comment.placeholder")}
        placeholder={t("comment.placeholder")}
        placeholderTextColor={c.dim}
        maxLength={maxNoteLength}
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => {
          if (text.trim()) void send({ text });
        }}
        style={fieldStyle(c)}
      />
      <Button
        label={t("comment.send")}
        c={c}
        disabled={busy || !text.trim()}
        onPress={() => void send({ text })}
      />
      {failed && <Text style={[font("body"), { color: colors.danger }]}>{t(failed)}</Text>}
    </View>
  );
}

function useInbox(account: NonNullable<typeof configured>) {
  const [inbox, setInbox] = useState<InboxNote[]>([]);
  useEffect(() => {
    let active = true;
    account.inbox().then(
      (got) => active && setInbox(got),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [account]);
  return inbox;
}

function useFeed(account: NonNullable<typeof configured>, today: string, units: Units, count = 0) {
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  useEffect(() => {
    let active = true;
    if (count > 0)
      account.feed(today).then(
        (got) => active && setFeed(got),
        () => {},
      );
    return () => {
      active = false;
    };
  }, [account, today, count]);
  return Object.fromEntries(
    feed.map((entry) => {
      const view = friendDay(entry, today);
      const parts = friendLine(t, language, units, view);
      return [
        entry.id,
        parts.length > 0
          ? parts.join(" · ")
          : t(view.shared.length > 0 ? "share.empty" : "share.none"),
      ];
    }),
  );
}

function FriendList({
  account,
  today,
  units,
  c,
  onOpen,
  onSettings,
}: {
  account: NonNullable<typeof configured>;
  today: string;
  units: Units;
  c: Palette;
  onOpen: (friend: Friend, day?: string) => void;
  onSettings: () => void;
}) {
  const { friends, busy, failed, run } = useFriends(account);
  const [text, setText] = useState("");
  const details = useFeed(account, today, units, friends?.friends.length);
  const inbox = useInbox(account);
  const target = friendTarget(text);
  const dim = { color: c.dim };
  if (!friends) return failed ? <Text style={[font("body"), dim]}>{t(failed)}</Text> : null;
  if (friends.name === null)
    return (
      <View style={{ gap: 16 }}>
        <Text style={[font("body"), dim]}>{t("friends.needName")}</Text>
        <Button label={t("friends.settings")} c={c} onPress={onSettings} />
      </View>
    );
  return (
    <View style={{ gap: 24 }}>
      {inbox.length > 0 && (
        <View>
          <Text style={[font("body"), dim, { marginBottom: 4 }]}>{t("comment.inbox")}</Text>
          {inbox.slice(0, 10).map((note) => (
            <Tap
              key={note.id}
              accessibilityRole="button"
              onPress={() => onOpen({ id: note.from, name: note.name }, note.day)}
              style={{
                minHeight: 56,
                justifyContent: "center",
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderColor: c.line,
              }}
            >
              <Text numberOfLines={1} style={[font("body"), { color: c.ink }]}>
                {note.cheer ? t(`cheer.${note.cheer}`) : note.text}
              </Text>
              <Text style={[font("caption"), dim]}>
                {note.name} · {date(note.day)}
              </Text>
            </Tap>
          ))}
        </View>
      )}
      {friends.incoming.length > 0 && (
        <View>
          <Text style={[font("body"), dim, { marginBottom: 4 }]}>{t("friends.requests")}</Text>
          <FriendRows people={friends.incoming} c={c}>
            {({ id }) => (
              <>
                <Button
                  label={t("friends.decline")}
                  kind="secondary"
                  c={c}
                  disabled={busy}
                  onPress={() => void run("remove", { id })}
                />
                <Button
                  label={t("friends.accept")}
                  c={c}
                  disabled={busy}
                  onPress={() => void run("accept", { id })}
                />
              </>
            )}
          </FriendRows>
        </View>
      )}
      {friends.friends.length + friends.outgoing.length === 0 ? (
        <Text style={[font("body"), dim]}>{t("friends.empty")}</Text>
      ) : (
        <View>
          <FriendRows people={friends.friends} details={details} onOpen={onOpen} c={c} />
          <FriendRows people={friends.outgoing} caption={t("friends.requested")} c={c} />
        </View>
      )}
      <View style={{ gap: 12 }}>
        <TextInput
          accessibilityLabel={t("friends.add")}
          placeholder={t("friends.add")}
          placeholderTextColor={c.dim}
          autoCapitalize="none"
          autoCorrect={false}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => {
            if (target) void run("add", target).then((added) => added && setText(""));
          }}
          style={fieldStyle(c)}
        />
        {failed && <Text style={[font("body"), { color: colors.danger }]}>{t(failed)}</Text>}
        <Button
          label={t("friends.addButton")}
          c={c}
          disabled={busy || !target}
          onPress={() => {
            if (target) void run("add", target).then((added) => added && setText(""));
          }}
        />
      </View>
      <Button label={t("friends.settings")} kind="secondary" c={c} onPress={onSettings} />
    </View>
  );
}

function FriendSettings({ account, c }: { account: NonNullable<typeof configured>; c: Palette }) {
  const { friends, busy, failed, run } = useFriends(account);
  const docs = useDocs();
  const [name, setName] = useState<string>();
  const [open, setOpen] = useState<string | null>(null);
  if (!friends) return null;
  const sharing = sharingOf(docs.find((doc) => doc.data.kind === "sharing")?.data);
  const share = (next: Partial<Sharing>) => void store.put({ ...sharing, ...next }, sharingId);
  const shareWith = (id: string, list?: Category[]) => {
    const { [id]: _, ...others } = sharing.friends;
    share({ friends: list ? { ...others, [id]: list } : others });
  };
  const shown = name ?? friends.name ?? "";
  const dim = { color: c.dim };
  const link = inviteLink(server ?? "", friends.invite);
  const saveName = () =>
    void run("name", { name: shown.trim().toLowerCase() }).then(
      (saved) => saved && setName(undefined),
    );
  return (
    <View style={{ gap: 12, marginBottom: 32 }}>
      <Text style={[font("body"), dim]}>{t("friends.title")}</Text>
      <Text style={[font("caption"), dim]}>{t("friends.name")}</Text>
      <TextInput
        accessibilityLabel={t("friends.name")}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        value={shown}
        onChangeText={setName}
        onSubmitEditing={saveName}
        style={fieldStyle(c)}
      />
      <Text style={[font("caption"), dim]}>{t("friends.nameHint")}</Text>
      {failed && <Text style={[font("body"), { color: colors.danger }]}>{t(failed)}</Text>}
      <Button
        label={t("friends.saveName")}
        kind="secondary"
        c={c}
        disabled={busy || shown.trim().toLowerCase() === friends.name}
        onPress={saveName}
      />
      {friends.name !== null && (
        <>
          <Text style={[font("caption"), dim, { marginTop: 12 }]}>{t("friends.invite")}</Text>
          <Text selectable style={[font("body"), { color: c.ink }]}>
            {link}
          </Text>
          <Text style={[font("caption"), dim]}>{t("friends.inviteHint")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Button
              label={t("friends.share")}
              kind="secondary"
              c={c}
              onPress={() => void Share.share({ message: link })}
            />
            <Button
              label={t("friends.newInvite")}
              kind="secondary"
              c={c}
              disabled={busy}
              onPress={() => void run("invite")}
            />
          </View>
        </>
      )}
      {friends.name !== null && (
        <View style={{ gap: 8, marginTop: 12 }}>
          <Text style={[font("caption"), dim]}>{t("share.title")}</Text>
          <ShareChips
            value={sharing.all}
            encrypted={account.encrypted()}
            c={c}
            onPick={(all) => share({ all })}
          />
          <Text style={[font("caption"), dim]}>{t("share.hint")}</Text>
          <Text style={[font("caption"), dim]}>
            {t(account.encrypted() ? "share.encryptedOn" : "share.encrypted")}
          </Text>
        </View>
      )}
      <View>
        {(["friends", "outgoing"] as const).map((kind) => (
          <FriendRows
            key={kind}
            people={friends[kind]}
            caption={kind === "outgoing" ? t("friends.requested") : undefined}
            open={open}
            {...(kind === "friends" && {
              onOpen: ({ id }: Friend) => setOpen(open === id ? null : id),
              below: open && (
                <ShareChips
                  value={sharedWith(sharing, open)}
                  same={!sharing.friends[open]}
                  encrypted={account.encrypted()}
                  c={c}
                  onSame={() => shareWith(open)}
                  onPick={(list) => shareWith(open, list)}
                />
              ),
            })}
            c={c}
          >
            {({ id }) => (
              <Button
                label={t("friends.remove")}
                kind="remove"
                c={c}
                disabled={busy}
                onPress={() => void run("remove", { id })}
              />
            )}
          </FriendRows>
        ))}
      </View>
    </View>
  );
}

function useUnread(signedIn: boolean, open: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    void watchFriends(signedIn).catch(() => {});
    if (!configured || !signedIn) return undefined;
    const account = configured;
    let active = true;
    const poll = () => {
      if (AppState.currentState !== "active") return;
      if (open) void checkFriends(true).catch(() => {});
      account.friends(open ? "seen" : undefined).then(
        (got) => active && setCount(got.unread + got.incoming.length),
        () => {},
      );
    };
    poll();
    const timer = setInterval(poll, 120_000);
    const sub = AppState.addEventListener("change", poll);
    return () => {
      active = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [signedIn, open]);
  return signedIn ? count : 0;
}
