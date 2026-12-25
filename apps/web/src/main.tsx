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
  StrictMode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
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
} from "@trackio/core/journal";
import {
  clockOn,
  pickDay,
  timeOn,
  bowelsOn,
  bristols,
  bristolOf,
  consistencyOf,
  glassMl,
  lastWaterMl,
  dayOf,
  dayTitle,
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
  timeline,
  stomachs,
  total,
  urineAmounts,
  urineColors,
  type Bristol,
  type Data,
  type EntryDoc,
  type Food,
} from "@trackio/core/diary";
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
  targetKg,
  targetDimension,
  targets,
  type Profile,
} from "@trackio/core/goals";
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
  alcoholSummary,
  defaultDrink,
  drinkInfo,
  drinkPresets,
  drinksOn,
  drinkTypes,
  type DrinkType,
} from "@trackio/core/alcohol";
import {
  formatClock,
  formatScreenTime,
  screenLimitPresets,
  screenPresets,
  screenSuggestions,
  screenSummary,
  screenTimeId,
  screenTimeOn,
  sessionState,
  type ScreenEntry,
  type ScreenSession,
} from "@trackio/core/screentime";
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
  loadBls,
  offMinLength,
  searchBls,
  amountDimension,
  quickAmounts,
  foodKey,
  offFood,
  searchOnline,
  per100,
  dietWarning,
  uniqueFoods,
  type BlsRow,
  type OffHit,
} from "@trackio/core/food";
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
import { removeImportedHealthData, type HealthSource } from "@trackio/core/healthImport";
import {
  isOverdue,
  todoCategories,
  todoIcs,
  todosOf,
  type TodoCategory,
} from "@trackio/core/todos";
import servingVegetables from "./assets/servings/vegetables.jpg";
import servingFruit from "./assets/servings/fruit.jpg";
import servingPotatoes from "./assets/servings/potatoes.jpg";
import servingGrains from "./assets/servings/grains.jpg";
import servingMeat from "./assets/servings/meat.jpg";
import servingCheese from "./assets/servings/cheese.jpg";
import servingNuts from "./assets/servings/nuts.jpg";
import servingFat from "./assets/servings/fat.jpg";
import { importJson, toJson, type Files } from "@trackio/core/backup";
import { importTrainioBackup, isTrainioBackupText } from "@trackio/core/trainio";
import { summary, summaryMarkdown } from "@trackio/core/summary";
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
  clockFormat,
  dayFormat,
  languages,
  pickLanguage,
  translator,
  type Key,
  type Language,
} from "@trackio/core/i18n";
import {
  nutrientGroups,
  extras,
  limits,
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
  schemeOf,
  settingsId,
  settingsOf,
  shownExtras,
  toggleNutrient,
  workoutFinaleOf,
  workoutFinales,
  type Settings,
  type Theme,
} from "@trackio/core/settings";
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
import { addDraftExercise, workoutsOf } from "@trackio/core/workouts";
import {
  account as configured,
  aiConfig,
  server,
  photoStore,
  store,
  undo,
  weatherCache,
  workoutDraft,
} from "./store.ts";
import {
  ActivityForm,
  ExerciseForm,
  ExerciseLibrary,
  ExerciseProgress,
  PlanForm,
  TemplateForm,
  WorkoutDetail,
  WorkoutProgress,
  WorkoutTools,
  WorkoutView,
} from "./workout.tsx";
import { finaleOf, motionFull } from "./finales.ts";
import "./index.css";

const chosen: Language | "auto" =
  languages.find((l) => l === localStorage.getItem("language")) ?? "auto";
const language = pickLanguage(chosen === "auto" ? navigator.languages : [chosen]);
const t = translator(language);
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
const hhmm = clockFormat(language);
const stamp = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });

const root = document.documentElement;
root.lang = language;
for (const [name, [size, line]] of Object.entries(type)) {
  root.style.setProperty(`--fs-${name}`, `${size / 16}rem`);
  root.style.setProperty(`--lh-${name}`, `${line / 16}rem`);
}

const dark = matchMedia("(prefers-color-scheme: dark)");
const narrow = matchMedia("not all and (min-width: 64rem) and (orientation: landscape)");
const subscribeDark = (onChange: () => void) => {
  dark.addEventListener("change", onChange);
  return () => dark.removeEventListener("change", onChange);
};
const subscribeNarrow = (onChange: () => void) => {
  narrow.addEventListener("change", onChange);
  return () => narrow.removeEventListener("change", onChange);
};
const minuteOf = () => Math.floor(Date.now() / 60_000);
const subscribeClock = (onTick: () => void) => {
  const timer = setInterval(onTick, 15_000);
  document.addEventListener("visibilitychange", onTick);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onTick);
  };
};

const macros = ["protein", "carbs", "fat"] as const;
const themes: Theme[] = ["auto", "light", "dark"];

const calendarIcon =
  "M6.5 5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM3.5 10h17M8 3v4M16 3v4";

const cameraIcon =
  "M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Zm8 8a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z";

const lists = ["food.frequent", "food.recentTitle", "food.recipesTitle"] as const;

const sidebarIcon =
  "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM9 4v16";

const railStartsMini = () => {
  try {
    const stored = localStorage.getItem("rail");
    return stored ? stored === "mini" : innerWidth < 1440;
  } catch {
    return innerWidth < 1440;
  }
};

const noSubscribe = () => () => {};

const opened = new URLSearchParams(location.search);
const invited = opened.get("friend");
const openFriends = !!invited || opened.has("friends");
if (openFriends) window.history.replaceState(null, "", location.pathname + location.hash);
let invitedLink = invited ? inviteLink(location.origin, invited) : "";

function App() {
  const docs = useSyncExternalStore(store.subscribe, store.docs);
  const activeWorkout = useSyncExternalStore(workoutDraft.subscribe, workoutDraft.get);
  const systemDark = useSyncExternalStore(subscribeDark, () => dark.matches);
  const isNarrow = useSyncExternalStore(subscribeNarrow, () => narrow.matches);
  const signedIn = useSyncExternalStore(
    configured?.subscribe ?? noSubscribe,
    () => !!configured?.state().session,
  );
  const now = new Date(useSyncExternalStore(subscribeClock, minuteOf) * 60_000);
  const today = dayOf(now);
  const [crash, setCrash] = useState(savedCrash);
  const [picked, setPicked] = useState<string>();
  const day = picked ?? today;
  const setDay = (next: string | ((day: string) => string)) =>
    setPicked((old) => pickDay(old, next, dayOf(new Date())));
  const {
    settings,
    waterEntries: entries,
    water,
    foods,
    eaten,
    planned,
    alcohol,
    screenTime,
    cycle,
    showCycle,
    weight,
    trend,
    bowels,
    lastBlood,
    flagged,
    dueBlood,
    health,
    illness,
    sleepTip: dailySleepTip,
    supplements,
    reminderAt,
    suppReminders,
    leftovers,
    goals,
    profile,
    week: { days, average },
    ring,
    due,
    pending,
    lastCheckin,
  } = dayView(docs, day, now);
  const { units } = settings;
  const scheme = schemeOf(settings.theme, systemDark);
  const [panel, setPanel] = useState<Panel>(openFriends ? "friends" : null);
  const [settingsGroup, setSettingsGroup] = useState<string | null>(null);
  const [finaleNote, setFinaleNote] = useState("");
  const toggleSettingsGroup = (id: string) => setSettingsGroup((cur) => (cur === id ? null : id));
  const unread = useUnread(signedIn, panel === "friends");
  const [screenSession, setScreenSession] = useState<ScreenSession | null>(() => {
    try {
      const raw = localStorage.getItem("trackio:screenSession");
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
  });
  const [sessionNow, setSessionNow] = useState(() => Date.now());
  const updateScreenSession = (next: ScreenSession | null) => {
    setScreenSession(next);
    setSessionNow(Date.now());
    try {
      if (next) localStorage.setItem("trackio:screenSession", JSON.stringify(next));
      else localStorage.removeItem("trackio:screenSession");
    } catch {}
  };
  useEffect(() => {
    if (!screenSession) return undefined;
    const id = window.setInterval(() => setSessionNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [screenSession]);
  const liveScreen = screenSession ? sessionState(screenSession, sessionNow) : undefined;
  const [tab, setTab] = useState<Tab>("diary");
  const [mini, setMini] = useState(railStartsMini);
  const dated = tab === "diary" || tab === "health";
  const [onboarding, setOnboarding] = useState(false);
  const [fetchedAi, setFetchedAi] = useState<ServerAiInfo>({ available: false });
  const serverAi: ServerAiInfo = signedIn ? fetchedAi : { available: false };
  const aiSettings = useSyncExternalStore(aiConfig.subscribe, aiConfig.get);
  const currentAi = activeAi(aiSettings, serverAi);
  const weather = useSyncExternalStore(weatherCache.subscribe, weatherCache.get);
  const todayWeather = day === today && weather?.day === today ? weather : undefined;
  const todayWeatherCue = todayWeather ? weatherCue(todayWeather) : undefined;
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
  const touch = useRef({ x: 0, y: 0 });
  const inMeal = (meal: string) => foods.filter((doc) => doc.data.meal === meal);
  const nameOf = (meal: string) => mealName(t, settings, meal);
  const shownMeals = settings.meals.filter((m) => !m.removed);
  const { meal: open, blood: bloodDoc, supplement, habit } = panelDocs(docs, panel);
  const lastBowel = bowels.at(-1)?.data;
  const illnessAdvice = illnessAdviceText(t, illness);
  const challenges = challengesOn(docs, day);
  const habits = habitsOn(docs, day);
  const { open: openTodos } = todosOf(docs);
  const nextTodo = openTodos[0];
  const healthParts = healthLine(t, language, units, health);
  const insights = healthInsights(t, language, docs, day);
  const eat = (item: OpenLeftover, share: 1 | 0.5) =>
    undo.add(eatLeftover(item, share, day, mealsOn(settings, foods)));
  const ringSize = isNarrow ? 124 : 168;
  const ringKcal = unitNumber(language, units, "energy", ring.kcal);

  useEffect(() => {
    for (const [name, value] of Object.entries({ ...palettes[scheme], ...colors })) {
      root.style.setProperty(`--${name}`, value);
    }
    root.style.setProperty("--accent", settings.accent);
    root.style.setProperty("--accent-soft", mix(settings.accent, palettes[scheme].bg, 0.45));
    root.style.setProperty("color-scheme", scheme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", palettes[scheme].bg);
  }, [scheme, settings.accent]);

  useEffect(() => {
    void store.ready.then(() => setOnboarding(needsOnboarding(store.docs())));
  }, []);

  useEffect(() => {
    if (signedIn) void configured?.aiInfo().then(setFetchedAi);
  }, [signedIn]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!dated || panel || event.target instanceof HTMLInputElement) return;
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (by) setPicked((old) => pickDay(old, (d) => shiftDay(d, by), dayOf(new Date())));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [panel, dated]);

  const close = () => setPanel(null);
  const titleOf = (p: MealPanel) =>
    p.step === "add" ? t("meal.add", { meal: nameOf(p.meal) }) : mealTitle(t, settings, p);
  const save = (patch: Partial<Settings>) => void store.put({ ...settings, ...patch }, settingsId);

  const dayHeader = (
    <header className="px-4 pt-4 wide:px-16 wide:pt-16">
      <h1 key={day} className="mt-2 text-day font-bold tracking-[-0.03em]">
        {dayTitle(language, day, today)}
      </h1>
      <div className="mt-1 flex items-center gap-2">
        <button
          className={`flex min-h-11 min-w-0 items-center gap-2 text-title ${
            day !== today ? "rounded-full bg-accent/12 px-3 font-semibold text-accent" : "text-dim"
          } ${configured ? "" : "mr-auto"}`}
          aria-label={`${date(day)}, ${t("day.calendar")}`}
          onClick={() => setPanel("calendar")}
        >
          <span className="truncate">{date(day)}</span>
          <Icon d={calendarIcon} />
        </button>
        {configured && (
          <button
            className="mr-auto grid size-11 shrink-0 place-items-center rounded-full text-dim aria-[current]:text-accent"
            aria-label={
              unread > 0
                ? `${t("friends.title")}, ${t("friends.unread", { count: unread })}`
                : t("friends.title")
            }
            aria-current={panel === "friends" ? "true" : undefined}
            title={t("friends.title")}
            onClick={() => setPanel("friends")}
          >
            <span className="relative">
              <Icon d={friendsIcon} />
              {unread > 0 && (
                <span className="absolute -top-2 -right-2.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[0.6875rem] leading-none font-semibold text-white">
                  {unread}
                </span>
              )}
            </span>
          </button>
        )}
        {day !== today && (
          <button
            className="h-10 rounded-full bg-accent px-4 font-semibold text-white"
            onClick={() => setDay(today)}
          >
            {t("day.today")}
          </button>
        )}
        {([-1, 1] as const).map((by) => (
          <button
            key={by}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-dim disabled:opacity-40"
            aria-label={t(by < 0 ? "day.previous" : "day.next")}
            aria-keyshortcuts={by < 0 ? "ArrowLeft" : "ArrowRight"}
            title={`${t(by < 0 ? "day.previous" : "day.next")} (${by < 0 ? "←" : "→"})`}
            onClick={() => setDay((d) => shiftDay(d, by))}
          >
            <Icon d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </button>
        ))}
      </div>
      <div className="mt-6">
        <h2 className="text-dim">
          {t("week.title", { energy: unitText(language, units, "energy", average) })}
        </h2>
        <nav className="mt-2 flex gap-1.5">
          {days.map(({ day: d, kcal, goal }) => (
            <button
              key={d}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-caption transition-colors duration-150 disabled:opacity-40 ${
                d === day
                  ? "bg-accent/15 font-bold text-ink ring-2 ring-accent"
                  : "text-dim hover:bg-surface/60"
              }`}
              aria-current={d === day ? "date" : undefined}
              onClick={() => setDay(d)}
            >
              <Ring size={32} stroke={4} value={kcal / goal} />
              {short(d)} {Number(d.slice(8))}
              <Today on={d === today} />
            </button>
          ))}
        </nav>
      </div>
    </header>
  );

  return (
    <div className="wide:flex wide:h-dvh wide:bg-bg">
      <nav
        aria-label={t("app.name")}
        className={`fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-[5] flex rounded-full bg-surface p-1 wide:static wide:flex-col wide:gap-1 wide:rounded-none wide:border-r wide:border-line wide:bg-bg wide:py-10 ${mini ? "wide:w-22 wide:px-3" : "wide:w-62 wide:px-4"}`}
      >
        <div
          className={`mb-7 flex items-center justify-between narrow:hidden ${mini ? "flex-col gap-3" : "pl-4"}`}
        >
          {mini ? (
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-title font-bold text-white">
              T
            </span>
          ) : (
            <span className="text-title font-bold">{t("app.name")}</span>
          )}
          <button
            className="grid size-10 place-items-center rounded-full text-dim"
            aria-label={t(mini ? "rail.expand" : "rail.collapse")}
            aria-expanded={!mini}
            onClick={() => {
              try {
                localStorage.setItem("rail", mini ? "full" : "mini");
              } catch {}
              setMini(!mini);
            }}
          >
            <Icon d={sidebarIcon} />
          </button>
        </div>
        {tabs.map(([id, d]) => (
          <button
            key={id}
            className={`flex min-w-0 flex-auto flex-col items-center gap-0.5 rounded-full py-1.5 text-[0.6875rem] leading-4 font-medium aria-[current]:bg-bg aria-[current]:text-accent wide:h-12 wide:flex-none wide:flex-row wide:gap-3.5 wide:py-0 wide:text-body wide:aria-[current]:bg-surface ${mini ? "wide:justify-center" : "wide:px-4"}`}
            aria-current={tab === id ? "page" : undefined}
            title={mini ? t(`tab.${id}`) : undefined}
            onClick={() => {
              setTab(id);
              setPanel(null);
            }}
          >
            <Icon d={d} size={22} />
            <span className={`max-w-full truncate ${mini ? "wide:sr-only" : ""}`}>
              {t(`tab.${id}`)}
            </span>
          </button>
        ))}
      </nav>
      <main
        className="relative mx-auto flex min-h-dvh max-w-xl flex-col pb-24 wide:grid wide:h-dvh wide:max-w-none wide:min-w-0 wide:flex-1 wide:grid-cols-(--split) wide:pb-0"
        onTouchStart={(event) => {
          const { clientX, clientY } = event.touches[0]!;
          touch.current = { x: clientX, y: clientY };
        }}
        onTouchEnd={(event) => {
          const { clientX, clientY } = event.changedTouches[0]!;
          const dx = clientX - touch.current.x;
          if (
            dated &&
            !panel &&
            Math.abs(dx) > 64 &&
            Math.abs(dx) > 2 * Math.abs(clientY - touch.current.y)
          )
            setDay((d) => shiftDay(d, dx > 0 ? -1 : 1));
        }}
      >
        {tab === "diary" && (
          <>
            <div className="narrow:contents wide:grid wide:grid-rows-[auto_1fr] wide:overflow-y-auto">
              {dayHeader}

              <section className="mt-8 flex flex-col gap-6 px-4 wide:mt-10 wide:self-start wide:px-16 wide:pb-12">
                <div className="flex items-center gap-5 wide:gap-8">
                  <div className="flex shrink-0 flex-col items-center gap-1.5">
                    <Ring size={ringSize} stroke={ringSize / 12} value={ring.value}>
                      <span
                        className="text-number font-bold tracking-[-0.03em] select-text wide:text-day"
                        style={{ scale: fit(ringKcal, 6) }}
                      >
                        {ringKcal}
                      </span>
                      <span className="text-caption text-dim">
                        {t(ring.label, { unit: units.energy })}
                      </span>
                    </Ring>
                    <span className="text-caption text-dim select-text">
                      {unitNumber(language, units, "energy", eaten.kcal)}{" "}
                      {t(planned ? "home.planned" : "home.eaten")}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    {macros.map((m) => (
                      <div key={m} className="min-w-0">
                        <div className="mb-1 flex items-baseline justify-between gap-2">
                          <span className="text-caption text-dim">{t(`macro.${m}`)}</span>
                          <p className="truncate select-text">
                            <b className="text-body font-semibold">{Math.round(eaten[m])}</b>{" "}
                            <small className="text-caption text-dim">/ {goals[m]} g</small>
                          </p>
                        </div>
                        <Bar value={eaten[m] / goals[m]} color={`var(--${m})`} />
                      </div>
                    ))}
                  </div>
                </div>
                <Picked
                  values={eaten}
                  goals={goals}
                  settings={settings}
                  onDetails={() => setPanel({ details: mealsOn(settings, foods)[0] ?? "" })}
                />
                <JournalCard docs={docs} day={day} onOpen={() => setPanel("journal")} />
              </section>
            </div>

            <div className="pane narrow:contents wide:overflow-y-auto wide:bg-bg">
              {illnessAdvice && (
                <button
                  className="mx-4 mt-8 block w-[calc(100%-2rem)] rounded-2xl border border-line p-4 text-left wide:mx-16 wide:mt-16 wide:w-[calc(100%-8rem)]"
                  onClick={() => setPanel("health")}
                >
                  <p className="text-caption text-dim">
                    {t(illness.phase === "sick" ? "sick.bannerSick" : "sick.bannerRecovery")}
                  </p>
                  <p className="mt-1">{illnessAdvice}</p>
                </button>
              )}
              {suppReminders && suppReminders.length > 0 && (
                <div className="mx-4 mt-6 rounded-2xl border border-line p-4 wide:mx-16 wide:mt-8">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-caption text-dim">
                      {t("supp.dueTitle")}
                      {suppReminders.some((r) => r.reason === "meal")
                        ? ` · ${t("supp.dueMeal")}`
                        : suppReminders.some((r) => r.reason === "evening")
                          ? ` · ${t("supp.dueEvening")}`
                          : ""}
                    </p>
                    <button
                      type="button"
                      className="text-caption text-accent"
                      onClick={() => setPanel("supplements")}
                    >
                      {t("supp.dueManage")}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {suppReminders.map(({ id, data }) => (
                      <button
                        key={id}
                        type="button"
                        aria-label={t("supp.take", { name: data.name })}
                        className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-caption font-medium"
                        onClick={() =>
                          void store.put(
                            { kind: "intake", day, supplement: id, doses: 1, at: Date.now() },
                            intakeId(id, day),
                          )
                        }
                      >
                        <span className="size-4 rounded-full border-[1.5px] border-line" />
                        <span>{data.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {pending && (
                <div className="mx-4 mt-8 rounded-2xl border border-line p-4 wide:mx-16 wide:mt-16">
                  <h2 className="font-semibold">{t("checkin.title")}</h2>
                  <p className="text-caption text-dim">{t("checkin.prompt")}</p>
                  <div className="mt-4 flex flex-wrap justify-end gap-3">
                    <button
                      className={secondary}
                      onClick={() =>
                        void store.put(
                          { ...checkinOn(docs, pending), status: "skipped" },
                          checkinId(pending),
                        )
                      }
                    >
                      {t("checkin.skip")}
                    </button>
                    <button className={primary} onClick={() => setPanel("checkin")}>
                      {t(answered(checkinOn(docs, pending)) ? "checkin.continue" : "checkin.start")}
                    </button>
                  </div>
                </div>
              )}
              {leftovers.length > 0 && (
                <div className="mx-4 mt-6 rounded-2xl border border-line p-4 wide:mx-16 wide:mt-8">
                  <p className="text-caption text-dim">{t("leftover.title")}</p>
                  <div className="mt-3 flex flex-col gap-3">
                    {leftovers.map((item) => {
                      const { doc } = item;
                      const d = amountDimension(doc.data.food);
                      return (
                        <div
                          key={doc.id}
                          className="flex flex-col gap-2.5 border-t border-line pt-3 first:border-t-0 first:pt-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{doc.data.food.name}</p>
                              <p className="text-caption text-dim">
                                {t(
                                  item.cookedGrams
                                    ? "leftover.remainingCooked"
                                    : "leftover.remaining",
                                  {
                                    amount: unitText(
                                      language,
                                      units,
                                      d,
                                      item.cookedGrams ?? item.grams,
                                    ),
                                    kcal: unitText(language, units, "energy", item.kcal),
                                  },
                                )}
                              </p>
                              {doc.data.note && (
                                <p className="truncate text-caption text-dim">{doc.data.note}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={t("leftover.discard", { name: doc.data.food.name })}
                              className="grid size-8 shrink-0 place-items-center rounded-full text-dim"
                              onClick={() => undo.change(doc, discardLeftover(doc.data))}
                            >
                              ×
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              className="rounded-full bg-ink px-3.5 py-1.5 text-caption font-semibold text-bg"
                              onClick={() => eat(item, 1)}
                            >
                              {t("leftover.eatAll")}
                            </button>
                            {item.canHalve && (
                              <button
                                type="button"
                                className="rounded-full bg-surface px-3 py-1.5 text-caption font-medium"
                                onClick={() => eat(item, 0.5)}
                              >
                                {t("leftover.eatHalf")}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <section className="mx-4 mt-8 flex flex-col border-t border-line wide:mx-16 wide:first:mt-16">
                {mealsOn(settings, foods).map((meal) => (
                  <div
                    key={meal}
                    className="flex items-center gap-2 border-b border-line wide:gap-3"
                  >
                    <h2 className="min-w-0 flex-1 text-title font-semibold wide:text-heading wide:tracking-[-0.015em]">
                      <button
                        className="flex w-full items-center gap-2 rounded-xl py-3 text-left aria-[current]:text-accent wide:py-4"
                        aria-current={
                          open?.step === "list" && open.meal === meal ? "true" : undefined
                        }
                        onClick={() => setPanel({ meal, step: "list" })}
                      >
                        <span className="truncate">{nameOf(meal)}</span>
                        <span className="ml-auto shrink-0 text-body font-normal text-dim">
                          {inMeal(meal).length
                            ? unitText(language, units, "energy", total(inMeal(meal)).kcal)
                            : "–"}
                          {planned && inMeal(meal).length > 0 && ` · ${t("home.planned")}`}
                        </span>
                        <span className="text-dim">
                          <Icon d="M9 6l6 6-6 6" size={16} />
                        </span>
                      </button>
                    </h2>
                    <button
                      className={plus}
                      aria-label={t("meal.add", { meal: nameOf(meal) })}
                      onClick={() => setPanel({ meal, step: "add" })}
                    >
                      +
                    </button>
                  </div>
                ))}
              </section>

              <section className="mt-8 flex flex-col gap-8 px-4 pb-16 wide:px-16">
                <div>
                  <div className="flex items-end gap-2">
                    <button className="min-w-0 flex-1 text-left" onClick={() => setPanel("water")}>
                      <TileTitle>{t("water.title")}</TileTitle>
                      <p className="truncate text-number font-semibold tracking-[-0.02em]">
                        {unitNumber(language, units, "volume", water)}{" "}
                        <span className="text-body font-normal tracking-normal text-dim">
                          {t("water.of", {
                            goal: unitText(language, units, "volume", goals.waterMl),
                          })}
                        </span>
                      </p>
                    </button>
                    <button
                      className={plus}
                      aria-label={t("water.add", {
                        amount: unitText(language, units, "volume", lastWaterMl(docs)),
                      })}
                      onClick={() => addWater(day, lastWaterMl(docs))}
                    >
                      +
                    </button>
                  </div>
                  <div
                    className="mt-4 flex h-8 gap-2 wide:mt-3 wide:h-6 wide:gap-1"
                    role="img"
                    aria-label={t("water.entries", { count: entries.length })}
                  >
                    {Array.from({ length: Math.ceil(goals.waterMl / glassMl) }, (_, i) => (
                      <i
                        key={i}
                        className={`grow flex-1 rounded-lg ${i < water / glassMl ? "bg-water" : "bg-line"}`}
                      />
                    ))}
                  </div>
                </div>
                <button className="min-w-0 text-left" onClick={() => setPanel("weight")}>
                  <TileTitle>{t("weight.average")}</TileTitle>
                  <WeightValue {...weight} units={units} />
                  <span className="relative mt-4 block h-8 border-b-[1.5px] border-dashed border-line wide:mt-3 wide:h-6">
                    {trend && <Line points={trend.points} />}
                  </span>
                </button>
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <button className="text-left text-dim" onClick={() => setPanel("habits")}>
                      {t("habit.title")}
                    </button>
                    {habits.length > 0 && (
                      <button
                        className="text-caption text-accent"
                        onClick={() => setPanel("habits")}
                      >
                        {t("journal.openEntry")}
                      </button>
                    )}
                  </div>
                  <div className="rounded-2xl bg-surface px-4 py-1">
                    {habits.length === 0 ? (
                      <button
                        className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"
                        onClick={() => setPanel("habits")}
                      >
                        <span className="truncate text-dim">{t("habit.empty")}</span>
                        <span className="shrink-0 text-dim">
                          <Icon d="M9 6l6 6-6 6" size={16} />
                        </span>
                      </button>
                    ) : (
                      <ul>
                        {habits.map((item) => (
                          <HabitRow
                            key={item.id}
                            item={item}
                            day={day}
                            onOpen={() => setPanel({ habit: item.id })}
                          />
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div>
                  <h2 className="mb-2 text-dim">{t("diary.more")}</h2>
                  <div className="divide-y divide-line rounded-2xl bg-surface">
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
                          Boolean(nextTodo && isOverdue(nextTodo.data, today)),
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
                              : t("screen.tileSession", {
                                  clock: formatClock(liveScreen.elapsedSec),
                                })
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
                    ).map(([target, label, value, alert]) => (
                      <button
                        key={target}
                        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left"
                        onClick={() => setPanel(target)}
                      >
                        <span className="shrink-0 font-medium text-ink">{label}</span>
                        <span
                          className={`min-w-0 truncate text-right ${alert ? "text-danger" : "text-dim"}`}
                        >
                          {value}
                        </span>
                        <span className="shrink-0 text-dim">
                          <Icon d="M9 6l6 6-6 6" size={16} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
        {tab === "health" && (
          <div className={`pb-16 wide:overflow-y-auto ${panel ? "" : "wide:col-span-2"}`}>
            {dayHeader}
            <div className="wide:grid wide:grid-cols-2 wide:items-start">
              <div>
                <div className="mx-4 mt-8 max-w-2xl rounded-2xl border border-line bg-surface p-4 wide:mx-16">
                  <button
                    className="flex w-full items-center justify-between gap-2 text-left"
                    onClick={() => setPanel("health")}
                  >
                    <span className="inline-flex items-center gap-2 text-caption font-semibold text-accent">
                      <i className="size-2 rounded-full bg-accent" />
                      {t("insight.sleep")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-caption font-medium text-dim">
                      {t("sleep.log")}
                      <Icon d="M9 6l6 6-6 6" size={14} />
                    </span>
                  </button>
                  {health.sleepScore !== undefined || health.sleepHours !== undefined ? (
                    <div className="mt-3 flex flex-wrap items-baseline gap-6">
                      {health.sleepScore !== undefined && (
                        <div>
                          <p className="text-caption text-dim">{t("sleep.scoreLabel")}</p>
                          <p className="text-number font-bold tracking-[-0.02em] text-ink">
                            {health.sleepScore}
                            <span className="text-body font-normal text-dim"> / 100</span>
                          </p>
                        </div>
                      )}
                      {health.sleepHours !== undefined && (
                        <div>
                          <p className="text-caption text-dim">{t("health.sleep")}</p>
                          <p className="text-title font-semibold text-ink">
                            {formatSleepHours(health.sleepHours)}
                          </p>
                        </div>
                      )}
                      {(health.bed || health.wake) && (
                        <p className="text-caption text-dim tabular-nums">
                          {[health.bed, health.wake].filter(Boolean).join(" – ")}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-body text-dim">{t("sleep.empty")}</p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={secondary} onClick={() => setPanel("health")}>
                      {t("sleep.log")}
                    </button>
                    {currentAi.ready &&
                      (health.sleepScore !== undefined || health.sleepHours !== undefined) && (
                        <button
                          type="button"
                          className={primary}
                          onClick={() => {
                            const parts = [
                              health.sleepScore !== undefined
                                ? `${health.sleepScore}/100`
                                : undefined,
                              health.sleepHours !== undefined
                                ? formatSleepHours(health.sleepHours)
                                : undefined,
                            ]
                              .filter(Boolean)
                              .join(", ");
                            setTab("coach");
                            void coaching.ask(
                              t("sleep.explainPrompt", { day: longDate(day), summary: parts }),
                            );
                          }}
                        >
                          {t("sleep.explainAi")}
                        </button>
                      )}
                  </div>
                </div>
                {illnessAdvice && (
                  <button
                    className="mx-4 mt-8 block w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-line p-4 text-left wide:mx-16 wide:w-[calc(100%-8rem)]"
                    onClick={() => setPanel("health")}
                  >
                    <p className="text-caption text-dim">
                      {t(illness.phase === "sick" ? "sick.bannerSick" : "sick.bannerRecovery")}
                    </p>
                    <p className="mt-1">{illnessAdvice}</p>
                  </button>
                )}
                {dailySleepTip && (
                  <button
                    className="mx-4 mt-8 block w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-line p-4 text-left wide:mx-16 wide:w-[calc(100%-8rem)]"
                    onClick={() => setPanel("health")}
                  >
                    <p className="text-caption text-dim">{t("sleep.tipTitle")}</p>
                    <p className="mt-1">{sleepTipText(t, dailySleepTip)}</p>
                  </button>
                )}
                {todayWeather && (
                  <div className="mx-4 mt-4 max-w-2xl rounded-2xl border border-line p-4 wide:mx-16">
                    <p className="text-caption text-dim">
                      {t("weather.title")} · {placeName(t, todayWeather.location)}
                    </p>
                    <p className="mt-1 font-medium">
                      {weatherSummaryLine(t, language, units, todayWeather)}
                    </p>
                    {todayWeatherCue && (
                      <p className="mt-1 text-dim">{weatherCueText(t, todayWeatherCue)}</p>
                    )}
                  </div>
                )}
                {dueBlood && dueBlood.data.nextCheck && (
                  <div className="mx-4 mt-8 rounded-2xl border border-line p-4 max-w-2xl wide:mx-16">
                    <h2 className="font-semibold">{t("blood.dueTitle")}</h2>
                    <p className="text-caption text-dim">
                      {t("blood.dueOn", { date: longDate(dueBlood.data.nextCheck) })}
                    </p>
                    {dueBlood.data.advice && <p className="mt-2">{dueBlood.data.advice}</p>}
                    <div className="mt-4 flex flex-wrap justify-end gap-3">
                      <button
                        className={secondary}
                        onClick={() => setPanel({ blood: dueBlood.id })}
                      >
                        {t("blood.openTest")}
                      </button>
                      <button
                        className={primary}
                        onClick={() =>
                          setPanel({
                            blood: `blood:${newId()}`,
                            draft: { kind: "blood", day, results: [] },
                          })
                        }
                      >
                        + {t("blood.new")}
                      </button>
                    </div>
                  </div>
                )}
                {insights.cards.map((card) => (
                  <div
                    key={card.title}
                    className="mx-4 mt-4 max-w-2xl rounded-2xl border border-line p-4 wide:mx-16"
                  >
                    <p className="text-caption text-dim">{card.title}</p>
                    <p className="mt-1">{card.text}</p>
                  </div>
                ))}
              </div>
              <div>
                {(insights.trends.length > 0 || insights.goal) && (
                  <section className="mt-8 max-w-2xl px-4 wide:px-16">
                    <h2 className="mb-1 text-dim">{t("insight.trends")}</h2>
                    <ul>
                      {[...insights.trends, ...(insights.goal ? [insights.goal] : [])].map(
                        (row) => (
                          <li key={row.title}>
                            <button
                              className="flex min-h-11 w-full items-baseline justify-between gap-4 border-b border-line py-2 text-left"
                              onClick={() => row.panel && setPanel(row.panel)}
                            >
                              <span className="truncate">{row.title}</span>
                              <span className="shrink-0 text-dim">{row.text}</span>
                            </button>
                          </li>
                        ),
                      )}
                    </ul>
                  </section>
                )}
                <section className="mt-8 grid gap-8 px-4 wide:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] wide:gap-x-16 wide:px-16">
                  <button className="min-w-0 text-left" onClick={() => setPanel("blood")}>
                    <TileTitle>{t("blood.title")}</TileTitle>
                    <p className="truncate">
                      {lastBlood
                        ? `${t("blood.last", { date: date(lastBlood.data.day) })}${flagged ? ` · ${t("blood.flagged", { count: flagged })}` : ""}`
                        : t("health.empty")}
                    </p>
                  </button>
                  {challenges.length > 0 && (
                    <button className="min-w-0 text-left" onClick={() => setPanel("challenges")}>
                      <TileTitle>{t("challenge.title")}</TileTitle>
                      <p className="truncate">{challengeLine(t, challenges)}</p>
                    </button>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}
        {tab === "coach" && (
          <div
            className={`flex flex-1 flex-col px-4 pt-4 wide:overflow-y-auto wide:px-16 wide:pt-16 wide:pb-0 ${panel ? "" : "wide:col-span-2"}`}
          >
            <div className="flex w-full flex-1 flex-col">
              <h1 className="mb-6 text-day font-bold tracking-[-0.03em]">{t("tab.coach")}</h1>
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
                  onProfile={() => setPanel("profile")}
                  onSettings={() => setTab("settings")}
                />
              ) : (
                <div>
                  <p className="text-dim">{t("ai.statusNone")}</p>
                  <button className={`${primary} mt-6`} onClick={() => setTab("settings")}>
                    {t("coach.configureModel")}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        {tab === "workout" && (
          <div
            className={`px-4 pt-4 wide:overflow-y-auto wide:px-16 wide:pt-16 ${panel ? "" : "wide:col-span-2"}`}
          >
            <WorkoutView
              docs={docs}
              today={today}
              draft={activeWorkout}
              units={units}
              language={language}
              t={t}
              onOpenLibrary={() => setPanel("exerciseLibrary")}
              onOpenProgress={() => setPanel("workoutProgress")}
              onOpenTools={() => setPanel("workoutTools")}
              onPickExercise={() => setPanel("exercisePicker")}
              onOpenWorkout={(id) => setPanel({ workout: id })}
              onLogActivity={() => setPanel({ activity: undefined })}
              onEditTemplate={(id) => setPanel({ template: id })}
              onEditPlan={(id) => setPanel({ plan: id })}
            />
          </div>
        )}

        {panel === "calendar" && (
          <Sheet title={t("day.calendar")} onClose={close}>
            <Calendar
              docs={docs}
              day={day}
              today={today}
              onPick={(d) => {
                setDay(d);
                close();
              }}
            />
          </Sheet>
        )}
        {configured && panel === "friends" && (
          <Sheet title={t("friends.title")} onClose={close}>
            {signedIn ? (
              <FriendList
                account={configured}
                today={today}
                units={units}
                prefill={invitedLink}
                onAdded={() => (invitedLink = "")}
                onOpen={({ id, name }, on) =>
                  setPanel({ friend: id, name, ...(on && { day: on }) })
                }
                onSettings={() => setPanel("profile")}
              />
            ) : (
              <div className="flex flex-col items-start gap-4">
                <p className="text-dim">{t("friends.signedOut")}</p>
                <button className={primary} onClick={() => setPanel("profile")}>
                  {t("friends.signIn")}
                </button>
              </div>
            )}
          </Sheet>
        )}
        {configured && panel && typeof panel === "object" && "friend" in panel && (
          <Sheet
            title={panel.name}
            back={t("friends.title")}
            onBack={() => setPanel("friends")}
            onClose={close}
          >
            <FriendDayView
              key={`${panel.friend}:${panel.day ?? ""}`}
              account={configured}
              friend={{ id: panel.friend, name: panel.name }}
              today={today}
              start={panel.day ?? today}
              units={units}
            />
          </Sheet>
        )}
        {panel === "export" && (
          <Sheet title={t("export.title")} onClose={close}>
            <Export docs={docs} today={today} />
          </Sheet>
        )}
        {panel === "profile" && (
          <Sheet title={t("profile.title")} autosave onClose={close}>
            {configured && <Account account={configured} today={today} />}
            {configured && signedIn && <FriendSettings account={configured} docs={docs} />}
            <Goals
              key={Object.values(units).join()}
              docs={docs}
              day={day}
              units={units}
              onWeight={() => setPanel("weight")}
            />
            <h3 className="mt-8 mb-3 text-dim">{t("profile.about")}</h3>
            <div className="flex flex-col gap-6">
              {(["diet", "eating", "health"] as const).map((part) => (
                <About key={part} profile={profile} part={part} />
              ))}
            </div>
            <Notes docs={docs} day={today} />
            <MemorySection docs={docs} />
          </Sheet>
        )}
        {tab === "settings" && (
          <div
            className={`px-4 pt-4 pb-16 wide:overflow-y-auto wide:px-16 wide:pt-16 ${panel ? "" : "wide:col-span-2"}`}
          >
            <h1 className="text-day font-bold tracking-[-0.03em]">{t("settings.title")}</h1>
            <p className="mt-1 mb-6 text-caption text-dim">{t("autosave")}</p>
            <div className="flex max-w-2xl flex-col gap-3">
              <button
                className="flex w-full items-center justify-between rounded-2xl bg-surface px-4 py-4 text-left font-semibold aria-[current]:text-accent"
                aria-current={panel === "profile" ? "true" : undefined}
                onClick={() => setPanel("profile")}
              >
                {t("profile.title")}
                <span className="text-dim">
                  <Icon d="M9 6l6 6-6 6" size={16} />
                </span>
              </button>
              <SettingsGroup
                title={t("settings.group.appearance")}
                hint={`${t(`theme.${settings.theme}`)} · ${t(`language.${chosen}`)}`}
                open={settingsGroup === "appearance"}
                onToggle={() => toggleSettingsGroup("appearance")}
              >
                <h3 className="mb-3 text-dim">{t("language.title")}</h3>
                <Segmented
                  options={["auto" as const, ...languages]}
                  value={chosen}
                  label={(l) => t(`language.${l}`)}
                  onPick={(l) => {
                    localStorage.setItem("language", l);
                    location.reload();
                  }}
                />
                <h3 className="mt-6 mb-3 text-dim">{t("theme.title")}</h3>
                <Segmented
                  options={themes}
                  value={settings.theme}
                  label={(theme) => t(`theme.${theme}`)}
                  onPick={(theme) => save({ theme })}
                />
                <h3 className="mt-6 mb-3 text-dim">{t("accent.title")}</h3>
                <Accent color={settings.accent} onPick={(accent) => save({ accent })} />
              </SettingsGroup>
              <SettingsGroup
                title={t("settings.group.tracking")}
                hint={`${shownMeals.length} ${t("meals.title")} · ${units.weight} · ${units.height}`}
                open={settingsGroup === "tracking"}
                onToggle={() => toggleSettingsGroup("tracking")}
              >
                <h3 className="mb-1 text-dim">{t("meals.title")}</h3>
                <p className="mb-3 text-caption text-dim">{t("meals.hint")}</p>
                <div className="flex flex-col gap-2">
                  {shownMeals.map(({ id }, i) => (
                    <div key={id} className="flex items-center gap-1">
                      <input
                        className={field}
                        aria-label={t("meals.name")}
                        defaultValue={nameOf(id)}
                        onChange={(event) =>
                          save({
                            meals: patchMeal(settings.meals, id, { name: event.target.value }),
                          })
                        }
                      />
                      {(
                        [
                          ["meals.up", "M6 15l6-6 6 6", i - 1, i === 0],
                          ["meals.down", "M6 9l6 6 6-6", i + 1, i === shownMeals.length - 1],
                        ] as const
                      ).map(([label, d, to, disabled]) => (
                        <button
                          key={label}
                          className="grid size-10 shrink-0 place-items-center rounded-full text-dim disabled:opacity-30"
                          aria-label={t(label, { meal: nameOf(id) })}
                          disabled={disabled}
                          onClick={() => save({ meals: moveMeal(settings.meals, i, to) })}
                        >
                          <Icon d={d} />
                        </button>
                      ))}
                      <button
                        className="grid size-10 shrink-0 place-items-center rounded-full text-dim disabled:opacity-30"
                        aria-label={t("meals.remove", { meal: nameOf(id) })}
                        disabled={shownMeals.length === 1}
                        onClick={() =>
                          undo.change(
                            { id: settingsId, data: settings },
                            {
                              ...settings,
                              meals: patchMeal(settings.meals, id, { removed: true }),
                            },
                          )
                        }
                      >
                        <Icon d="M6 6l12 12M18 6 6 18" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className="rounded-full bg-bg px-4 py-2 font-semibold"
                    onClick={() => save({ meals: [...settings.meals, { id: newId() }] })}
                  >
                    + {t("meals.add")}
                  </button>
                  {settings.meals
                    .filter((m) => m.removed)
                    .map(({ id }) => (
                      <button
                        key={id}
                        className="rounded-full px-4 py-2 text-dim"
                        onClick={() =>
                          save({ meals: patchMeal(settings.meals, id, { removed: false }) })
                        }
                      >
                        {t("meals.restore", { meal: nameOf(id) })}
                      </button>
                    ))}
                </div>
                <h3 className="mt-6 mb-1 text-dim">{t("nutrients.title")}</h3>
                <p className="mb-3 text-caption text-dim">{t("nutrients.hint")}</p>
                <button className={secondary} onClick={() => setPanel("nutrients")}>
                  {t("nutrients.chosen", {
                    count: settings.nutrients.length,
                    total: extras.length,
                  })}
                </button>
                <h3 className="mt-6 mb-1 text-dim">{t("urine.title")}</h3>
                <p className="mb-3 text-caption text-dim">{t("urine.hint")}</p>
                <Segmented
                  options={[false, true]}
                  value={settings.urineCheck}
                  label={(on) => t(on ? "urine.on" : "urine.off")}
                  onPick={(urineCheck) => save({ urineCheck })}
                />
                <h3 className="mt-6 mb-1 text-dim">{t("checkin.title")}</h3>
                <p className="mb-3 text-caption text-dim">{t("checkin.dayHint")}</p>
                <Segmented
                  options={weekdays}
                  value={settings.checkinDay}
                  label={weekdayOf}
                  onPick={(checkinDay) => save({ checkinDay })}
                />
                <h3 className="mt-6 mb-3 text-dim">{t("units.title")}</h3>
                <div className="flex flex-col gap-2">
                  <Segmented
                    options={[metric, imperial]}
                    value={systemOf(units)}
                    label={(system) => `${system.weight} · ${system.height}`}
                    onPick={(system) => save({ units: system })}
                  />
                  {dimensions.map((d) => (
                    <div key={d} className="flex items-center gap-3">
                      <span className="flex-1">{t(`units.${d}`)}</span>
                      <div className="w-44">
                        <Segmented
                          options={unitChoices[d]}
                          value={units[d]}
                          label={(unit) => unit}
                          onPick={(unit) => save({ units: { ...units, [d]: unit } })}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <h3 className="mt-6 mb-1 text-dim">{t("workout.finale")}</h3>
                <p className="mb-3 text-caption text-dim">
                  {t(motionFull() ? "workout.finaleSub" : "workout.finaleStill")}
                </p>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Segmented
                      options={workoutFinales}
                      value={workoutFinaleOf(settings)}
                      label={(v) => t(`workout.finale.${v}`)}
                      onPick={(workoutFinale) => {
                        setFinaleNote("");
                        save({ workoutFinale });
                      }}
                    />
                  </div>
                  {motionFull() && workoutFinaleOf(settings) !== "off" && (
                    <button
                      type="button"
                      aria-label={t("workout.finaleWatch")}
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-ink"
                      onClick={(event) => {
                        const button = event.currentTarget;
                        setFinaleNote("");
                        void finaleOf(workoutFinaleOf(settings))
                          .then((finale) => finale?.play(button))
                          .then((show) => {
                            if (!show) setFinaleNote(t("workout.finaleNot"));
                          });
                      }}
                    >
                      <Icon d="M8 5.5v13l11-6.5-11-6.5Z" size={18} />
                    </button>
                  )}
                </div>
                {finaleNote && <p className="mt-2 text-caption text-dim">{finaleNote}</p>}
              </SettingsGroup>
              <SettingsGroup
                title={t("settings.group.ai")}
                hint={`${t("ai.title")} · ${t("weather.title")}`}
                open={settingsGroup === "ai"}
                onToggle={() => toggleSettingsGroup("ai")}
              >
                <AiSettings
                  config={aiSettings}
                  serverInfo={serverAi}
                  signedIn={signedIn}
                  onChange={aiConfig.set}
                />
                <h3 className="mt-6 mb-1 text-dim">{t("journal.coach")}</h3>
                <p className="mb-3 text-caption text-dim">{t("journal.coachHint")}</p>
                <Segmented
                  options={[false, true]}
                  value={settings.journalCoach !== false}
                  label={(on) => t(on ? "urine.on" : "urine.off")}
                  onPick={(on) => save({ journalCoach: on ? undefined : false })}
                />
                <WeatherSettings
                  location={settings.weatherLocation}
                  weather={weather}
                  units={units}
                  onPick={(weatherLocation) => save({ weatherLocation })}
                />
              </SettingsGroup>
              <SettingsGroup
                title={t("settings.group.data")}
                hint={`${t("wrapped.open", { year: today.slice(0, 4) })} · ${t("data.title")}`}
                open={settingsGroup === "data"}
                onToggle={() => toggleSettingsGroup("data")}
              >
                <button className={secondary} onClick={() => setPanel("wrapped")}>
                  {t("wrapped.open", { year: today.slice(0, 4) })}
                </button>
                <Summary today={today} />
                <TrackerSettings docs={docs} settings={settings} />
                <Backup onExport={() => setPanel("export")} />
              </SettingsGroup>
              <SettingsGroup
                title={t("settings.group.support")}
                hint={t("bug.title")}
                open={settingsGroup === "support"}
                onToggle={() => toggleSettingsGroup("support")}
              >
                <BugReport />
              </SettingsGroup>
            </div>
          </div>
        )}
        {panel === "wrapped" && (
          <Sheet title={t("wrapped.title", { year: today.slice(0, 4) })} onClose={close}>
            <Wrapped docs={docs} today={today} units={units} />
          </Sheet>
        )}
        {crash && (
          <CrashReport
            crash={crash}
            onDone={() => {
              try {
                localStorage.removeItem(crashKey);
              } catch {}
              setCrash(undefined);
            }}
          />
        )}
        {panel === "nutrients" && (
          <Sheet title={t("nutrients.pick")} onClose={close}>
            <p className="mb-3 text-caption text-dim">{t("nutrients.hint")}</p>
            <ul>
              {extras.map((n) => (
                <li key={n}>
                  <button
                    className="flex w-full items-center gap-3 border-b border-line py-3 text-left"
                    aria-pressed={settings.nutrients.includes(n)}
                    onClick={() => save({ nutrients: toggleNutrient(settings, n) })}
                  >
                    <span className="min-w-0 flex-1 truncate">{t(`nutrient.${n}`)}</span>
                    <span className="text-accent">
                      {settings.nutrients.includes(n) && <Icon d="M5 12l5 5L20 7" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {panel && typeof panel === "object" && "details" in panel && (
          <Sheet title={t("details.title")} onClose={close}>
            <DayDetails
              foods={foods}
              eaten={eaten}
              goals={goals}
              settings={settings}
              meal={panel.details}
              onMeal={(details) => setPanel({ details })}
              onAdd={() => setPanel({ meal: panel.details, step: "add" })}
            />
          </Sheet>
        )}
        {panel === "journal" && (
          <Sheet title={t("journal.title")} onClose={close}>
            <Journal docs={docs} day={day} today={today} setDay={setDay} onOpen={setPanel} />
          </Sheet>
        )}
        {panel === "weight" && (
          <Sheet title={t("weight.title")} autosave onClose={close}>
            <Weight key={units.weight} docs={docs} start={day} units={units} />
          </Sheet>
        )}
        {panel === "water" && (
          <Sheet title={t("water.title")} onClose={close}>
            <Water docs={docs} day={day} settings={settings} />
          </Sheet>
        )}
        {panel === "digestion" && (
          <Sheet title={t("bowel.title")} onClose={close}>
            <Digestion docs={docs} day={day} />
          </Sheet>
        )}
        {panel === "health" && (
          <Sheet title={t("health.title")} autosave onClose={close}>
            <HealthForm key={day} health={health} units={units} tip={dailySleepTip} />
          </Sheet>
        )}
        {panel === "challenges" && (
          <Sheet title={t("challenge.title")} onClose={close}>
            <Challenges docs={docs} day={day} />
          </Sheet>
        )}
        {panel === "habits" && (
          <Sheet title={t("habit.title")} onClose={close}>
            <Habits
              docs={docs}
              day={day}
              onOpen={(id, draft) => setPanel({ habit: id, ...(draft && { draft }) })}
            />
          </Sheet>
        )}
        {habit && (
          <Sheet
            title={habit.data.name}
            back={t("habit.title")}
            autosave
            onClose={() => setPanel("habits")}
          >
            <HabitForm
              key={habit.id}
              doc={habit}
              docs={docs}
              day={day}
              onDeleted={() => setPanel("habits")}
            />
          </Sheet>
        )}
        {panel === "ears" && (
          <Sheet title={t("ears.title")} onClose={close}>
            <Ears docs={docs} day={day} units={units} />
          </Sheet>
        )}
        {panel === "screentime" && (
          <Sheet title={t("screen.title")} onClose={close}>
            <ScreenTimeSheet
              docs={docs}
              day={day}
              today={today}
              units={units}
              dailyLimit={settings.dailyScreenLimit}
              onLimit={(dailyScreenLimit) => save({ dailyScreenLimit })}
              session={screenSession}
              nowMs={sessionNow}
              onSession={updateScreenSession}
            />
          </Sheet>
        )}
        {panel === "todos" && (
          <Sheet title={t("todo.title")} onClose={close}>
            <TodosSheet docs={docs} day={day} today={today} />
          </Sheet>
        )}
        {panel === "cycle" && (
          <Sheet title={t("cycle.title")} onClose={close}>
            <Cycle
              docs={docs}
              day={day}
              coach={!!settings.cycleCoach}
              onCoach={(cycleCoach) => save({ cycleCoach })}
            />
          </Sheet>
        )}
        {panel === "alcohol" && (
          <Sheet title={t("alcohol.title")} onClose={close}>
            <Alcohol
              docs={docs}
              day={day}
              today={today}
              units={units}
              weeklyLimit={settings.weeklyDrinkLimit}
              onLimit={(weeklyDrinkLimit) => save({ weeklyDrinkLimit })}
            />
          </Sheet>
        )}
        {panel === "blood" && (
          <Sheet title={t("blood.title")} onClose={close}>
            <BloodTests
              docs={docs}
              day={day}
              onOpen={(blood, draft) => setPanel({ blood, ...(draft && { draft }) })}
              onImport={() => setPanel("bloodImport")}
            />
          </Sheet>
        )}
        {panel === "bloodImport" && (
          <Sheet
            title={t("blood.importTitle")}
            back={t("blood.title")}
            onClose={() => setPanel("blood")}
          >
            <BloodImport
              day={day}
              canUseAi={currentAi.ready && (currentAi.kind === "custom" || signedIn)}
              onCancel={() => setPanel("blood")}
              onSaved={(blood) => setPanel({ blood })}
            />
          </Sheet>
        )}
        {bloodDoc && (
          <Sheet
            title={t("blood.test")}
            back={t("blood.title")}
            autosave
            onClose={() => setPanel("blood")}
          >
            <BloodForm
              key={bloodDoc.id}
              docs={docs}
              doc={bloodDoc}
              today={today}
              units={units}
              onMarker={(marker) => setPanel({ marker, test: bloodDoc.id })}
              onImport={() => {
                if (!bloodDoc.data.results.length && !bloodDoc.data.lab && !bloodDoc.data.advice) {
                  void store.remove(bloodDoc);
                }
                setPanel("bloodImport");
              }}
              onDeleted={() => setPanel("blood")}
            />
          </Sheet>
        )}
        {panel && typeof panel === "object" && "marker" in panel && (
          <Sheet
            title={markerName(language, panel.marker)}
            back={t("blood.test")}
            onClose={() => setPanel({ blood: panel.test })}
          >
            <MarkerHistory docs={docs} marker={panel.marker} />
          </Sheet>
        )}
        {panel === "supplements" && (
          <Sheet title={t("supp.title")} onClose={close}>
            <Supplements
              docs={docs}
              day={day}
              today={today}
              reminderAt={reminderAt}
              onReminderAt={(next) => save({ supplementReminderAt: next ?? "" })}
              onOpen={(id, draft) => setPanel({ supplement: id, ...(draft && { draft }) })}
            />
          </Sheet>
        )}
        {supplement && (
          <Sheet
            title={supplement.data.name}
            back={t("supp.title")}
            autosave
            onClose={() => setPanel("supplements")}
          >
            <SupplementForm
              key={supplement.id}
              doc={supplement}
              day={day}
              units={units}
              onDeleted={() => setPanel("supplements")}
            />
          </Sheet>
        )}
        {panel === "checkin" && (
          <Sheet title={t("checkin.title")} autosave onClose={close}>
            <CheckInForm key={due} docs={docs} checkin={checkinOn(docs, due)} onDone={close} />
          </Sheet>
        )}
        {panel === "checkinHistory" && (
          <Sheet title={t("checkin.history")} onClose={close}>
            <button className={`${secondary} mb-6`} onClick={() => setPanel("checkin")}>
              {t("checkin.now")}
            </button>
            <CheckInHistory docs={docs} />
          </Sheet>
        )}
        {onboarding && (
          <Onboarding
            docs={docs}
            day={today}
            units={units}
            onUnits={(next) => save({ units: next })}
            onDone={() => setOnboarding(false)}
          />
        )}
        {open?.step === "list" && (
          <Sheet title={titleOf(open)} back={weekday(day)} side="left" onClose={close}>
            {inMeal(open.meal).length ? (
              <Entries
                docs={inMeal(open.meal)}
                units={units}
                planned={planned}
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
              <p className="text-dim">{t("meal.empty")}</p>
            )}
            <button
              className="mt-8 rounded-full bg-ink px-6 py-3 font-semibold text-bg"
              onClick={() => setPanel({ meal: open.meal, step: "add", back: open })}
            >
              + {t("meal.add", { meal: nameOf(open.meal) })}
            </button>
          </Sheet>
        )}
        {open && open.step !== "list" && (
          <Sheet
            key={open.step}
            title={titleOf(open)}
            back={open.back && titleOf(open.back)}
            onBack={() => setPanel(open.back ?? null)}
            onClose={close}
          >
            {open.step === "add" && (
              <AddFood
                docs={docs}
                units={units}
                query={open.query ?? ""}
                day={day}
                meal={open.meal}
                onDone={close}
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
                    draft: {
                      kind: "recipe",
                      name: name || t("recipe.new"),
                      items: [],
                      servings: 1,
                    },
                    back: { ...open, query: name },
                  })
                }
              />
            )}
            {open.step === "describe" && (
              <DescribeMeal
                sentence={open.sentence}
                day={day}
                meal={open.meal}
                canUseAi={currentAi.ready && (currentAi.kind === "custom" || signedIn)}
                units={units}
                onLogged={() => setPanel({ meal: open.meal, step: "list" })}
                onRecipe={(draft) => {
                  const id = `recipe:${newId()}`;
                  void store.put(draft, id);
                  setPanel({ meal: open.meal, step: "recipe", id, draft, back: open });
                }}
              />
            )}
            {open.step === "new" && (
              <NewFood
                name={open.name}
                units={units}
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
            {open.step === "edit" && (
              <NewFood
                name={open.food.name}
                food={open.food}
                units={units}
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
            {open.step === "recipe" &&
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
                    onLog={(food) =>
                      setPanel({ meal: open.meal, step: "amount", food, back: open })
                    }
                    onDeleted={() => setPanel(open.back ?? null)}
                  />
                ))}
            {open.step === "amount" && (
              <Amount
                food={open.food}
                settings={settings}
                meal={open.meal}
                day={open.entry?.data.day ?? day}
                grams={open.entry?.data.grams}
                note={open.entry?.data.note}
                social={open.entry?.data.social}
                editing={!!open.entry}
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
                  if (!entry && extra.leftoverGrams > 0)
                    void store.put(leftoverOf(nextEntry, extra.leftoverGrams, extra.cookedFactor));
                  setPanel(afterLog(open));
                }}
                onAskCoach={
                  currentAi.ready
                    ? (prompt) => {
                        close();
                        setTab("coach");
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
        )}
        {(panel === "exerciseLibrary" || panel === "exercisePicker") && (
          <Sheet
            title={panel === "exercisePicker" ? t("workout.addExercise") : t("workout.library")}
            onClose={close}
          >
            <ExerciseLibrary
              docs={docs}
              language={language}
              t={t}
              mode={panel === "exercisePicker" ? "pick" : "browse"}
              onPick={(ex) => {
                workoutDraft.update((d) => addDraftExercise(d, ex, docs));
                close();
              }}
              onNew={() => setPanel({ exercise: undefined, back: panel })}
              onEdit={(id) => setPanel({ exercise: id, back: panel })}
              onProgress={(id) => setPanel({ exerciseProgress: id, back: "exerciseLibrary" })}
            />
          </Sheet>
        )}
        {panel === "workoutProgress" && (
          <Sheet title={t("workout.progress")} onClose={close}>
            <WorkoutProgress
              docs={docs}
              today={today}
              units={units}
              language={language}
              t={t}
              onOpenExercise={(id) => setPanel({ exerciseProgress: id, back: "workoutProgress" })}
            />
          </Sheet>
        )}
        {panel === "workoutTools" && (
          <Sheet title={t("workout.tools")} onClose={close}>
            <WorkoutTools
              docs={docs}
              today={today}
              units={units}
              language={language}
              t={t}
              onDone={close}
            />
          </Sheet>
        )}
        {panel && typeof panel === "object" && "exerciseProgress" in panel && (
          <Sheet
            title={exerciseName(docs, panel.exerciseProgress, language)}
            back={
              panel.back === "workoutProgress"
                ? t("workout.progress")
                : panel.back === "exerciseLibrary"
                  ? t("workout.library")
                  : t("workout.detail")
            }
            onBack={() => setPanel(panel.back)}
            onClose={close}
          >
            <ExerciseProgress
              key={panel.exerciseProgress}
              docs={docs}
              exerciseId={panel.exerciseProgress}
              units={units}
              language={language}
              t={t}
              onOpenWorkout={(workoutId) => setPanel({ workout: workoutId })}
            />
          </Sheet>
        )}
        {panel && typeof panel === "object" && "exercise" in panel && (
          <Sheet
            title={panel.exercise ? t("exercise.edit") : t("exercise.new")}
            back={panel.back === "exercisePicker" ? t("workout.addExercise") : t("workout.library")}
            onBack={() => setPanel(panel.back)}
            onClose={close}
          >
            <ExerciseForm
              docs={docs}
              {...(panel.exercise ? { id: panel.exercise } : {})}
              language={language}
              t={t}
              onDone={(created) => {
                if (panel.back === "exercisePicker" && created) {
                  workoutDraft.update((d) => addDraftExercise(d, created, docs));
                  close();
                } else {
                  setPanel(panel.back);
                }
              }}
            />
          </Sheet>
        )}
        {panel &&
          typeof panel === "object" &&
          "workout" in panel &&
          (() => {
            const found = workoutsOf(docs).find((w) => w.id === panel.workout);
            return found ? (
              <Sheet title={found.data.name} onClose={close}>
                <WorkoutDetail
                  doc={found}
                  docs={docs}
                  units={units}
                  language={language}
                  t={t}
                  onClose={close}
                  onOpenExercise={(id) =>
                    setPanel({ exerciseProgress: id, back: { workout: found.id } })
                  }
                  onEditActivity={(id) => setPanel({ activity: id })}
                  onRepeatActivity={(sport, name) => setPanel({ activity: undefined, sport, name })}
                />
              </Sheet>
            ) : null;
          })()}
        {panel && typeof panel === "object" && "activity" in panel && (
          <Sheet
            title={panel.activity ? t("workout.editActivity") : t("workout.logActivity")}
            onClose={close}
          >
            <ActivityForm
              key={panel.activity ?? `${panel.sport ?? "running"}:${panel.name ?? ""}`}
              docs={docs}
              today={today}
              {...(panel.activity ? { id: panel.activity } : {})}
              {...(panel.sport ? { initialSport: panel.sport } : {})}
              {...(panel.name ? { initialName: panel.name } : {})}
              units={units}
              t={t}
              onDone={close}
            />
          </Sheet>
        )}
        {panel && typeof panel === "object" && "template" in panel && (
          <Sheet
            title={panel.template ? t("workout.editTemplate") : t("workout.newTemplate")}
            onClose={close}
          >
            <TemplateForm
              docs={docs}
              {...(panel.template ? { id: panel.template } : {})}
              language={language}
              t={t}
              onDone={close}
            />
          </Sheet>
        )}
        {panel && typeof panel === "object" && "plan" in panel && (
          <Sheet title={panel.plan ? t("workout.editPlan") : t("workout.newPlan")} onClose={close}>
            <PlanForm
              docs={docs}
              {...(panel.plan ? { id: panel.plan } : {})}
              t={t}
              onDone={close}
            />
          </Sheet>
        )}
        <UndoBar />
        <ImageViewer />
      </main>
    </div>
  );
}

const addWater = (day: string, ml: number) =>
  void store.put({ day, kind: "water", ml, ...timeOn(day, new Date()) });

function Water({ docs, day, settings }: { docs: Doc<Data>[]; day: string; settings: Settings }) {
  const { units } = settings;
  const [amount, setAmount] = useState<(typeof urineAmounts)[number]>("normal");
  const [color, setColor] = useState<(typeof urineColors)[number]>("yellow");
  const [editing, setEditing] = useState<EntryDoc<"water">>();
  const [ml, setMl] = useState<number | undefined>(() => lastWaterMl(docs));
  const entries = timeline(docs, day);
  const health = healthOn(docs, day);
  const put = (patch: Partial<Health>) => void store.put({ ...health, ...patch }, healthId(day));
  const [time, setTime] = useState(() => clockOn(day, new Date()) ?? "");
  const at = parseClock(time);
  const caffeine = health.caffeine ?? [];
  const { own, suggested } = goalsOf(docs, day);
  return (
    <>
      <div className="mb-4">
        <FriendContextHint category="water" day={day} units={units} />
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!ml) return;
          if (editing) void store.put({ ...editing.data, ml }, editing.id);
          else addWater(day, ml);
          setEditing(undefined);
        }}
      >
        <div className="w-32">
          <NumberField
            key={editing?.id}
            label={t("water.amount", { unit: units.volume })}
            units={units}
            dimension="volume"
            value={ml}
            onChange={setMl}
          />
        </div>
        <button className={primary} disabled={!ml}>
          {t(editing ? "food.save" : "water.log")}
        </button>
        {editing && (
          <button type="button" className={secondary} onClick={() => setEditing(undefined)}>
            {t("cancel")}
          </button>
        )}
      </form>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="w-40">
          <NumberField
            label={t("water.goal", { unit: units.volume })}
            units={units}
            dimension="volume"
            value={own.waterMl}
            placeholder={suggested.waterMl}
            onChange={(value) => void setTarget(store, "waterMl", value)}
          />
        </div>
        {own.waterMl !== undefined && (
          <button
            type="button"
            className={secondary}
            onClick={() => void setTarget(store, "waterMl", undefined)}
          >
            {t("water.resetGoal")}
          </button>
        )}
      </div>
      {entries.length ? (
        <ul className="mt-6">
          {entries.map((doc) => {
            const text =
              doc.data.kind === "water"
                ? unitText(language, units, "volume", doc.data.ml)
                : t("urine.entry", {
                    amount: t(`urine.${doc.data.amount}`),
                    color: t(`urine.${doc.data.color}`),
                  });
            const water = doc.data.kind === "water" ? { ...doc, data: doc.data } : undefined;
            return (
              <li key={doc.id} className="flex items-center gap-3 border-b border-line py-1">
                <span className="w-20 shrink-0 text-dim tabular-nums select-text">
                  {hhmm(doc.data.time) || "–"}
                </span>
                {water ? (
                  <button
                    className={`min-w-0 flex-1 truncate py-2 text-left ${editing?.id === doc.id ? "font-semibold" : ""}`}
                    aria-label={t("water.edit", { entry: text })}
                    aria-pressed={editing?.id === doc.id}
                    onClick={() => {
                      setEditing(water);
                      setMl(water.data.ml);
                    }}
                  >
                    {text}
                  </button>
                ) : (
                  <span className="min-w-0 flex-1 truncate select-text">{text}</span>
                )}
                <button
                  className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                  aria-label={t("water.remove", { entry: text })}
                  onClick={() => {
                    if (editing?.id === doc.id) setEditing(undefined);
                    undo.change(doc);
                  }}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 text-dim">{t("water.empty")}</p>
      )}
      <h3 className="mt-8 mb-3 text-dim">{t("health.caffeine")}</h3>
      <form
        className="flex items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (at) put({ caffeine: [...new Set([...caffeine, at])].sort() });
        }}
      >
        <label className="flex w-36 flex-col gap-1 text-caption text-dim">
          {t("health.caffeineAt")}
          <input
            type="time"
            className={`${field} text-body text-ink tabular-nums aria-invalid:text-danger`}
            aria-invalid={!at}
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>
        <button className={secondary} disabled={!at}>
          {t("health.caffeineLog")}
        </button>
      </form>
      {caffeine.length > 0 && (
        <ul className="mt-3">
          {caffeine.map((when) => (
            <li key={when} className="flex items-center gap-3 border-b border-line py-1">
              <span className="flex-1 tabular-nums select-text">{hhmm(when)}</span>
              <button
                className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                aria-label={t("health.caffeineRemove", { time: hhmm(when) })}
                onClick={() =>
                  undo.change(
                    { id: healthId(day), data: health },
                    { ...health, caffeine: caffeine.filter((other) => other !== when) },
                  )
                }
              >
                <Icon d="M6 6l12 12M18 6 6 18" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {settings.urineCheck && (
        <>
          <h3 className="mt-8 mb-3 text-dim">{t("urine.title")}</h3>
          <p className="mb-2 text-caption text-dim">{t("urine.amount")}</p>
          <Segmented
            options={urineAmounts}
            value={amount}
            label={(a) => t(`urine.${a}`)}
            onPick={setAmount}
          />
          <p className="mt-4 mb-2 text-caption text-dim">{t("urine.color")}</p>
          <Segmented
            options={urineColors}
            value={color}
            label={(c) => t(`urine.${c}`)}
            onPick={setColor}
          />
          <button
            className={`mt-4 ${secondary}`}
            onClick={() =>
              void store.put({ day, kind: "urine", ...timeOn(day, new Date()), amount, color })
            }
          >
            {t("urine.log")}
          </button>
        </>
      )}
    </>
  );
}

function Digestion({ docs, day }: { docs: Doc<Data>[]; day: string }) {
  const [time, setTime] = useState(() => clockOn(day, new Date()) ?? "");
  const [bristol, setBristol] = useState<Bristol>(4);
  const [editing, setEditing] = useState<EntryDoc<"bowel">>();
  const at = parseClock(time);
  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!at) return;
          void store.put(
            { day, kind: "bowel", time: at, consistency: consistencyOf(bristol), bristol },
            editing?.id,
          );
          setEditing(undefined);
        }}
      >
        <label className="flex w-36 flex-col gap-1 text-caption text-dim">
          {t("bowel.time")}
          <input
            type="time"
            className={`${field} text-body text-ink tabular-nums aria-invalid:text-danger`}
            aria-invalid={!at}
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>
        <p className="mt-2 text-caption text-dim">{t("bowel.bristol")}</p>
        <Segmented
          options={bristols}
          value={bristol}
          cols={1}
          name={t("bowel.bristol")}
          label={(b) => `${b}  ${t(`bowel.bristol${b}`)}`}
          onPick={setBristol}
        />
        <div className="mt-3 flex gap-3">
          <button className={primary} disabled={!at}>
            {t(editing ? "food.save" : "bowel.log")}
          </button>
          {editing && (
            <button type="button" className={secondary} onClick={() => setEditing(undefined)}>
              {t("cancel")}
            </button>
          )}
        </div>
      </form>
      <ul className="mt-6">
        {bowelsOn(docs, day).map((doc) => (
          <li key={doc.id} className="flex items-center gap-3 border-b border-line py-1">
            <button
              className={`flex min-w-0 flex-1 items-center gap-3 py-2 text-left ${editing?.id === doc.id ? "font-semibold" : ""}`}
              aria-label={t("bowel.edit", { time: hhmm(doc.data.time) })}
              aria-pressed={editing?.id === doc.id}
              onClick={() => {
                setEditing(doc);
                setTime(doc.data.time);
                setBristol(bristolOf(doc.data));
              }}
            >
              <span className="w-20 shrink-0 text-dim tabular-nums">{hhmm(doc.data.time)}</span>
              <span className="min-w-0 flex-1">
                {doc.data.bristol
                  ? `${t("bowel.bristolType", { type: doc.data.bristol })} · ${t(`bowel.bristol${doc.data.bristol}`)}`
                  : t(`bowel.${doc.data.consistency}`)}
              </span>
            </button>
            <button
              className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
              aria-label={t("bowel.remove", { time: hhmm(doc.data.time) })}
              onClick={() => {
                if (editing?.id === doc.id) setEditing(undefined);
                undo.change(doc);
              }}
            >
              <Icon d="M6 6l12 12M18 6 6 18" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function HealthForm({
  health,
  units,
  tip,
}: {
  health: Health;
  units: Units;
  tip?: SleepTip | undefined;
}) {
  const put = (patch: Partial<Health>) =>
    void store.put({ ...health, ...patch }, healthId(health.day));
  const slept = sleptHours(health);
  const [vomitTime, setVomitTime] = useState(() => clockOn(health.day, new Date()) ?? "");
  const vomitAt = parseClock(vomitTime);
  const vomiting = health.vomiting ?? [];
  const [sexTime, setSexTime] = useState(() => clockOn(health.day, new Date()) ?? "");
  const sexAt = parseClock(sexTime);
  const sex = health.sex ?? [];
  return (
    <>
      {tip && (
        <div className="mb-6 rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{t("sleep.tipTitle")}</p>
          <p className="mt-1">{sleepTipText(t, tip)}</p>
        </div>
      )}
      {health.tracker && (
        <div className="mb-6 rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{t("tracker.title")}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption">
            {health.tracker.restingHr !== undefined && (
              <span>
                {t("tracker.metric.restingHr")}: <strong>{health.tracker.restingHr} bpm</strong>
              </span>
            )}
            {health.tracker.hrvMs !== undefined && (
              <span>
                {t("tracker.metric.hrv")}: <strong>{health.tracker.hrvMs} ms</strong>
              </span>
            )}
            {health.tracker.activeKcal !== undefined && (
              <span>
                {t("tracker.metric.activeKcal")}:{" "}
                <strong>{unitText(language, units, "energy", health.tracker.activeKcal)}</strong>
              </span>
            )}
            {health.tracker.vo2Max !== undefined && (
              <span>
                {t("tracker.metric.vo2Max")}: <strong>{health.tracker.vo2Max}</strong>
              </span>
            )}
            {health.tracker.spo2Pct !== undefined && (
              <span>
                {t("tracker.metric.spo2")}: <strong>{health.tracker.spo2Pct}%</strong>
              </span>
            )}
            {health.tracker.stress !== undefined && (
              <span>
                {t("tracker.metric.stress")}: <strong>{health.tracker.stress}</strong>
              </span>
            )}
            {health.tracker.bodyTempC !== undefined && (
              <span>
                {t("tracker.metric.bodyTemp")}:{" "}
                <strong>
                  {unitText(language, units, "temperature", health.tracker.bodyTempC)}
                </strong>
              </span>
            )}
          </div>
          {health.tracker.sleepStages && (
            <p className="mt-1 text-caption text-dim">
              {t("tracker.stages", {
                deep: health.tracker.sleepStages.deepMin ?? 0,
                rem: health.tracker.sleepStages.remMin ?? 0,
                light: health.tracker.sleepStages.lightMin ?? 0,
              })}
            </p>
          )}
        </div>
      )}
      <h3 className="mb-3 text-dim">{t("health.sleep")}</h3>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t("health.bed")}
          time
          value={health.bed}
          parse={parseClock}
          onChange={(bed) => put({ bed })}
        />
        <TextField
          label={t("health.wake")}
          time
          value={health.wake}
          parse={parseClock}
          onChange={(wake) => put({ wake })}
        />
        <NumberField
          label={t("health.hours")}
          units={units}
          value={health.sleepHours}
          {...(slept !== undefined && { placeholder: Math.round(slept * 10) / 10 })}
          onChange={(sleepHours) => put({ sleepHours })}
        />
        <NumberField
          label={t("health.score")}
          units={units}
          value={health.sleepScore}
          onChange={(sleepScore) => put({ sleepScore })}
        />
      </div>
      <p className="mt-4 mb-2 text-caption text-dim">{t("health.rested")}</p>
      <Segmented
        options={ratings}
        value={health.rested}
        cols={5}
        name={t("health.rested")}
        label={String}
        onPick={(n) => put({ rested: health.rested === n ? undefined : n })}
      />
      <div className="mt-8">
        <NumberField
          label={t("health.steps")}
          units={units}
          value={health.steps}
          onChange={(steps) => put({ steps })}
        />
      </div>
      <h3 className="mt-8 mb-3 text-dim">{t("health.status")}</h3>
      <Segmented
        options={statuses}
        value={health.status}
        cols={2}
        label={(s) => t(`health.${s}`)}
        onPick={(s) => put({ status: health.status === s ? undefined : s })}
      />
      <h3 className="mt-8 mb-3 text-dim">{t("sick.title")}</h3>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 items-end gap-3">
          <NumberField
            label={t("sick.fever", { unit: units.temperature })}
            units={units}
            dimension="temperature"
            value={health.feverC}
            placeholder={36.8}
            onChange={(feverC) => put({ feverC })}
          />
          <NumberField
            label={t("sick.diarrhea")}
            units={units}
            value={health.diarrhea}
            onChange={(n) => put({ diarrhea: n && Math.round(n) })}
          />
        </div>
        <div>
          <p className="mb-2 text-caption text-dim">{t("sick.vomiting")}</p>
          <form
            className="flex items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (vomitAt) put({ vomiting: [...vomiting, vomitAt].sort() });
            }}
          >
            <label className="flex w-36 flex-col gap-1 text-caption text-dim">
              {t("health.caffeineAt")}
              <input
                type="time"
                className={`${field} text-body text-ink tabular-nums aria-invalid:text-danger`}
                aria-invalid={!vomitAt}
                value={vomitTime}
                onChange={(event) => setVomitTime(event.target.value)}
              />
            </label>
            <button className={secondary} disabled={!vomitAt}>
              {t("sick.vomitingAdd")}
            </button>
          </form>
          {vomiting.length > 0 && (
            <ul className="mt-3">
              {vomiting.map((when, idx) => (
                <li
                  key={`${when}-${vomiting.slice(0, idx).filter((other) => other === when).length}`}
                  className="flex items-center gap-3 border-b border-line py-1"
                >
                  <span className="flex-1 tabular-nums select-text">{hhmm(when)}</span>
                  <button
                    className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                    aria-label={t("sick.vomitingRemove", { time: hhmm(when) })}
                    onClick={() => {
                      const next = vomiting.filter((_, i) => i !== idx);
                      put({ vomiting: next.length ? next : undefined });
                    }}
                  >
                    <Icon d="M6 6l12 12M18 6 6 18" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            aria-pressed={!!health.doctorVisit}
            className={`${secondary} self-start ${health.doctorVisit ? "!bg-ink !text-bg" : ""}`}
            onClick={() =>
              put({
                doctorVisit: health.doctorVisit ? undefined : true,
                ...(health.doctorVisit ? { doctorNote: undefined } : {}),
              })
            }
          >
            {t("sick.doctorVisit")}
          </button>
          {health.doctorVisit && (
            <TextField
              label={t("sick.doctorNote")}
              placeholder={t("sick.doctorNoteHint")}
              value={health.doctorNote}
              parse={(text) => text.trim()}
              onChange={(doctorNote) => put({ doctorNote })}
            />
          )}
        </div>
        <TextField
          label={t("health.symptoms")}
          value={health.symptoms}
          parse={(text) => text.trim()}
          onChange={(symptoms) => put({ symptoms })}
        />
        <TextField
          label={t("health.medication")}
          value={health.medication}
          parse={(text) => text.trim()}
          onChange={(medication) => put({ medication })}
        />
      </div>
      <h3 className="mt-8 mb-1 text-dim">{t("sex.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("sex.private")}</p>
      <form
        className="flex items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (sexAt) put({ sex: [...sex, sexAt].sort() });
        }}
      >
        <label className="flex w-36 flex-col gap-1 text-caption text-dim">
          {t("health.caffeineAt")}
          <input
            type="time"
            className={`${field} text-body text-ink tabular-nums aria-invalid:text-danger`}
            aria-invalid={!sexAt}
            value={sexTime}
            onChange={(event) => setSexTime(event.target.value)}
          />
        </label>
        <button className={secondary} disabled={!sexAt}>
          {t("sex.log")}
        </button>
      </form>
      {sex.length > 0 && (
        <ul className="mt-3">
          {sex.map((when, idx) => (
            <li
              key={`${when}-${sex.slice(0, idx).filter((other) => other === when).length}`}
              className="flex items-center gap-3 border-b border-line py-1"
            >
              <span className="flex-1 tabular-nums select-text">{hhmm(when)}</span>
              <button
                className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                aria-label={t("sex.remove", { time: hhmm(when) })}
                onClick={() => {
                  const next = sex.filter((_, i) => i !== idx);
                  put({ sex: next.length ? next : undefined });
                }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <TextField
          label={t("sex.note")}
          value={health.sexNote}
          parse={(text) => text.trim()}
          onChange={(sexNote) => put({ sexNote })}
        />
      </div>
    </>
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
  onOpen,
}: {
  item: ReturnType<typeof habitsOn>[number];
  day: string;
  onOpen: () => void;
}) {
  const { id, habit, today } = item;
  const quit = habit.goal === "quit";
  return (
    <li className="flex items-center gap-1 border-b border-line">
      {quit ? (
        <button
          className="-ml-2 grid size-11 shrink-0 place-items-center"
          aria-label={t("habit.slip", { name: habit.name })}
          onClick={() => setHabitDay(id, day, today + 1)}
        >
          <span className="grid size-7 place-items-center rounded-full bg-surface">
            <Icon d="M12 5v14M5 12h14" size={16} />
          </span>
        </button>
      ) : (
        <button
          className="-ml-2 grid size-11 shrink-0 place-items-center"
          aria-pressed={today > 0}
          aria-label={t("habit.done", { name: habit.name })}
          onClick={() => setHabitDay(id, day, today ? 0 : 1)}
        >
          <span
            className={`grid size-7 place-items-center rounded-full ${today ? "bg-accent text-white" : "border-[1.5px] border-line"}`}
          >
            {today > 0 && <Icon d="M5 12l5 5L20 7" size={16} />}
          </span>
        </button>
      )}
      <button className="flex min-w-0 flex-1 flex-col py-3 text-left" onClick={onOpen}>
        <span className="truncate">{habit.name}</span>
        <small
          className={`truncate text-caption ${quit && !item.done ? "text-danger" : "text-dim"}`}
        >
          {habitLine(t, item)}
        </small>
      </button>
      {quit && today > 0 && (
        <button
          className="flex min-h-11 shrink-0 items-center gap-1 px-2"
          aria-label={t("habit.unslip", { name: habit.name })}
          onClick={() => setHabitDay(id, day, today - 1)}
        >
          {today}
          <Icon d="M5 12h14" size={16} />
        </button>
      )}
    </li>
  );
}

function Habits({
  docs,
  day,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  onOpen: (id: string, draft?: Habit) => void;
}) {
  const list = habitsOn(docs, day);
  return (
    <>
      {list.length ? (
        <ul>
          {list.map((item) => (
            <HabitRow key={item.id} item={item} day={day} onOpen={() => onOpen(item.id)} />
          ))}
        </ul>
      ) : (
        <p className="text-dim">{t("habit.empty")}</p>
      )}
      <button
        className={`mt-6 ${primary}`}
        onClick={() =>
          onOpen(`habit:${newId()}`, {
            kind: "habit",
            name: t("habit.new"),
            goal: "build",
            perWeek: 7,
            from: day,
          })
        }
      >
        + {t("habit.add")}
      </button>
    </>
  );
}

function HabitForm({
  doc,
  docs,
  day,
  onDeleted,
}: {
  doc: Doc<Habit>;
  docs: Doc<Data>[];
  day: string;
  onDeleted: () => void;
}) {
  const [month, setMonth] = useState(shiftMonth(day, 0));
  const h = doc.data;
  const put = (patch: Partial<Habit>) => void store.put({ ...h, ...patch }, doc.id);
  const item = habitsOn([doc, ...docs.filter((d) => d.id !== doc.id)], day).find(
    (x) => x.id === doc.id,
  );
  const quit = h.goal === "quit";
  const weeks = item?.weeks ?? [];
  const top = Math.max(1, quit ? h.perWeek : Math.min(7, h.perWeek), ...weeks.map((w) => w.count));
  const grid = monthGrid(month);
  return (
    <>
      {item && <p>{habitLine(t, item)}</p>}
      <div className="mt-6">
        <TextField
          label={t("habit.name")}
          value={h.name}
          parse={(text) => text.trim()}
          onChange={(name) => name && put({ name })}
        />
      </div>
      <p className="mt-4 mb-2 text-caption text-dim">{t("habit.goal")}</p>
      <Segmented
        options={habitGoals}
        value={h.goal}
        label={(goal) => t(`habit.goal.${goal}`)}
        onPick={(goal) => goal !== h.goal && put({ goal, perWeek: goal === "build" ? 7 : 0 })}
      />
      <p className="mt-4 mb-2 text-caption text-dim">{t(`habit.perWeek.${h.goal}`)}</p>
      <Segmented
        options={quit ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7]}
        value={h.perWeek}
        cols={7}
        label={String}
        onPick={(perWeek) => put({ perWeek })}
      />
      <button
        className={`mt-6 ${chip(h.coach !== false)}`}
        onClick={() => put({ coach: h.coach === false ? undefined : false })}
      >
        {t("habit.coach")}
      </button>
      <p className="mt-8 mb-2 text-caption text-dim">{t("habit.trend")}</p>
      <div className="flex h-16 items-end gap-2">
        {weeks.map(({ start, count }) => {
          const met = quit ? count <= h.perWeek : count >= Math.min(7, h.perWeek);
          return (
            <div key={start} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={`w-full rounded ${met ? "bg-accent" : quit ? "bg-danger" : "bg-line"}`}
                style={{ height: Math.max(4, (count / top) * 44) }}
              />
              <span className="text-caption text-dim">{count}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-8 mb-4 flex items-center justify-between">
        <button
          className="grid size-10 place-items-center rounded-full bg-surface text-dim"
          aria-label={t("month.previous")}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <span className="font-semibold">{monthName(month)}</span>
        <button
          className="grid size-10 place-items-center rounded-full bg-surface text-dim"
          aria-label={t("month.next")}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <Icon d="M9 5l7 7-7 7" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {grid.slice(0, 7).map((d) => (
          <span key={d} className="text-caption text-dim">
            {short(d)}
          </span>
        ))}
        {grid.map((d) => {
          const count = item?.days[d] ?? 0;
          return (
            <span
              key={d}
              className={`mx-auto grid size-8 place-items-center rounded-full text-caption ${count ? (quit ? "bg-danger text-white" : "bg-accent text-white") : d < h.from ? "text-dim" : ""} ${d.slice(0, 7) === month.slice(0, 7) ? "" : "opacity-40"}`}
            >
              {Number(d.slice(8))}
            </span>
          );
        })}
      </div>
      <div className="mt-8">
        <button
          className="rounded-full bg-surface px-6 py-3 font-semibold text-danger"
          onClick={() => {
            const gone = habitDocs(store.docs(), doc.id);
            for (const d of gone) void store.remove(d);
            undo.offer(() => {
              for (const d of gone) void store.put(d.data, d.id);
            });
            onDeleted();
          }}
        >
          {t("habit.delete")}
        </button>
      </div>
    </>
  );
}

function Challenges({ docs, day }: { docs: Doc<Data>[]; day: string }) {
  const list = challengesOn(docs, day);
  const put = (c: (typeof list)[number], patch: Partial<Challenge>) =>
    void store.put(
      {
        kind: "challenge",
        event: c.event,
        year: c.year,
        status: c.status ?? "left",
        kept: c.kept,
        ...patch,
      },
      challengeId(c.event, c.year),
    );
  const hidden = list.filter((c) => c.status === "hidden");
  return (
    <>
      {list
        .filter((c) => c.status !== "hidden")
        .map((c) => (
          <section key={c.event} className="border-b border-line py-4">
            <h3 className="text-title font-semibold">{t(`challenge.event.${c.event}`)}</h3>
            <p className="text-caption text-dim">{t(`challenge.about.${c.event}`)}</p>
            <p className="mt-2">
              {c.day
                ? t("challenge.progress", { day: c.day, total: c.total, left: c.left })
                : t("challenge.startsIn", { days: c.startsIn })}
            </p>
            {c.status === "joined" && c.day > 0 && (
              <p className="text-dim">
                {t("challenge.streak", { streak: c.streak, done: c.done, day: c.day })}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              {c.status === "joined" ? (
                <>
                  {c.day > 0 && (
                    <button
                      aria-pressed={c.keptToday}
                      className={`${secondary} ${c.keptToday ? "!bg-ink !text-bg" : ""}`}
                      onClick={() => put(c, { kept: toggledDay(c.kept, day) })}
                    >
                      {t("challenge.kept")}
                    </button>
                  )}
                  <button className={secondary} onClick={() => put(c, { status: "left" })}>
                    {t("challenge.leave")}
                  </button>
                </>
              ) : (
                <>
                  <button className={primary} onClick={() => put(c, { status: "joined" })}>
                    {t("challenge.join")}
                  </button>
                  <button className={secondary} onClick={() => put(c, { status: "hidden" })}>
                    {t("challenge.hide")}
                  </button>
                </>
              )}
            </div>
          </section>
        ))}
      {hidden.length > 0 && (
        <>
          <h3 className="mt-8 mb-2 text-dim">{t("challenge.hidden")}</h3>
          {hidden.map((c) => (
            <div key={c.event} className="flex items-center gap-3 border-b border-line py-2">
              <span className="flex-1">{t(`challenge.event.${c.event}`)}</span>
              <button className={secondary} onClick={() => put(c, { status: "left" })}>
                {t("challenge.show")}
              </button>
            </div>
          ))}
        </>
      )}
    </>
  );
}

function Ears({ docs, day, units }: { docs: Doc<Data>[]; day: string; units: Units }) {
  const health = healthOn(docs, day);
  const sound = health.sound ?? [];
  const put = (next: Sound[]) =>
    void store.put({ ...health, sound: next.length ? next : undefined }, healthId(day));
  const [source, setSource] = useState<SoundSource>("headphones");
  const [minutes, setMinutes] = useState<number | undefined>(60);
  const dose = earDose(health);
  return (
    <>
      <p className={`text-title font-semibold ${dose >= 1 ? "text-danger" : ""}`}>
        {t("ears.dose", { dose: Math.round(dose * 100) })}
      </p>
      <p className="mt-1 text-dim">
        {dose >= 1
          ? t("ears.rest")
          : t("ears.left", { time: formatSleepHours(minutesLeft(health) / 60) })}
      </p>
      <p className="mt-1 text-caption text-dim">{t("ears.hint")}</p>
      <h3 className="mt-8 mb-3 text-dim">{t("ears.source")}</h3>
      <Segmented
        options={soundSourceIds}
        value={source}
        cols={2}
        name={t("ears.source")}
        label={(s) => t(`ears.source.${s}`)}
        onPick={setSource}
      />
      <div className="mt-4 flex items-end gap-3">
        <div className="w-36">
          <NumberField
            label={t("ears.minutes")}
            units={units}
            value={minutes}
            onChange={setMinutes}
          />
        </div>
        <button
          className={secondary}
          disabled={!minutes}
          onClick={() => minutes && put([...sound, { source, minutes }])}
        >
          {t("ears.log")}
        </button>
      </div>
      {sound.length > 0 && (
        <ul className="mt-4">
          {sound.map((entry, idx) => (
            <li
              key={`${entry.source}-${entry.minutes}-${sound.slice(0, idx).filter((other) => other.source === entry.source && other.minutes === entry.minutes).length}`}
              className="flex items-center gap-3 border-b border-line py-1"
            >
              <span className="flex-1">
                {t(`ears.source.${entry.source}`)} · {entry.minutes} min
              </span>
              <button
                className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                aria-label={t("ears.remove", {
                  source: t(`ears.source.${entry.source}`),
                  minutes: entry.minutes,
                })}
                onClick={() => put(sound.filter((_, i) => i !== idx))}
              >
                <Icon d="M6 6l12 12M18 6 6 18" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const chip = (pressed: boolean) =>
  `rounded-full px-3 py-1.5 text-caption font-medium ${pressed ? "bg-ink text-bg" : "bg-surface text-ink"}`;

function TodosSheet({ docs, day, today }: { docs: Doc<Data>[]; day: string; today: string }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TodoCategory>("health");
  const [dueDay, setDueDay] = useState(day);
  const [dueTime, setDueTime] = useState("");
  const { open, done } = todosOf(docs);

  const add = () => {
    const clean = title.trim();
    if (!clean) return;
    const at = dueTime ? parseClock(dueTime) : undefined;
    void store.put(
      {
        kind: "todo",
        title: clean,
        category,
        ...(dueDay ? { due: dueDay } : {}),
        ...(at ? { time: at } : {}),
      },
      `todo:${newId()}`,
    );
    setTitle("");
    setDueTime("");
  };

  const downloadIcs = (id: string, todo: (typeof open)[number]["data"]) => {
    const ics = todoIcs(id, todo);
    if (!ics) return;
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `trackio-${todo.due ?? "todo"}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          type="text"
          className={field}
          aria-label={t("todo.what")}
          placeholder={t("todo.whatPlaceholder")}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {todoCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={chip(category === cat)}
              onClick={() => setCategory(cat)}
            >
              {t(`todo.category.${cat}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-1 flex-col gap-1 text-caption text-dim">
            {t("todo.date")}
            <input
              type="date"
              className={`${field} text-body text-ink`}
              value={dueDay}
              onChange={(event) => setDueDay(event.target.value)}
            />
          </label>
          <label className="flex w-32 flex-col gap-1 text-caption text-dim">
            {t("todo.time")}
            <input
              type="time"
              className={`${field} text-body text-ink`}
              value={dueTime}
              onChange={(event) => setDueTime(event.target.value)}
            />
          </label>
          <button className={primary} disabled={!title.trim()}>
            + {t("todo.add")}
          </button>
        </div>
      </form>

      {open.length > 0 ? (
        <ul>
          {open.map(({ id, data }) => {
            const overdue = isOverdue(data, today);
            return (
              <li key={id} className="flex items-center gap-2 border-b border-line py-2">
                <button
                  type="button"
                  aria-label={t("todo.toggle", { title: data.title })}
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-dim"
                  onClick={() => void store.put({ ...data, doneAt: Date.now() }, id)}
                >
                  <Icon d="M5 12l5 5L20 7" size={16} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{data.title}</p>
                  <p className={`text-caption ${overdue ? "text-danger" : "text-dim"}`}>
                    {t(`todo.category.${data.category}`)}
                    {data.due ? ` · ${date(data.due)}` : ""}
                    {data.time ? ` ${data.time}` : ""}
                    {overdue ? ` · ${t("todo.overdue")}` : ""}
                  </p>
                </div>
                {data.due && (
                  <button
                    type="button"
                    aria-label={t("todo.calendar")}
                    className="rounded-full bg-surface px-3 py-1.5 text-caption text-dim"
                    onClick={() => downloadIcs(id, data)}
                  >
                    .ics
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t("todo.remove", { title: data.title })}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                  onClick={() => void store.remove({ id })}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-dim">{t("todo.empty")}</p>
      )}

      {done.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-dim">{t("todo.done")}</h3>
          <ul>
            {done.slice(0, 10).map(({ id, data }) => (
              <li key={id} className="flex items-center gap-2 border-b border-line py-2 opacity-60">
                <button
                  type="button"
                  aria-label={t("todo.toggle", { title: data.title })}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white"
                  onClick={() => {
                    const { doneAt: _drop, ...rest } = data;
                    void store.put(rest, id);
                  }}
                >
                  <Icon d="M5 12l5 5L20 7" size={16} />
                </button>
                <span className="min-w-0 flex-1 truncate line-through">{data.title}</span>
                <button
                  type="button"
                  aria-label={t("todo.remove", { title: data.title })}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                  onClick={() => void store.remove({ id })}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ScreenTimeSheet({
  docs,
  day,
  today,
  units,
  dailyLimit,
  onLimit,
  session,
  nowMs,
  onSession,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  units: Units;
  dailyLimit: number | undefined;
  onLimit: (value: number | undefined) => void;
  session: ScreenSession | null;
  nowMs: number;
  onSession: (next: ScreenSession | null) => void;
}) {
  const [minutes, setMinutes] = useState<number | undefined>(30);
  const info = screenSummary(docs, day, dailyLimit);
  const current = screenTimeOn(docs, day);
  const entries = current.entries ?? [];
  const live = session ? sessionState(session, nowMs) : undefined;
  const suggestions = screenSuggestions(docs, day);
  const showInstead = info.limitReached || !!live?.runningLong;
  const maxBar = Math.max(60, dailyLimit ?? 0, ...info.days.map((d) => d.minutes));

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
    onSession(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {info.limitReached && info.dailyLimit !== undefined && (
        <div className="rounded-2xl border border-danger/40 px-4 py-3 text-danger">
          <p>
            {t("screen.limitReached", {
              time: formatScreenTime(info.today.minutes),
              limit: formatScreenTime(info.dailyLimit),
            })}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">
            {day === today ? t("screen.today") : weekday(day)}
          </p>
          <p className={`mt-1 text-title font-semibold ${info.limitReached ? "text-danger" : ""}`}>
            {formatScreenTime(info.today.minutes)}
          </p>
          {info.dailyLimit !== undefined && (
            <p className="mt-0.5 text-caption text-dim">
              {t("screen.goal")}: {formatScreenTime(info.dailyLimit)}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{t("screen.trend")}</p>
          <p className="mt-1 text-title font-semibold">
            {info.weekAvg !== undefined ? formatScreenTime(info.weekAvg) : "–"}
          </p>
          {info.trend && (
            <p className="mt-0.5 text-caption text-dim">{t(`screen.trend.${info.trend}`)}</p>
          )}
          {info.dailyLimit !== undefined && info.loggedDays > 0 && (
            <p className="mt-0.5 text-caption text-dim">
              {t("screen.withinLimit", { days: info.daysWithinLimit, total: info.loggedDays })}
            </p>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-line p-4">
        <h3 className="font-semibold">{t("screen.session")}</h3>
        <p className="mt-1 text-caption text-dim">{t("screen.sessionHint")}</p>
        {!session || !live ? (
          <button
            type="button"
            className={`mt-4 ${primary}`}
            onClick={() => onSession({ startedAt: Date.now(), breaksDone: 0 })}
          >
            {t("screen.sessionStart")}
          </button>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <span className="text-day font-bold tracking-[-0.03em]">
                {formatClock(live.elapsedSec)}
              </span>
              <span className="text-caption text-dim">
                {session.breaksDone > 0
                  ? t("screen.breaksDone", { count: session.breaksDone })
                  : t("screen.nextBreak", { clock: formatClock(live.nextBreakInSec) })}
              </span>
            </div>
            {session.breaksDone > 0 &&
              !live.breakNeeded &&
              !live.breakActive &&
              !live.breakDone && (
                <p className="text-caption text-dim">
                  {t("screen.nextBreak", { clock: formatClock(live.nextBreakInSec) })}
                </p>
              )}
            {live.breakNeeded && (
              <div className="rounded-xl bg-surface p-3">
                <p className="font-medium text-danger">{t("screen.breakDueTitle")}</p>
                <p className="mt-0.5 text-caption text-dim">{t("screen.breakDueBody")}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className={primary}
                    onClick={() => onSession({ ...session, breakStartedAt: Date.now() })}
                  >
                    {t("screen.breakStart")}
                  </button>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() =>
                      onSession({
                        ...session,
                        breaksDone: live.breaksDue,
                        breakStartedAt: undefined,
                      })
                    }
                  >
                    {t("screen.breakSkip")}
                  </button>
                </div>
              </div>
            )}
            {live.breakActive && (
              <div className="rounded-xl bg-surface p-3">
                <p className="font-semibold text-accent">
                  {t("screen.breakCountdown", { seconds: live.breakLeftSec })}
                </p>
                <button
                  type="button"
                  className={`mt-3 ${secondary}`}
                  onClick={() =>
                    onSession({
                      ...session,
                      breaksDone: Math.max(session.breaksDone + 1, live.breaksDue),
                      breakStartedAt: undefined,
                    })
                  }
                >
                  {t("screen.breakSkip")}
                </button>
              </div>
            )}
            {live.breakDone && (
              <div className="rounded-xl bg-surface p-3">
                <p className="font-semibold text-accent">{t("screen.breakDueTitle")}</p>
                <button
                  type="button"
                  className={`mt-3 ${primary}`}
                  onClick={() =>
                    onSession({
                      ...session,
                      breaksDone: Math.max(session.breaksDone + 1, live.breaksDue),
                      breakStartedAt: undefined,
                    })
                  }
                >
                  {t("screen.breakFinish")}
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <button type="button" className={primary} onClick={() => stopSession(true)}>
                {t("screen.sessionStop")}
              </button>
              <button type="button" className={secondary} onClick={() => stopSession(false)}>
                {t("screen.sessionDiscard")}
              </button>
            </div>
          </div>
        )}
      </section>

      {showInstead && (
        <section className="rounded-2xl border border-line p-4">
          <h3 className="font-semibold">{t("screen.insteadTitle")}</h3>
          <p className="mt-1 text-caption text-dim">{t("screen.insteadHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((item) => {
              if (item.kind === "habit") {
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={secondary}
                    onClick={() => setHabitDay(item.id, day, 1)}
                  >
                    {t("screen.instead.habit", { name: item.name })}
                  </button>
                );
              }
              if (item.kind === "water") {
                return (
                  <button
                    key="water"
                    type="button"
                    className={secondary}
                    onClick={() =>
                      void store.put(
                        { kind: "water", day, ml: lastWaterMl(docs), ...timeOn(day, new Date()) },
                        `water:${newId()}`,
                      )
                    }
                  >
                    + {t("screen.instead.water")}
                  </button>
                );
              }
              return (
                <span key={item.kind} className="rounded-full bg-surface px-3 py-2 text-caption">
                  {t(`screen.instead.${item.kind}`)}
                </span>
              );
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-dim">{t("screen.quickLog")}</h3>
        <div className="flex flex-wrap gap-2">
          {screenPresets.map((mins) => (
            <button
              key={mins}
              type="button"
              className={secondary}
              onClick={() => logEntry(mins, "manual")}
            >
              + {formatScreenTime(mins)}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-dim">{t("screen.custom")}</h3>
        <div className="flex items-end gap-3">
          <div className="w-36">
            <NumberField
              label={t("screen.minutes")}
              units={units}
              value={minutes}
              onChange={setMinutes}
            />
          </div>
          <button
            type="button"
            className={secondary}
            disabled={!minutes || minutes <= 0}
            onClick={() => {
              if (!minutes || minutes <= 0) return;
              logEntry(minutes, "manual");
            }}
          >
            {t("screen.log")}
          </button>
        </div>
      </section>

      {entries.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-dim">{t("screen.entries")}</h3>
          <ul>
            {entries.map((entry, idx) => (
              <li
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
                className="flex items-center gap-3 border-b border-line py-1"
              >
                <span className="flex-1">
                  {formatScreenTime(entry.minutes)} · {t(`screen.source.${entry.source}`)}
                  {entry.time ? ` · ${entry.time}` : ""}
                  {entry.breaks ? ` · ${t("screen.breaksDone", { count: entry.breaks })}` : ""}
                </span>
                <button
                  type="button"
                  className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                  aria-label={t("screen.remove", { time: formatScreenTime(entry.minutes) })}
                  onClick={() => saveEntries(entries.filter((_, i) => i !== idx))}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-dim">{t("screen.trend")}</h3>
        <div className="flex h-24 items-end gap-2 pt-2">
          {info.days.map(({ day: d, minutes: mins }) => {
            const pct = Math.min(100, Math.round((mins / maxBar) * 100));
            const over = info.dailyLimit !== undefined && mins > info.dailyLimit;
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-16 w-full items-end">
                  <div
                    className={`w-full rounded-t ${
                      over ? "bg-danger" : mins > 0 ? "bg-accent" : "bg-surface"
                    }`}
                    style={{ height: `${Math.max(mins > 0 ? 8 : 2, pct)}%` }}
                  />
                </div>
                <span className="text-caption text-dim">{weekday(d).slice(0, 2)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-dim">{t("screen.goal")}</h3>
        <div className="flex flex-wrap gap-2">
          {screenLimitPresets.map((mins) => (
            <button
              key={mins}
              type="button"
              className={chip(dailyLimit === mins)}
              onClick={() => onLimit(dailyLimit === mins ? undefined : mins)}
            >
              {formatScreenTime(mins)}
            </button>
          ))}
          {dailyLimit !== undefined && (
            <button type="button" className={chip(false)} onClick={() => onLimit(undefined)}>
              {t("screen.goalClear")}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Cycle({
  docs,
  day,
  coach,
  onCoach,
}: {
  docs: Doc<Data>[];
  day: string;
  coach: boolean;
  onCoach: (value: boolean | undefined) => void;
}) {
  const health = healthOn(docs, day);
  const put = (patch: Partial<Health>) => void store.put({ ...health, ...patch }, healthId(day));
  const cycle = cycleOn(docs, day);
  const symptoms = health.cycleSymptoms ?? [];
  return (
    <>
      <p className="text-title font-semibold">{cycleLine(t, cycle)}</p>
      {cycle && (
        <div className="mt-1 text-dim">
          <p>
            {cycle.inDays >= 0
              ? t("cycle.next", { date: date(cycle.next), days: cycle.inDays })
              : t("cycle.late", { days: -cycle.inDays })}
          </p>
          <p className="text-caption">
            {cycle.estimated ? t("cycle.estimated") : t("cycle.average", { days: cycle.length })}
          </p>
        </div>
      )}
      <h3 className="mt-8 mb-3 text-dim">{t("cycle.flow")}</h3>
      <Segmented
        options={flows}
        value={health.flow}
        cols={2}
        name={t("cycle.flow")}
        label={(flow) => t(`cycle.flow.${flow}`)}
        onPick={(flow) => put({ flow: health.flow === flow ? undefined : flow })}
      />
      <h3 className="mt-8 mb-3 text-dim">{t("cycle.symptoms")}</h3>
      <div className="flex flex-wrap gap-1.5">
        {cycleSymptoms.map((symptom) => (
          <button
            key={symptom}
            type="button"
            aria-pressed={symptoms.includes(symptom)}
            className={chip(symptoms.includes(symptom))}
            onClick={() => {
              const next = symptoms.includes(symptom)
                ? symptoms.filter((s) => s !== symptom)
                : [...symptoms, symptom];
              put({ cycleSymptoms: next.length ? next : undefined });
            }}
          >
            {t(`cycle.symptom.${symptom}`)}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={coach}
        className={`mt-8 ${chip(coach)}`}
        onClick={() => onCoach(coach ? undefined : true)}
      >
        {t("cycle.coach")}
      </button>
      <p className="mt-2 text-caption text-dim">{t("cycle.coachHint")}</p>
    </>
  );
}

function FriendContextHint({
  category,
  day,
  units,
}: {
  category: "alcohol" | "water";
  day: string;
  units: Units;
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
    <p className="rounded-2xl bg-surface px-3.5 py-2.5 text-caption text-dim">
      <span className="font-medium text-ink">{t("friends.title")}:</span> {hints.join(" · ")}
    </p>
  );
}

function Alcohol({
  docs,
  day,
  today,
  units,
  weeklyLimit,
  onLimit,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  units: Units;
  weeklyLimit?: number | undefined;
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
    <div className="flex flex-col gap-6">
      <FriendContextHint category="alcohol" day={day} units={units} />
      {info.limitReached && info.weeklyLimit !== undefined && (
        <div className="rounded-2xl border border-danger/40 px-4 py-3 text-danger">
          <p>
            {t("alcohol.limitReached", {
              drinks: decimal(info.week.standardDrinks),
              limit: decimal(info.weeklyLimit),
            })}
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{dayLabel}</p>
          <p className="mt-1 text-title font-semibold">
            {t("alcohol.drinks", { count: decimal(info.today.standardDrinks) })}
          </p>
          <p className="mt-0.5 text-caption text-dim">
            {t("alcohol.grams", { grams: decimal(info.today.grams) })} ·{" "}
            {unitText(language, units, "energy", info.today.kcal)}
          </p>
        </div>
        <div className="rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{t("alcohol.week")}</p>
          <p className="mt-1 text-title font-semibold">
            {t("alcohol.drinks", { count: decimal(info.week.standardDrinks) })}
          </p>
          <p className="mt-0.5 text-caption text-dim">
            {t("alcohol.freeDays", { count: info.week.alcoholFreeDays })}
          </p>
          {info.trend && (
            <p className="mt-0.5 text-caption text-dim">{t(`alcohol.trend.${info.trend}`)}</p>
          )}
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-dim">{t("alcohol.presets")}</h3>
        <div className="flex flex-wrap gap-2">
          {drinkPresets.map((preset) => {
            const name = t(`alcohol.preset.${preset.id}`);
            return (
              <button
                key={preset.id}
                type="button"
                className={secondary}
                onClick={() => log(preset.drinkType, name, preset.volumeMl, preset.abv)}
              >
                + {name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-dim">{t("alcohol.custom")}</h3>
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
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            key={`volume-${drinkType}`}
            label={t("alcohol.volume", { unit: units.volume })}
            units={units}
            dimension="volume"
            value={volume}
            onChange={setVolume}
          />
          <NumberField
            key={`abv-${drinkType}`}
            label={t("alcohol.abv")}
            units={units}
            value={abv}
            onChange={setAbv}
          />
        </div>
        <p className="text-caption text-dim">
          {t("alcohol.grams", { grams: decimal(preview.grams) })} ·{" "}
          {t("alcohol.drinks", { count: decimal(preview.standardDrinks) })} ·{" "}
          {unitText(language, units, "energy", preview.kcal)}
        </p>
        <button
          type="button"
          className={`${primary} self-start`}
          disabled={!volume || volume <= 0}
          onClick={() => log(drinkType, t(`alcohol.type.${drinkType}`), volume ?? 0, abv ?? 0)}
        >
          + {t("alcohol.add")}
        </button>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-dim">{dayLabel}</h3>
        {list.length ? (
          <ul>
            {list.map((doc) => {
              const { grams, kcal } = drinkInfo(
                doc.data.volumeMl,
                doc.data.abv,
                doc.data.drinkType,
              );
              return (
                <li key={doc.id} className="flex items-center gap-3 border-b border-line py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {doc.data.name}
                      {doc.data.time && (
                        <span className="font-normal text-dim"> · {hhmm(doc.data.time)}</span>
                      )}
                    </p>
                    <p className="text-caption text-dim">
                      {unitText(language, units, "volume", doc.data.volumeMl)} ·{" "}
                      {decimal(doc.data.abv)}% · {t("alcohol.grams", { grams: decimal(grams) })} ·{" "}
                      {unitText(language, units, "energy", kcal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={t("alcohol.remove", { name: doc.data.name })}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-dim"
                    onClick={() => undo.change(doc)}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-dim">{t("alcohol.none")}</p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <NumberField
          label={t("alcohol.limit")}
          units={units}
          value={weeklyLimit}
          onChange={onLimit}
        />
        <p className="text-caption text-dim">{t("alcohol.limitHint")}</p>
      </section>
    </div>
  );
}

function BloodTests({
  docs,
  day,
  onOpen,
  onImport,
}: {
  docs: Doc<Data>[];
  day: string;
  onOpen: (id: string, draft?: BloodTest) => void;
  onImport: () => void;
}) {
  const tests = bloodTests(docs);
  const info = bloodSummary(docs, day);
  const latestAdvice = info.doctorAdvice[0];
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <button
          className={primary}
          onClick={() => {
            onOpen(`blood:${newId()}`, { kind: "blood", day, results: [] });
          }}
        >
          + {t("blood.new")}
        </button>
        <button type="button" className={secondary} onClick={onImport}>
          {t("blood.import")}
        </button>
      </div>
      {(latestAdvice || info.cues.length > 0) && (
        <div className="mt-6 flex flex-col gap-3">
          {latestAdvice && (
            <div className="flex flex-col gap-1 rounded-2xl border border-line px-4 py-3">
              <p className="text-caption text-dim">
                {t("blood.advice")} · {date(latestAdvice.day)}
              </p>
              <p>{latestAdvice.advice}</p>
            </div>
          )}
          {info.cues.length > 0 && (
            <div className="flex flex-col gap-2 rounded-2xl border border-line px-4 py-3">
              <p className="text-caption text-dim">{t("blood.coachTitle")}</p>
              <ul className="flex flex-col gap-2">
                {info.cues.map((cue) => (
                  <li key={cue.kind} className="flex flex-col gap-0.5">
                    <p>{bloodCueText(t, language, cue)}</p>
                    {cue.trend && (
                      <p className="text-caption text-dim">{bloodTrendText(t, cue.trend)}</p>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-caption text-dim">{t("blood.notADoctor")}</p>
            </div>
          )}
        </div>
      )}
      {tests.length ? (
        <ul className="mt-6">
          {tests.map(({ id, data }) => {
            const flagged = data.results.filter((r) => flagOf(r)).length;
            const note = [
              data.nextCheck && t("blood.nextOn", { date: date(data.nextCheck) }),
              data.advice,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={id}>
                <button
                  className="flex w-full flex-col gap-1 border-b border-line py-3 text-left"
                  onClick={() => onOpen(id)}
                >
                  <span className="flex w-full items-baseline gap-3">
                    <span className="min-w-0 flex-1 truncate">
                      {longDate(data.day)}
                      {data.lab && <span className="text-dim"> · {data.lab}</span>}
                    </span>
                    <span className={`shrink-0 ${flagged ? "text-danger" : "text-dim"}`}>
                      {flagged
                        ? t("blood.flagged", { count: flagged })
                        : t("blood.count", { count: data.results.length })}
                    </span>
                  </span>
                  {note && <span className="w-full truncate text-caption text-dim">{note}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 text-dim">{t("blood.empty")}</p>
      )}
      <section className="mt-8 flex flex-col gap-3">
        <h3 className="text-heading font-semibold">{t("blood.panelTitle")}</h3>
        <BloodPanel />
      </section>
    </>
  );
}

function BloodImport({
  day,
  canUseAi,
  onCancel,
  onSaved,
}: {
  day: string;
  canUseAi: boolean;
  onCancel: () => void;
  onSaved: (id: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState<BloodReportDraft>();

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

  const onFile = async (file: globalThis.File | undefined) => {
    if (!file) return;
    const isImage =
      file.type.startsWith("image/") || /\.(png|jpe?g|webp|heic|gif)$/i.test(file.name);
    if (isImage) {
      const dataUrl = await shrinkPhoto(file).catch(() => "");
      if (dataUrl.startsWith("data:image/")) {
        await extractFromInput({ imageDataUrl: dataUrl, filename: file.name });
      } else {
        setError(t("blood.importNoValues"));
      }
      return;
    }
    await extractFromInput({
      bytes: new Uint8Array(await file.arrayBuffer()),
      filename: file.name,
    });
  };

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
      <div className="flex flex-col gap-5">
        <div className="rounded-2xl border border-line px-4 py-3">
          <p className="font-semibold">{t("blood.importCount", { count: draft.results.length })}</p>
          <p className="mt-1 text-caption text-dim">{t("blood.importReviewHint")}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-caption text-dim">
            {t("blood.day")}
            <input
              className={field}
              value={draft.day}
              onChange={(e) => setDraft({ ...draft, day: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1 text-caption text-dim">
            {t("blood.lab")}
            <input
              className={field}
              value={draft.lab ?? ""}
              onChange={(e) => setDraft({ ...draft, lab: e.target.value || undefined })}
            />
          </label>
        </div>
        <ul className="flex flex-col gap-4">
          {draft.results.map((r, idx) => {
            const flag = flagOf(r);
            const allowed = unitsOf(r.marker);
            return (
              <li key={r.marker} className="rounded-2xl border border-line p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{markerName(language, r.marker)}</span>
                    {flag && (
                      <span className="text-caption font-medium text-danger">
                        {t(`blood.${flag}`)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={t("blood.remove", { marker: markerName(language, r.marker) })}
                    className="grid size-8 place-items-center rounded-full text-dim"
                    onClick={() => removeResult(idx)}
                  >
                    ×
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-caption text-dim">
                    {t("blood.value")}
                    <input
                      inputMode="decimal"
                      className={field}
                      value={r.value ?? ""}
                      onChange={(e) => {
                        const n = parseAmount(e.target.value);
                        updateResult(idx, { value: n });
                      }}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-caption text-dim">
                    {t("blood.unit")}
                    <select
                      className={field}
                      value={r.unit ?? ""}
                      onChange={(e) => updateResult(idx, { unit: e.target.value })}
                    >
                      {!r.unit && <option value="" />}
                      {allowed.map(([name]) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-caption text-dim">
                    {t("blood.low")}
                    <input
                      inputMode="decimal"
                      className={field}
                      value={r.low ?? ""}
                      onChange={(e) => updateResult(idx, { low: parseAmount(e.target.value) })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-caption text-dim">
                    {t("blood.high")}
                    <input
                      inputMode="decimal"
                      className={field}
                      value={r.high ?? ""}
                      onChange={(e) => updateResult(idx, { high: parseAmount(e.target.value) })}
                    />
                  </label>
                </div>
                {r.value === undefined && r.rawValue && (
                  <p className="mt-2 text-caption text-danger">
                    {t("blood.importCheckValue", { value: r.rawValue })}
                  </p>
                )}
                {!r.unit && (
                  <p className="mt-2 text-caption text-danger">
                    {t("blood.importCheckUnit", { unit: r.rawUnit ?? "–" })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={primary} disabled={!test} onClick={confirm}>
            {t("blood.importConfirm")}
          </button>
          <button type="button" className={secondary} onClick={onCancel}>
            {t("blood.importDiscard")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-dim">{t("blood.importHint")}</p>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.csv,image/*"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          void onFile(picked);
        }}
      />
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={primary}
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? t("blood.importReading") : t("blood.importPickFile")}
        </button>
      </div>
      <label className="flex flex-col gap-1 text-caption text-dim">
        {t("blood.importPaste")}
        <textarea
          rows={6}
          className={field}
          placeholder={t("blood.importPastePlaceholder")}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={secondary}
          disabled={busy || !pasted.trim()}
          onClick={() => void extractFromInput({ text: pasted })}
        >
          {busy ? t("blood.importReading") : t("blood.importRead")}
        </button>
      </div>
      {error && <ServiceWarning text={error} />}
    </div>
  );
}

function BloodPanel() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-dim">{t("blood.panelIntro")}</p>
      <ul>
        {recommendedPanel.map(({ group, markers }) => (
          <li key={group} className="border-b border-line py-2.5 last:border-b-0">
            <p className="font-medium">{t(`blood.group.${group}`)}</p>
            <p className="mt-0.5 text-caption text-dim">
              {markers.map((id) => markerName(language, id)).join(", ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BloodForm({
  docs,
  doc,
  today,
  units,
  onMarker,
  onImport,
  onDeleted,
}: {
  docs: Doc<Data>[];
  doc: Doc<BloodTest>;
  today: string;
  units: Units;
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
  return (
    <>
      {test.results.length === 0 && (
        <div className="mb-5 rounded-2xl border border-line bg-surface p-4">
          <p className="text-caption text-dim">{t("blood.importHint")}</p>
          <button type="button" className={`${primary} mt-3`} onClick={onImport}>
            {t("blood.import")}
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 text-caption text-dim">
          {t("blood.day")}
          <button
            className={`${field} text-left text-body text-ink`}
            aria-expanded={picking === "day"}
            onClick={() => setPicking(picking === "day" ? null : "day")}
          >
            {longDate(test.day)}
          </button>
        </div>
        <TextField
          label={t("blood.lab")}
          value={test.lab}
          parse={(text) => text.trim()}
          onChange={(lab) => put({ lab })}
        />
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <TextField
          label={t("blood.advice")}
          placeholder={t("blood.adviceHint")}
          value={test.advice}
          parse={(text) => text.trim()}
          onChange={(advice) => put({ advice })}
        />
        <div className="flex flex-col gap-1 text-caption text-dim">
          {t("blood.nextCheck")}
          <div className="flex items-center gap-2">
            <button
              className={`${field} flex-1 text-left text-body ${test.nextCheck ? "text-ink" : "text-dim"}`}
              aria-expanded={picking === "nextCheck"}
              onClick={() => setPicking(picking === "nextCheck" ? null : "nextCheck")}
            >
              {test.nextCheck ? longDate(test.nextCheck) : t("blood.nextNone")}
            </button>
            {test.nextCheck && (
              <button
                className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-dim"
                aria-label={t("blood.clearNext")}
                onClick={() => {
                  put({ nextCheck: undefined });
                  if (picking === "nextCheck") setPicking(null);
                }}
              >
                <Icon d="M6 6l12 12M18 6 6 18" />
              </button>
            )}
          </div>
        </div>
      </div>
      {picking && (
        <div className="mt-4">
          <Calendar
            key={picking}
            docs={docs}
            day={picking === "day" ? test.day : (test.nextCheck ?? test.day)}
            today={today}
            onPick={(picked) => {
              put(picking === "day" ? { day: picked } : { nextCheck: picked });
              setPicking(null);
            }}
          />
        </div>
      )}
      <ul className="mt-6">
        {test.results.map((r, i) => {
          const flag = flagOf(r);
          const name = markerName(language, r.marker);
          return (
            <li key={r.marker} className="border-b border-line py-3">
              <div className="flex items-center gap-2">
                <button
                  className="flex min-w-0 flex-1 items-center gap-1 text-left font-semibold"
                  onClick={() => onMarker(r.marker)}
                >
                  <span className="truncate">{name}</span>
                  <span className="shrink-0 text-dim">
                    <Icon d="M9 6l6 6-6 6" size={16} />
                  </span>
                </button>
                {flag && <span className="text-caption text-danger">{t(`blood.${flag}`)}</span>}
                <button
                  className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                  aria-label={t("blood.remove", { marker: name })}
                  onClick={() =>
                    undo.change(doc, { ...test, results: test.results.filter((_, j) => j !== i) })
                  }
                >
                  <Icon d="M6 6l12 12M18 6 6 18" />
                </button>
              </div>
              <div className="mt-1 grid grid-cols-3 gap-2">
                <NumberField
                  label={t("blood.value")}
                  zero
                  units={units}
                  value={r.value}
                  onChange={(value) => patch(i, { value })}
                />
                <NumberField
                  label={t("blood.from")}
                  zero
                  units={units}
                  value={r.low}
                  onChange={(low) => patch(i, { low })}
                />
                <NumberField
                  label={t("blood.to")}
                  zero
                  units={units}
                  value={r.high}
                  onChange={(high) => patch(i, { high })}
                />
              </div>
              {unitsOf(r.marker).length > 1 ? (
                <div className="mt-2">
                  <Segmented
                    options={unitsOf(r.marker).map(([unit]) => unit)}
                    value={r.unit}
                    label={(unit) => unit}
                    onPick={(unit) => patch(i, { unit })}
                  />
                </div>
              ) : unitsOf(r.marker).length ? (
                <p className="mt-2 text-caption text-dim">{r.unit}</p>
              ) : (
                <div className="mt-2">
                  <TextField
                    label={t("blood.unit")}
                    value={r.unit}
                    parse={(text) => text.trim()}
                    onChange={(unit) => patch(i, { unit: unit ?? "" })}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <input
        type="search"
        className={`mt-6 ${field}`}
        aria-label={t("blood.add")}
        placeholder={t("blood.add")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {(found.length > 0 || custom) && (
        <ul className="mt-2">
          {found.map((id) => (
            <li key={id}>
              <button
                className="w-full border-b border-line py-3 text-left"
                onClick={() => add(id)}
              >
                {markerName(language, id)}
              </button>
            </li>
          ))}
          {custom && (
            <li>
              <button
                className="w-full border-b border-line py-3 text-left text-accent"
                onClick={() => add(custom)}
              >
                {t("blood.addCustom", { name: custom })}
              </button>
            </li>
          )}
        </ul>
      )}
      <button
        className="mt-8 rounded-full bg-surface px-6 py-3 font-semibold text-danger"
        onClick={() => {
          undo.change(doc);
          onDeleted();
        }}
      >
        {t("blood.delete")}
      </button>
    </>
  );
}

function MarkerHistory({ docs, marker }: { docs: Doc<Data>[]; marker: string }) {
  const { lo, hi, unit, points } = history(docs, marker);
  return points.length ? (
    <>
      <div className="relative mt-2 mr-14 h-40 border-y border-line">
        <span className="absolute -top-2.5 -right-14 text-caption text-dim">{decimal(hi)}</span>
        <span className="absolute -right-14 -bottom-2.5 text-caption text-dim">{decimal(lo)}</span>
        <Line points={points} />
        {points.map((p) => (
          <i
            key={p.day}
            className={`absolute size-2 -translate-1/2 rounded-full ${p.flag ? "bg-danger" : "bg-accent"}`}
            style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%` }}
          />
        ))}
      </div>
      <ul className="mt-6">
        {points.toReversed().map((p) => (
          <li key={p.day} className="flex items-baseline gap-3 border-b border-line py-3">
            <span className="flex-1">{longDate(p.day)}</span>
            {p.flag && <span className="text-caption text-danger">{t(`blood.${p.flag}`)}</span>}
            <span className="select-text">
              {decimal(p.value)} {unit}
            </span>
          </li>
        ))}
      </ul>
    </>
  ) : (
    <p className="text-dim">{t("blood.empty")}</p>
  );
}

function Supplements({
  docs,
  day,
  today,
  reminderAt,
  onReminderAt,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  reminderAt: string;
  onReminderAt: (value: string | undefined) => void;
  onOpen: (id: string, draft?: Supplement) => void;
}) {
  const due = dueSupplements(docs, day);
  const rest = supplementsOf(docs).filter((doc) => due.every((d) => d.id !== doc.id));
  return (
    <>
      <h3 className="mb-2 text-dim">
        {day === today ? t("supp.today") : t("supp.due", { day: date(day) })}
      </h3>
      {due.length ? (
        <ul>
          {due.map(({ id, data, taken: done }) => {
            const left = stockLeft(data, intakesOf(docs, id));
            return (
              <li key={id} className="flex items-center gap-1 border-b border-line">
                <button
                  className="-ml-2 grid size-11 shrink-0 place-items-center"
                  aria-pressed={!!done}
                  aria-label={t("supp.take", { name: data.name })}
                  onClick={() =>
                    done
                      ? void store.remove(done)
                      : void store.put(
                          { kind: "intake", day, supplement: id, doses: 1, at: Date.now() },
                          intakeId(id, day),
                        )
                  }
                >
                  <span
                    className={`grid size-7 place-items-center rounded-full ${done ? "bg-accent text-white" : "border-[1.5px] border-line"}`}
                  >
                    {done && <Icon d="M5 12l5 5L20 7" size={16} />}
                  </span>
                </button>
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left"
                  onClick={() => onOpen(id)}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{data.name}</span>
                    <small className="truncate text-caption text-dim">
                      {data.dose.toLocaleString(language)}{" "}
                      {isForm(data.form) ? t(`supp.${data.form}`, { count: data.dose }) : data.form}{" "}
                      · {t(`supp.${data.timing}`)}
                    </small>
                  </span>
                  {left !== undefined && (
                    <span
                      className={`shrink-0 text-caption ${lowOn(data, left) ? "text-danger" : "text-dim"}`}
                    >
                      {t(lowOn(data, left) ? "supp.low" : "supp.left", { count: left })}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-dim">{rest.length ? t("supp.none") : t("supp.empty")}</p>
      )}
      {rest.length > 0 && (
        <>
          <h3 className="mt-8 mb-2 text-dim">{t("supp.rest")}</h3>
          <ul>
            {rest.map(({ id, data }) => (
              <li key={id}>
                <button
                  className="flex w-full items-baseline gap-3 border-b border-line py-3 text-left"
                  onClick={() => onOpen(id)}
                >
                  <span className="min-w-0 flex-1 truncate">{data.name}</span>
                  <span className="shrink-0 text-caption text-dim">
                    {periodOn(data, day) ? t(`supp.every${data.every}`) : t("supp.paused")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-8 flex flex-col gap-2">
        <TextField
          label={t("supp.reminderAt")}
          time
          value={reminderAt || undefined}
          parse={parseClock}
          onChange={onReminderAt}
        />
        <p className="text-caption text-dim">{t("supp.reminderHint")}</p>
      </div>
      <button
        className={`mt-6 ${primary}`}
        onClick={() => {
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
      >
        + {t("supp.add")}
      </button>
    </>
  );
}

function SupplementForm({
  doc,
  day,
  units,
  onDeleted,
}: {
  doc: Doc<Supplement>;
  day: string;
  units: Units;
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
  return (
    <>
      <TextField
        label={t("supp.name")}
        value={s.name}
        parse={(text) => text.trim()}
        onChange={(name) => name && put({ name })}
      />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <NumberField
          label={t("supp.dose")}
          units={units}
          value={s.dose}
          onChange={(dose) => dose && put({ dose })}
        />
      </div>
      <p className="mt-4 mb-2 text-caption text-dim">{t("supp.form")}</p>
      <Segmented
        options={forms}
        value={isForm(s.form) ? s.form : undefined}
        cols={3}
        label={(form) => t(`supp.${form}`, { count: s.dose })}
        onPick={(form) => put({ form })}
      />
      <p className="mt-4 mb-2 text-caption text-dim">{t("supp.timing")}</p>
      <Segmented
        options={timings}
        value={s.timing}
        cols={1}
        label={(timing) => t(`supp.${timing}`)}
        onPick={(timing) => put({ timing })}
      />
      <p className="mt-4 mb-2 text-caption text-dim">{t("supp.every")}</p>
      <Segmented
        options={intervals}
        value={s.every}
        label={(every) => t(`supp.every${every}`)}
        onPick={(every) => put({ every })}
      />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <NumberField
          label={t("supp.stock")}
          zero
          units={units}
          value={stockLeft(s, intakesOf(store.docs(), doc.id))}
          onChange={(count) =>
            put({ stock: count === undefined ? undefined : { count, at: Date.now() } })
          }
        />
        <NumberField
          label={t("supp.lowAt")}
          zero
          units={units}
          value={s.lowAt}
          placeholder={s.dose * (7 / s.every)}
          onChange={(lowAt) => put({ lowAt })}
        />
      </div>
      <h3 className="mt-8 mb-2 text-dim">{t("supp.ingredients")}</h3>
      <ul>
        {s.ingredients.map((x, i) => (
          <li
            key={x.nutrient ?? x.name}
            className="grid grid-cols-[1fr_6rem_4.5rem_auto] items-end gap-2 border-b border-line py-2"
          >
            <span className="truncate pb-3">
              {x.nutrient ? t(`nutrient.${x.nutrient}`) : x.name}
            </span>
            <NumberField
              label={t("supp.amount")}
              units={units}
              value={x.amount}
              onChange={(amount) => amount !== undefined && setIngredient(i, { amount })}
            />
            {x.nutrient ? (
              <span className="pb-3 text-dim">{x.unit}</span>
            ) : (
              <TextField
                label={t("supp.unit")}
                value={x.unit}
                parse={(text) => text.trim()}
                onChange={(unit) => setIngredient(i, { unit: unit ?? "" })}
              />
            )}
            <button
              className="grid size-10 place-items-center rounded-full text-dim"
              aria-label={t("supp.remove", { name: x.name })}
              onClick={() => put({ ingredients: s.ingredients.filter((_, j) => j !== i) })}
            >
              <Icon d="M6 6l12 12M18 6 6 18" />
            </button>
          </li>
        ))}
      </ul>
      <input
        type="search"
        className={`mt-3 ${field}`}
        aria-label={t("supp.ingredient")}
        placeholder={t("supp.ingredient")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {q && (
        <ul className="mt-2">
          {matches.map((n) => (
            <li key={n}>
              <button
                className="w-full border-b border-line py-3 text-left"
                onClick={() =>
                  add({ name: t(`nutrient.${n}`), amount: 0, unit: nutrients[n].unit, nutrient: n })
                }
              >
                {t(`nutrient.${n}`)}
              </button>
            </li>
          ))}
          <li>
            <button
              className="w-full border-b border-line py-3 text-left text-dim"
              disabled={s.ingredients.some((x) => x.name === query.trim())}
              onClick={() => add({ name: query.trim(), amount: 0, unit: "mg" })}
            >
              {t("supp.custom", { name: query.trim() })}
            </button>
          </li>
        </ul>
      )}
      <h3 className="mt-8 mb-2 text-dim">{t("supp.periods")}</h3>
      <ul>
        {s.periods.map((p) => (
          <li key={p.from}>
            {p.to
              ? t("supp.period", { from: longDate(p.from), to: longDate(p.to) })
              : t("supp.since", { from: longDate(p.from) })}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          className={secondary}
          onClick={() => put({ periods: active ? pause(s, day) : resume(s, day) })}
        >
          {t(active ? "supp.pause" : "supp.resume")}
        </button>
        <button
          className="rounded-full bg-surface px-6 py-3 font-semibold text-danger"
          onClick={() => {
            undo.change(doc);
            onDeleted();
          }}
        >
          {t("supp.delete")}
        </button>
      </div>
    </>
  );
}

const weekdays = [1, 2, 3, 4, 5, 6, 0];
const weekdayOf = (n: number) => short(shiftDay("2026-11-29", n));

function CheckInForm({
  docs,
  checkin,
  onDone,
}: {
  docs: Doc<Data>[];
  checkin: CheckIn;
  onDone: () => void;
}) {
  const put = (patch: Partial<CheckIn>) =>
    void store.put({ ...checkin, ...patch }, checkinId(checkin.day));
  const extra = followUpQuestions(docs, checkin);
  const weekSleep = sleepSummary(docs, checkin.day, 7);
  return (
    <>
      {weekSleep.nights > 0 && weekSleep.avgHours !== undefined && (
        <div className="mb-6 rounded-2xl border border-line p-4">
          <p className="text-caption text-dim">{t("sleep.weekTitle")}</p>
          <p className="mt-1 font-medium">
            {t("sleep.weekAvg", {
              avg: formatSleepHours(weekSleep.avgHours),
              nights: t("sleep.nights", { count: weekSleep.nights }),
            })}
            {weekSleep.shortNights > 0 &&
              ` · ${t("sleep.weekShort", { count: weekSleep.shortNights })}`}
          </p>
          {weekSleep.patterns.length > 0 && (
            <p className="mt-1 text-caption text-dim">
              {weekSleep.patterns.map((p) => t(`sleep.pattern.${p}`)).join(" · ")}
            </p>
          )}
        </div>
      )}
      <h3 className="mb-3 text-dim">{t("checkin.week")}</h3>
      <div className="flex flex-col gap-4">
        {scales.map((scale) => (
          <div key={scale}>
            <p className="mb-1.5">{t(`scale.${scale}`)}</p>
            <Segmented
              options={ratings}
              value={checkin.scales[scale]}
              cols={10}
              name={t(`scale.${scale}`)}
              label={String}
              onPick={(n) =>
                put({
                  scales: {
                    ...checkin.scales,
                    [scale]: checkin.scales[scale] === n ? undefined : n,
                  },
                })
              }
            />
          </div>
        ))}
      </div>
      {extra.length > 0 && (
        <>
          <h3 className="mt-8 mb-3 text-dim">{t("checkin.followUp")}</h3>
          <div className="flex flex-col gap-3">
            {extra.map((key) => (
              <TextField
                key={key}
                label={t(`followup.${key}`)}
                value={checkin.followUps?.[key]}
                parse={(text) => text.trim()}
                onChange={(text) => put({ followUps: { ...checkin.followUps, [key]: text } })}
              />
            ))}
          </div>
        </>
      )}
      <h3 className="mt-8 mb-3 text-dim">{t("checkin.ahead")}</h3>
      <div className="flex flex-col gap-3">
        {plans.map((plan) => (
          <TextField
            key={plan}
            label={t(`plan.${plan}`)}
            value={checkin.plan[plan]}
            parse={(text) => text.trim()}
            onChange={(text) => put({ plan: { ...checkin.plan, [plan]: text } })}
          />
        ))}
      </div>
      <button
        className={`mt-8 ${primary}`}
        disabled={!answered(checkin)}
        onClick={() => {
          put({ status: "done" });
          onDone();
        }}
      >
        {t("checkin.done")}
      </button>
    </>
  );
}

function CheckInHistory({ docs }: { docs: Doc<Data>[] }) {
  const done = doneCheckins(docs);
  const followed = done.filter((c) => followUps.some((key) => c.followUps?.[key])).toReversed();
  const planned = done.filter((c) => plans.some((plan) => c.plan[plan])).toReversed();
  return done.length ? (
    <>
      <p className="text-caption text-dim">{t("checkin.range")}</p>
      <div className="mt-2 flex justify-between text-caption text-dim">
        <span>{date(done[0]!.day)}</span>
        {done.length > 1 && <span>{date(done.at(-1)!.day)}</span>}
      </div>
      <div className="mt-2 flex flex-col gap-6">
        {scales.map((scale) => {
          const points = scaleHistory(docs, scale);
          return (
            <div key={scale}>
              <div className="mb-2 flex items-baseline gap-3">
                <span className="min-w-0 flex-1 truncate">{t(`scale.${scale}`)}</span>
                <span className="text-dim select-text">{points.at(-1)?.value ?? "–"}</span>
              </div>
              <div className="relative h-12 border-y border-line">
                {points.length > 0 && <Line points={points} />}
                {points.map((p) => (
                  <i
                    key={p.day}
                    title={`${date(p.day)}: ${p.value}`}
                    className="absolute size-1.5 -translate-1/2 rounded-full bg-accent"
                    style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%` }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {followed.length > 0 && <h3 className="mt-8 mb-2 text-dim">{t("checkin.followUp")}</h3>}
      {followed.map((c) => (
        <section key={`f:${c.day}`} className="border-b border-line py-3">
          <h4 className="mb-1 font-semibold">{longDate(c.day)}</h4>
          {followUps.map(
            (key) =>
              c.followUps?.[key] && (
                <p key={key} className="select-text">
                  <span className="text-dim">{t(`followup.${key}`)} </span>
                  {c.followUps[key]}
                </p>
              ),
          )}
        </section>
      ))}
      {planned.length > 0 && <h3 className="mt-8 mb-2 text-dim">{t("checkin.ahead")}</h3>}
      {planned.map((c) => (
        <section key={c.day} className="border-b border-line py-3">
          <h4 className="mb-1 font-semibold">{longDate(c.day)}</h4>
          {plans.map(
            (plan) =>
              c.plan[plan] && (
                <p key={plan} className="select-text">
                  <span className="text-dim">{t(`plan.${plan}`)}: </span>
                  {c.plan[plan]}
                </p>
              ),
          )}
        </section>
      ))}
    </>
  ) : (
    <p className="text-dim">{t("checkin.empty")}</p>
  );
}

function About({ profile, part }: { profile: Profile; part: "diet" | "eating" | "health" }) {
  const put = (patch: Partial<Profile>) => void store.put({ ...profile, ...patch }, profileId);
  const text = (key: (typeof about)[number]) => (
    <TextField
      key={key}
      label={t(`about.${key}`)}
      value={profile.about?.[key]}
      parse={(value) => value.trim()}
      onChange={(value) => put({ about: { ...profile.about, [key]: value } })}
    />
  );
  if (part === "diet")
    return (
      <div className="flex flex-col gap-3">
        <h4 className="text-caption text-dim">{t("diet.title")}</h4>
        <Segmented
          options={diets}
          value={profile.diet}
          label={(diet) => t(`diet.${diet}`)}
          onPick={(diet) => put({ diet: profile.diet === diet ? undefined : diet })}
        />
        {text("allergies")}
        {text("dislikes")}
      </div>
    );
  if (part === "eating")
    return (
      <div className="flex flex-col gap-3">
        <h4 className="text-caption text-dim">{t("pattern.title")}</h4>
        <Segmented
          options={patterns}
          value={profile.pattern}
          cols={1}
          label={(pattern) => t(`pattern.${pattern}`)}
          onPick={(pattern) => put({ pattern: profile.pattern === pattern ? undefined : pattern })}
        />
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      {text("deficiencies")}
      {text("routine")}
      {text("coach")}
    </div>
  );
}

const steps = ["body", "aim", "diet", "eating", "health", "blood"] as const;

function Onboarding({
  docs,
  day,
  units,
  onUnits,
  onDone,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  onUnits: (units: Units) => void;
  onDone: () => void;
}) {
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
  return (
    <div className="fixed inset-0 z-20 overflow-auto bg-bg">
      <div className="mx-auto flex min-h-full max-w-xl flex-col px-4 py-10 wide:py-16">
        <div className="flex items-center justify-between gap-4">
          <span className="text-caption text-dim">
            {t("onboarding.step", { step: step + 1, steps: steps.length })}
          </span>
          <button className={`text-dim ${last ? "invisible" : ""}`} onClick={finish}>
            {t("onboarding.skip")}
          </button>
        </div>
        {step === 0 && (
          <>
            <h1 className="mt-6 text-day font-bold tracking-[-0.03em]">
              {t("onboarding.welcome")}
            </h1>
            <p className="mt-2 text-dim">{t("onboarding.intro")}</p>
          </>
        )}
        <h2 className="mt-8 mb-4 text-heading font-semibold">{t(`onboarding.${name}`)}</h2>
        {name === "body" && (
          <div key={units.weight} className="flex flex-col gap-3">
            <Segmented
              options={[metric, imperial]}
              value={systemOf(units)}
              label={(system) => `${system.weight} · ${system.height}`}
              onPick={onUnits}
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label={t("body.height", { unit: units.height })}
                units={units}
                dimension="height"
                value={profile.height}
                onChange={(height) => put({ height })}
              />
              <NumberField
                label={t("body.born")}
                units={units}
                value={profile.born}
                onChange={(born) => put({ born })}
              />
            </div>
            <Segmented
              options={sexes}
              value={profile.sex}
              label={(sex) => t(`sex.${sex}`)}
              onPick={(sex) => put({ sex })}
            />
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
            />
            <h3 className="mt-4 text-dim">{t("activity.title")}</h3>
            <Segmented
              options={activities}
              value={profile.activity}
              label={(activity) => t(`activity.${activity}`)}
              onPick={(activity) => put({ activity })}
            />
            <p className="text-caption text-dim">{t(`activity.${profile.activity}Hint`)}</p>
          </div>
        )}
        {name === "aim" && (
          <div className="flex flex-col gap-3">
            <Segmented
              options={aims}
              value={profile.aim}
              label={(aim) => t(`aim.${aim}`)}
              onPick={(aim) => put(withAim(profile, aim, dayOf(new Date())))}
            />
            {profile.aim !== "keep" && (
              <NumberField
                label={t("profile.targetWeight", { unit: units.weight })}
                units={units}
                dimension="weight"
                value={profile.targetWeight}
                onChange={(targetWeight) => put({ targetWeight })}
              />
            )}
            <p className="text-caption text-dim">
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
            </p>
          </div>
        )}
        {(name === "diet" || name === "eating" || name === "health") && (
          <About profile={profile} part={name} />
        )}
        {name === "blood" && <BloodPanel />}
        <div className="mt-auto flex gap-3 pt-10">
          {step > 0 && (
            <button className={secondary} onClick={() => setStep(step - 1)}>
              {t("onboarding.back")}
            </button>
          )}
          <button className={primary} onClick={() => (last ? finish() : setStep(step + 1))}>
            {t(last ? "onboarding.finish" : "onboarding.next")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function TextField({
  label,
  placeholder,
  time,
  value,
  parse,
  onChange,
  onBlur,
}: {
  label: string;
  placeholder?: string;
  time?: boolean;
  value: string | undefined;
  parse: (text: string) => string | undefined;
  onChange: (value: string | undefined) => void;
  onBlur?: () => void;
}) {
  const [text, setText] = useState(value ?? "");
  const invalid = !!text.trim() && !parse(text);
  return (
    <label className="flex flex-col gap-1 text-caption text-dim">
      {label}
      <input
        type={time ? "time" : undefined}
        placeholder={placeholder}
        className={`${field} text-body text-ink aria-invalid:text-danger`}
        aria-invalid={invalid}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          const next = event.target.value.trim() ? parse(event.target.value) : undefined;
          if (next || !event.target.value.trim()) onChange(next);
        }}
        onBlur={onBlur}
      />
    </label>
  );
}

function Entries({
  docs,
  units,
  planned,
  onPick,
}: {
  docs: EntryDoc<"food">[];
  units: Units;
  planned: boolean;
  onPick: (entry: EntryDoc<"food">) => void;
}) {
  return (
    <ul className={planned ? "opacity-60" : undefined}>
      {docs.map((doc) => (
        <li key={doc.id}>
          <button
            className="flex w-full items-baseline gap-3 border-b border-line py-3 text-left"
            onClick={() => onPick(doc)}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate">{doc.data.food.name}</span>
              {doc.data.note && (
                <span className="block truncate text-caption text-dim">{doc.data.note}</span>
              )}
            </span>
            <span className="shrink-0 text-dim">
              {unitText(language, units, amountDimension(doc.data.food), doc.data.grams)}
            </span>
            <span className="min-w-20 shrink-0 text-right">
              {unitText(language, units, "energy", nutrientsOf(doc.data.food, doc.data.grams).kcal)}
            </span>
          </button>
        </li>
      ))}
      <li className="flex items-baseline gap-3 py-3 font-semibold">
        <span className="flex-1">{t("meal.total")}</span>
        {unitText(language, units, "energy", total(docs).kcal)}
      </li>
    </ul>
  );
}

function Accent({ color, onPick }: { color: string; onPick: (color: string) => void }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(() => hslOf(color));
  const [text, setText] = useState<string>();
  const hsl = held(state, color);
  const custom = !accents.some((a) => a === color);
  const pick = (next: Hsl) => {
    setState(next);
    onPick(hex(next));
  };
  return (
    <>
      <div className="grid grid-cols-8 gap-2">
        {accents.map((accent) => (
          <button
            key={accent}
            className="aspect-square rounded-full outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-ink"
            style={{ background: accent }}
            aria-label={accent}
            aria-pressed={color === accent}
            onClick={() => onPick(accent)}
          />
        ))}
        <button
          className={`aspect-square rounded-full bg-[conic-gradient(#ff375f,#ff9f0a,#ffd60a,#30d158,#30b0c7,#0a84ff,#bf5af2,#ff375f)] outline-offset-2 ${custom ? "outline-2 outline-ink" : ""}`}
          aria-label={t("accent.custom")}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        />
      </div>
      {open && (
        <div className="mt-4 flex flex-col gap-4">
          {channels.map((channel, i) => (
            <input
              key={channel}
              type="range"
              className="track"
              style={{ background: tracks(hsl)[channel] }}
              aria-label={t(`accent.${channel}`)}
              min={0}
              max={hslMax[i]}
              value={hsl[i]}
              onChange={(event) => {
                const next: Hsl = [...hsl];
                next[i] = Number(event.target.value);
                pick(next);
              }}
            />
          ))}
          <input
            className={field}
            aria-label={t("accent.custom")}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={7}
            value={text ?? color}
            onChange={(event) => {
              setText(event.target.value);
              if (/^#[0-9a-f]{6}$/i.test(event.target.value))
                onPick(event.target.value.toLowerCase());
            }}
            onBlur={() => setText(undefined)}
          />
        </div>
      )}
    </>
  );
}

const field = "w-full rounded-xl bg-surface px-4 py-3 outline-accent";
const primary = "rounded-full bg-ink px-6 py-3 font-semibold text-bg disabled:opacity-50";
const secondary = "rounded-full bg-surface px-6 py-3 font-semibold disabled:opacity-50";
function TileTitle({ children }: { children: string }) {
  return (
    <h2 className="mb-1 flex items-center gap-1 text-dim">
      <span className="truncate">{children}</span>
      <Icon d="M9 6l6 6-6 6" size={16} />
    </h2>
  );
}

const plus =
  "relative grid size-8 shrink-0 place-items-center rounded-full bg-ink text-title text-bg after:absolute after:-inset-1.5";

let blsRows: BlsRow[] | undefined;

const useBls = () => {
  const [rows, setRows] = useState(blsRows);
  useEffect(() => {
    if (!rows) void loadBls().then((loaded) => setRows((blsRows = loaded)));
  }, [rows]);
  return rows;
};

function AddFood({
  docs,
  units,
  query: initial,
  day,
  meal,
  onPick,
  onDescribe,
  onNew,
  onRecipe,
  onDone,
}: {
  docs: Doc<Data>[];
  units: Units;
  query: string;
  day: string;
  meal: string;
  onPick: (food: Food, query: string) => void;
  onNew: (name: string) => void;
  onDescribe: (sentence: string) => void;
  onRecipe: (name: string) => void;
  onDone: () => void;
}) {
  const [query, setQuery] = useState(initial);
  const rows = useBls();
  const [off, setOff] = useState<{ query: string; hits?: (Food | OffHit)[] }>();
  const [picked, setPicked] = useState<{ source: string; failed?: true }>();
  const [list, setList] = useState<(typeof lists)[number]>("food.frequent");
  const [added, setAdded] = useState<string[]>([]);
  const q = query.trim();
  const log = foodLog(docs);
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
  const recent = log.recent(q);
  const found = uniqueFoods<Food | OffHit>([
    ...recent,
    ...recipeFoods(docs, q),
    ...(rows ? searchBls(rows, q, language) : []),
    ...(offHits ?? []),
  ]);
  const rest = found.slice(recent.length);
  const groups: [Key | undefined, (Food | OffHit)[]][] = q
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
    setAdded((keys) => [...keys, foodKey(food)]);
    setQuery("");
  };
  const detail = (item: OffHit) =>
    picked?.source !== item.source ? t("food.off") : picked.failed ? t("food.offMissing") : "…";
  return (
    <>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-dim">
          <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4" />
        </span>
        <input
          type="search"
          autoFocus
          className={`${field} pl-12 [&::-webkit-search-cancel-button]:hidden`}
          aria-label={t("food.search")}
          placeholder={t("food.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <button
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-dim"
            aria-label={t("food.clear")}
            onClick={() => setQuery("")}
          >
            <Icon d="M6 6l12 12M18 6 6 18" size={18} />
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={secondary} onClick={() => onNew(q)}>
          + {t("food.new")}
        </button>
        <button className={secondary} onClick={() => onRecipe(q)}>
          + {t("recipe.new")}
        </button>
        <button className={secondary} onClick={() => onDescribe(q)}>
          {t("mealLog.button")}
        </button>
      </div>
      {!q && (
        <div className="mt-4">
          <Segmented
            options={lists}
            value={list}
            name={t("food.search")}
            label={(key) => t(key)}
            onPick={setList}
          />
        </div>
      )}
      {groups.map(
        ([title, items]) =>
          items.length > 0 && (
            <section key={title ?? list} className="mt-6">
              {title && <h3 className="mb-1 text-caption text-dim">{t(title)}</h3>}
              <ul>
                {items.map((item) => {
                  const food = "per100g" in item ? item : undefined;
                  const done = food && added.includes(foodKey(food));
                  const amount =
                    food && unitText(language, units, amountDimension(food), usual(food));
                  return (
                    <li
                      key={item.source ?? item.name}
                      className="flex items-center gap-3 border-b border-line"
                    >
                      <button
                        className="flex min-w-0 flex-1 items-center gap-4 py-3 text-left"
                        onClick={() => pick(item)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 break-words">{item.name}</span>
                          <small className="text-caption text-dim">
                            {amount ?? ("per100g" in item ? "" : detail(item))}
                          </small>
                        </span>
                        {food && (
                          <span className="shrink-0">
                            {unitText(
                              language,
                              units,
                              "energy",
                              nutrientsOf(food, usual(food)).kcal,
                            )}
                          </span>
                        )}
                      </button>
                      {food && (
                        <button
                          className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? "bg-accent text-white" : "bg-surface"}`}
                          aria-label={t(done ? "food.added" : "food.quickAdd", {
                            food: food.name,
                            amount: amount ?? "",
                          })}
                          onClick={() => quick(food)}
                        >
                          <Icon d={done ? "M5 12l5 5L20 7" : "M12 5v14M5 12h14"} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ),
      )}
      {groups.every(([, items]) => !items.length) && !searching && (
        <p className="mt-6 text-dim">{t(q ? "food.none" : "food.recent")}</p>
      )}
      {searching && <p className="mt-4 text-caption text-dim">{t("food.offSearching")}</p>}
      {!searching && !offHits && (
        <div className="mt-4">
          <ServiceWarning text={t("service.offUnavailable")} />
        </div>
      )}
      <p className="mt-6 text-caption text-dim">{t("food.sources")}</p>
      <div className="sticky bottom-4 mt-6 flex justify-center">
        <button className={`${primary} shadow-lg`} onClick={onDone}>
          {added.length ? `${t("food.done")} (${added.length})` : t("food.done")}
        </button>
      </div>
    </>
  );
}

const shrinkPhoto = (file: globalThis.File) =>
  createImageBitmap(file).then((bitmap) => {
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  });

function DescribeMeal({
  sentence: initial,
  day,
  meal,
  canUseAi,
  units,
  onLogged,
  onRecipe,
}: {
  sentence: string;
  day: string;
  meal: string;
  canUseAi: boolean;
  units: Units;
  onLogged: () => void;
  onRecipe: (draft: Recipe) => void;
}) {
  const [sentence, setSentence] = useState(initial);
  const [photo, setPhoto] = useState<string>();
  const [questions, setQuestions] = useState<MealQuestion[]>([]);
  const [items, setItems] = useState<(MealItem & { id: string })[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dish, setDish] = useState<{ name?: string; servings?: number }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<"empty" | "unavailable">();
  const fileRef = useRef<HTMLInputElement>(null);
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
  const hasAnswer = questions.some((q) => answers[q.id]?.trim());
  return (
    <div className="flex flex-col gap-4">
      <p className="text-dim">{t("mealLog.hint")}</p>
      <label className="flex flex-col gap-1 text-caption text-dim">
        {t("mealLog.sentence")}
        <textarea
          className={`${field} min-h-24 text-body text-ink`}
          placeholder={t("mealLog.placeholder")}
          value={sentence}
          onChange={(event) => setSentence(event.target.value)}
        />
      </label>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void shrinkPhoto(file).then(setPhoto, () => setFailed("empty"));
        }}
      />
      {photo ? (
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={t("photos.view")}
            onClick={() => openImageViewer({ uri: photo, title: t("mealLog.photo") })}
          >
            <img src={photo} alt="" className="size-20 rounded-xl object-cover" />
          </button>
          <button className={secondary} onClick={() => setPhoto(undefined)}>
            {t("mealLog.removePhoto")}
          </button>
        </div>
      ) : (
        <button className={`${secondary} self-start`} onClick={() => fileRef.current?.click()}>
          {t("mealLog.photo")}
        </button>
      )}
      {!canUseAi && <ServiceWarning text={t("mealLog.needsAi")} />}
      <button
        className={`${items.length ? secondary : primary} self-start`}
        disabled={!canUseAi || busy || (!sentence.trim() && !photo)}
        onClick={() => void run(false)}
      >
        {busy ? t("mealLog.estimating") : t("mealLog.estimate")}
      </button>
      {failed && (
        <ServiceWarning
          text={t(failed === "unavailable" ? "service.aiUnavailable" : "mealLog.failed")}
        />
      )}
      {questions.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-caption text-dim">{t("mealLog.questions")}</h3>
          {questions.map((q) => (
            <div key={q.id} className="flex flex-col gap-2">
              <p>{q.question}</p>
              {q.options.length > 0 && (
                <Segmented
                  options={q.options}
                  value={answers[q.id]}
                  cols={2}
                  name={q.question}
                  label={(option) => option}
                  onPick={(option) => setAnswers((cur) => ({ ...cur, [q.id]: option }))}
                />
              )}
              <input
                className={field}
                aria-label={`${q.question} ${t("mealLog.ownAnswer")}`}
                placeholder={t("mealLog.ownAnswer")}
                value={q.options.includes(answers[q.id] ?? "") ? "" : (answers[q.id] ?? "")}
                onChange={(event) => setAnswers((cur) => ({ ...cur, [q.id]: event.target.value }))}
              />
            </div>
          ))}
          <button
            className={`${secondary} self-start`}
            disabled={busy || !hasAnswer}
            onClick={() => void run(true)}
          >
            {busy ? t("mealLog.estimating") : t("mealLog.refine")}
          </button>
        </section>
      )}
      {items.length > 0 && (
        <section>
          <h3 className="mb-1 text-caption text-dim">{t("mealLog.items")}</h3>
          <ul>
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 border-b border-line py-2">
                <span className="flex items-center gap-2">
                  <input
                    className="min-w-0 flex-1 bg-transparent py-1 outline-accent"
                    aria-label={t("food.name")}
                    value={item.food.name}
                    onChange={(event) =>
                      editItem(item.id, { food: { ...item.food, name: event.target.value } })
                    }
                  />
                  <button
                    className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
                    aria-label={t("mealLog.remove", { name: item.food.name })}
                    onClick={() => setItems((cur) => cur.filter((it) => it !== item))}
                  >
                    <Icon d="M6 6l12 12M18 6 6 18" size={18} />
                  </button>
                </span>
                <span className="flex items-center gap-2">
                  <small className="min-w-0 flex-1 text-caption text-dim">
                    {unitText(language, units, "energy", nutrientsOf(item.food, item.grams).kcal)}
                    {item.note && ` · ${item.note}`}
                  </small>
                  <input
                    className="w-20 rounded-xl bg-surface px-3 py-2 text-right outline-accent"
                    inputMode="decimal"
                    aria-label={t("food.amount", { unit: units[amountDimension(item.food)] })}
                    defaultValue={
                      item.grams ? unitInput(units, amountDimension(item.food), item.grams) : ""
                    }
                    onChange={(event) =>
                      editItem(item.id, {
                        grams: fromUnit(
                          units,
                          amountDimension(item.food),
                          parseAmount(event.target.value) ?? 0,
                        ),
                      })
                    }
                  />
                  <span className="w-10 text-dim">{units[amountDimension(item.food)]}</span>
                </span>
              </li>
            ))}
          </ul>
          <button
            className={`${primary} mt-4`}
            disabled={items.some((it) => !it.grams || !it.food.name.trim())}
            onClick={log}
          >
            {t("mealLog.log", { count: items.length })}
          </button>
          <button className={`${secondary} mt-3`} disabled={items.length === 0} onClick={toRecipe}>
            {t("mealLog.saveRecipe")}
          </button>
        </section>
      )}
    </div>
  );
}

function RecipeForm({
  doc,
  docs,
  units,
  onLog,
  onDeleted,
}: {
  doc: Doc<Recipe>;
  docs: Doc<Data>[];
  units: Units;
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
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <TextField
            label={t("recipe.name")}
            value={recipe.name}
            parse={(text) => text.trim()}
            onChange={(name) => name && put({ name })}
          />
        </div>
        <NumberField
          label={t("recipe.servings")}
          units={units}
          value={recipe.servings}
          onChange={(servings) => servings && put({ servings })}
        />
        <NumberField
          label={t("recipe.cooked", { unit: units.mass })}
          units={units}
          dimension="mass"
          value={recipe.cookedGrams}
          {...(rawGrams(recipe) > 0 && { placeholder: rawGrams(recipe) })}
          onChange={(cookedGrams) => put({ cookedGrams })}
        />
      </div>
      <h3 className="mt-8 mb-2 text-dim">{t("recipe.items")}</h3>
      <ul>
        {recipe.items.map((item, i) => (
          <li
            key={item.food.source ?? item.food.name}
            className="grid grid-cols-[1fr_7rem_auto] items-end gap-2 border-b border-line py-2"
          >
            <span className="line-clamp-2 pb-3">{item.food.name}</span>
            <NumberField
              label={units.mass}
              units={units}
              dimension="mass"
              value={item.grams}
              onChange={(grams) =>
                grams && put({ items: recipe.items.map((x, j) => (j === i ? { ...x, grams } : x)) })
              }
            />
            <button
              className="grid size-10 place-items-center rounded-full text-dim"
              aria-label={t("recipe.remove", { name: item.food.name })}
              onClick={() =>
                undo.change(doc, { ...recipe, items: recipe.items.filter((_, j) => j !== i) })
              }
            >
              <Icon d="M6 6l12 12M18 6 6 18" />
            </button>
          </li>
        ))}
      </ul>
      <input
        type="search"
        className={`mt-3 ${field}`}
        aria-label={t("recipe.add")}
        placeholder={t("recipe.add")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {found.length > 0 && (
        <ul className="mt-2">
          {found.map((item) => (
            <li key={item.source ?? item.name}>
              <button
                className="flex w-full items-baseline gap-3 border-b border-line py-3 text-left"
                disabled={recipe.items.some(
                  (x) => (x.food.source ?? x.food.name) === (item.source ?? item.name),
                )}
                onClick={() => {
                  put({ items: [...recipe.items, { food: item, grams: 100 }] });
                  setQuery("");
                }}
              >
                <span className="line-clamp-2 min-w-0 flex-1">{item.name}</span>
                <span className="shrink-0 text-dim">
                  {unitText(language, units, "energy", item.per100g.kcal)} / {per100(item)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {food.serving !== undefined && (
        <>
          <h3 className="mt-8 mb-1 text-dim">
            {t("recipe.perServing", { amount: unitText(language, units, "mass", food.serving) })}
          </h3>
          <p className="text-title font-semibold">
            {unitText(language, units, "energy", serving.kcal)}
          </p>
          <p className="flex flex-wrap gap-x-4 text-dim">
            {macros.map((m) => (
              <span key={m}>
                {t(`macro.${m}`)} {Math.round(serving[m]).toLocaleString(language)} g
              </span>
            ))}
          </p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button className={primary} disabled={!food.serving} onClick={() => onLog(food)}>
          {t("recipe.log")}
        </button>
        <button
          className="rounded-full bg-surface px-6 py-3 font-semibold text-danger"
          onClick={() => {
            undo.change(doc);
            onDeleted();
          }}
        >
          {t("recipe.delete")}
        </button>
      </div>
      <p className="mt-6 text-caption text-dim">{t("recipe.hint")}</p>
    </>
  );
}

function NewFood({
  name: initial,
  food: editing,
  units,
  onDone,
}: {
  name: string;
  food?: Food;
  units: Units;
  onDone: (food: Food) => void | Promise<void>;
}) {
  const code = barcodeOf(initial);
  const [name, setName] = useState(code ? "" : initial);
  const [values, setValues] = useState<{ [N in Nutrient]?: string }>(() =>
    editing ? foodInput(editing, units) : {},
  );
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
  const input = (n: Nutrient, label: string) => (
    <label key={n} className="flex flex-col gap-1 text-caption text-dim">
      {label}
      <input
        inputMode="decimal"
        className={`${field} text-body text-ink`}
        placeholder={main.some((m) => m === n) ? "0" : "–"}
        value={values[n] ?? ""}
        onChange={(event) => setValues({ ...values, [n]: event.target.value })}
      />
    </label>
  );
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!food) return;
        setState("busy");
        Promise.resolve(onDone(food)).then(
          () => setState(undefined),
          () => setState("failed"),
        );
      }}
    >
      <label className="flex flex-col gap-1 text-caption text-dim">
        {t("food.name")}
        <input
          autoFocus
          className={`${field} text-body text-ink`}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <h3 className="mt-3 text-dim">{t("food.per100g")}</h3>
      <div className="grid grid-cols-2 gap-3">
        {main.map((n) => input(n, n === "kcal" ? units.energy : `${t(`macro.${n}`)} (g)`))}
      </div>
      <details className="[&[open]>summary>svg]:rotate-90">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-dim [&::-webkit-details-marker]:hidden">
          {t("food.more")}
          <Icon d="M9 6l6 6-6 6" size={16} />
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {extras.map((n) => input(n, `${t(`nutrient.${n}`)} (${nutrients[n].unit})`))}
        </div>
      </details>
      <button className={`mt-3 self-start ${primary}`} disabled={!food || state === "busy"}>
        {t(editing ? "food.save" : "food.next")}
      </button>
      {state === "failed" && (
        <p role="alert" className="text-danger">
          {t("food.editFailed")}
        </p>
      )}
      {server && offCode && (
        <div className="mt-2 rounded-2xl border border-line bg-surface p-4">
          <p className="font-semibold text-ink">{t("food.offTitle")}</p>
          {food && (
            <p className="mt-1 text-caption text-dim">
              {t("food.offSummary", {
                code: offCode,
                name: food.name,
                kcal: unitText(language, units, "energy", food.per100g.kcal),
                protein: Math.round(food.per100g.protein),
                carbs: Math.round(food.per100g.carbs),
                fat: Math.round(food.per100g.fat),
              })}
            </p>
          )}
          {!signedIn ? (
            <p className="mt-2 text-caption text-dim">{t("food.offNotSignedIn")}</p>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={secondary}
                disabled={!food || offState === "sending"}
                onClick={submitOff}
              >
                {t(
                  offState === "sending"
                    ? "food.offSending"
                    : offState === "failed"
                      ? "food.offRetry"
                      : "food.offSubmit",
                )}
              </button>
              {offState === "sent" && (
                <span className="text-caption font-medium text-accent">{t("food.offSent")}</span>
              )}
              {offState === "failed" && (
                <span role="alert" className="text-caption font-medium text-danger">
                  {t("food.offSubmitFailed")}
                </span>
              )}
            </div>
          )}
        </div>
      )}
      {server && !offCode && (
        <p className="text-caption text-dim">{t(editing ? "food.editHint" : "food.shared")}</p>
      )}
    </form>
  );
}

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

function ServiceWarning({ text }: { text: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-caption font-medium text-danger"
    >
      {text}
    </p>
  );
}

function SettingsGroup({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="mt-0.5 block truncate text-caption text-dim">{hint}</span>
        </span>
        <span className={`shrink-0 text-dim transition-transform ${open ? "rotate-90" : ""}`}>
          <Icon d="M9 6l6 6-6 6" size={16} />
        </span>
      </button>
      {open && (
        <div className="border-t border-line px-4 pt-4 pb-5 [&>*:first-child]:mt-0">{children}</div>
      )}
    </section>
  );
}

function ImageViewer() {
  const item = useSyncExternalStore(subscribeViewer, () => viewedImage);
  return item ? <ImageViewerDialog key={item.uri} item={item} /> : null;
}

function ImageViewerDialog({ item }: { item: ViewedImage }) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") openImageViewer(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const setZoom = (next: number) => {
    const clamped = Math.max(1, Math.min(4, Math.round(next * 100) / 100));
    setScale(clamped);
    if (clamped === 1) setOffset({ x: 0, y: 0 });
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white select-none"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.title}</p>
          {item.meta && <p className="truncate text-caption text-white/75">{item.meta}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full bg-white/15"
            aria-label={t("photos.zoomOut")}
            onClick={() => setZoom(scale - 0.5)}
          >
            −
          </button>
          <button
            type="button"
            className="min-h-10 rounded-full bg-white/15 px-3 text-caption font-medium tabular-nums"
            aria-label={t("photos.zoomReset")}
            onClick={() => setZoom(1)}
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full bg-white/15"
            aria-label={t("photos.zoomIn")}
            onClick={() => setZoom(scale + 0.5)}
          >
            +
          </button>
          <button
            type="button"
            className="ml-1 grid size-10 place-items-center rounded-full bg-white/15"
            aria-label={t("close")}
            onClick={() => openImageViewer(null)}
          >
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
      </div>
      <div
        className="flex flex-1 items-center justify-center overflow-hidden p-4 touch-none"
        onWheel={(e) => {
          e.preventDefault();
          setZoom(scale + (e.deltaY < 0 ? 0.25 : -0.25));
        }}
        onDoubleClick={() => setZoom(scale > 1 ? 1 : 2.5)}
        onPointerDown={(e) => {
          if (scale <= 1) return;
          drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          setOffset({
            x: drag.current.ox + (e.clientX - drag.current.x),
            y: drag.current.oy + (e.clientY - drag.current.y),
          });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0]!.clientX - e.touches[1]!.clientX;
            const dy = e.touches[0]!.clientY - e.touches[1]!.clientY;
            pinch.current = { dist: Math.hypot(dx, dy), scale };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinch.current) {
            const dx = e.touches[0]!.clientX - e.touches[1]!.clientX;
            const dy = e.touches[0]!.clientY - e.touches[1]!.clientY;
            setZoom(pinch.current.scale * (Math.hypot(dx, dy) / Math.max(1, pinch.current.dist)));
          }
        }}
        onTouchEnd={() => {
          pinch.current = null;
        }}
      >
        <img
          src={item.uri}
          alt={item.title}
          draggable={false}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
          className="max-h-full max-w-full rounded-xl object-contain"
        />
      </div>
    </div>
  );
}

const servingExamples = [
  { key: "serving.vegetables", image: servingVegetables },
  { key: "serving.fruit", image: servingFruit },
  { key: "serving.potatoes", image: servingPotatoes },
  { key: "serving.grains", image: servingGrains },
  { key: "serving.meat", image: servingMeat },
  { key: "serving.cheese", image: servingCheese },
  { key: "serving.nuts", image: servingNuts },
  { key: "serving.fat", image: servingFat },
] as const;

function Amount({
  food,
  settings,
  meal: initialMeal,
  day: initialDay,
  grams,
  note: initialNote,
  social: initialSocial,
  editing,
  onSave,
  onAskCoach,
  onEdit,
  onRecipe,
  onDelete,
}: {
  food: Food;
  settings: Settings;
  meal: string;
  day: string;
  grams: number | undefined;
  note?: string | undefined;
  social?: true | undefined;
  editing: boolean;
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
  const dietWarn = dietWarning(food, profileOf(store.docs()).diet);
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
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (value && split.eatenGrams > 0) {
          onSave(split.eatenGrams, meal, day, {
            note,
            social,
            leftoverGrams: split.remainingGrams,
            cookedFactor: factor,
          });
        }
      }}
    >
      {dietWarn && (
        <p
          role="status"
          className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-caption font-medium text-danger"
        >
          {t(`food.dietWarn.${dietWarn}`)}
        </p>
      )}
      <div className="flex flex-col gap-1 text-caption text-dim">
        {t("food.meal")}
        <Segmented
          options={meals}
          value={meal}
          cols={2}
          name={t("food.meal")}
          label={(id) => mealName(t, settings, id)}
          onPick={setMeal}
        />
      </div>
      <div className="flex flex-col gap-1 text-caption text-dim">
        {t("food.day")}
        <div className="flex items-center gap-2 text-body text-ink">
          {([-1, 1] as const).map((by) => (
            <button
              key={by}
              type="button"
              className={`grid size-10 shrink-0 place-items-center rounded-full bg-surface text-dim disabled:opacity-40 ${by > 0 ? "order-last" : ""}`}
              aria-label={t(by < 0 ? "day.previous" : "day.next")}
              onClick={() => setDay(shiftDay(day, by))}
            >
              <Icon d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
            </button>
          ))}
          <span className="min-w-0 flex-1 text-center font-semibold" aria-live="polite">
            {longDate(day)}
          </span>
        </div>
      </div>
      <label className="mt-3 flex flex-col gap-1 text-caption text-dim">
        {t("food.amount", { unit: units[d] })}
        <input
          autoFocus
          inputMode="decimal"
          className={`${field} text-title font-semibold text-ink`}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Segmented
        options={quickAmounts(food)}
        value={value === undefined ? undefined : fromUnit(units, d, value)}
        cols={2}
        name={t("food.quick")}
        label={(amount) =>
          amount === food.serving
            ? t("food.serving", { amount: unitText(language, units, d, amount) })
            : unitText(language, units, d, amount)
        }
        onPick={(amount) => setText(unitInput(units, d, amount))}
      />
      <details className="rounded-2xl bg-surface px-4 py-3">
        <summary className="cursor-pointer font-medium">{t("serving.title")}</summary>
        <p className="mt-2 text-caption text-dim">{t("serving.intro")}</p>
        <ul className="mt-3 divide-y divide-line">
          {servingExamples.map(({ key, image }) => (
            <li key={key} className="flex items-center gap-3 py-2.5">
              <img
                src={image}
                alt=""
                loading="lazy"
                className="size-16 shrink-0 rounded-xl object-cover"
              />
              <span className="text-caption">{t(key)}</span>
            </li>
          ))}
        </ul>
      </details>
      <label className="mt-2 flex flex-col gap-1 text-caption text-dim">
        {t("leftover.note")}
        <input
          className={field}
          placeholder={t("leftover.notePlaceholder")}
          value={note}
          onChange={(event) => handleNoteChange(event.target.value)}
        />
      </label>
      <button
        type="button"
        aria-pressed={social}
        className={`self-start rounded-full px-3 py-1.5 text-caption font-medium ${
          social ? "bg-ink text-bg" : "bg-surface text-ink"
        }`}
        onClick={() => setSocial(!social)}
      >
        {t("food.social")}
      </button>
      {d === "mass" && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1 text-caption text-dim">
            {t("leftover.weightMode")}
            <Segmented
              options={["raw", "cooked"] as const}
              value={weightMode}
              name={t("leftover.weightMode")}
              label={(mode) =>
                t(mode === "cooked" ? "leftover.weightCooked" : "leftover.weightRaw")
              }
              onPick={(mode) => {
                setManualMode(true);
                setWeightMode(mode);
              }}
            />
          </div>
          {cooked && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-1.5">
                {cookedPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={cookedPreset === preset.id}
                    className={`rounded-full px-3 py-1.5 text-caption font-medium ${
                      cookedPreset === preset.id ? "bg-ink text-bg" : "bg-surface text-ink"
                    }`}
                    onClick={() => setCookedPreset(preset.id)}
                  >
                    {t(`leftover.preset.${preset.id}`)}
                  </button>
                ))}
              </div>
              {!!factor && enteredGrams > 0 && (
                <p className="text-caption text-dim">
                  {t("leftover.converted", {
                    cooked: unitText(language, units, d, enteredGrams),
                    base: unitText(language, units, d, baseGrams),
                  })}
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {!editing && (
        <div className="flex flex-col gap-1 text-caption text-dim">
          {t("leftover.share")}
          <Segmented
            options={portionShares.map((s) => s.id)}
            value={shareId}
            name={t("leftover.share")}
            label={(id) => t(`leftover.share.${id}`)}
            onPick={(id) => {
              setManualShare(true);
              setShareId(id);
            }}
          />
          {split.remainingGrams > 0 && (
            <p className="mt-1 text-caption text-dim">
              {t("leftover.splitPreview", {
                eaten: unitText(language, units, d, split.eatenGrams),
                rest: unitText(language, units, d, split.remainingGrams),
              })}
            </p>
          )}
        </div>
      )}
      <p className="mt-3 text-number font-semibold tracking-[-0.02em] select-text">
        {unitNumber(language, units, "energy", n.kcal)}{" "}
        <span className="text-body font-normal tracking-normal text-dim">{units.energy}</span>
      </p>
      <MacroSplit values={n} wide />
      <p className="flex flex-wrap gap-x-4 text-dim">
        {macros.map((m) => (
          <span key={m} className="flex items-center gap-1.5">
            <i className="size-2 rounded-full" style={{ background: `var(--${m})` }} />
            {t(`macro.${m}`)} {Math.round(n[m]).toLocaleString(language)} g
          </span>
        ))}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button className={primary} disabled={!value}>
          {t(editing ? "food.save" : "food.add")}
        </button>
        {onAskCoach && note.trim() && value && (
          <button
            type="button"
            className={secondary}
            onClick={() =>
              onAskCoach(
                t("leftover.coachPrompt", {
                  amount: unitText(language, units, d, enteredGrams),
                  food: food.name,
                  note: note.trim(),
                }),
              )
            }
          >
            {t("leftover.askCoach")}
          </button>
        )}
        {onEdit && (
          <button type="button" className={secondary} onClick={onEdit}>
            {t("food.editValues")}
          </button>
        )}
        {onRecipe && (
          <button type="button" className={secondary} onClick={onRecipe}>
            {t("recipe.edit")}
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            className="rounded-full bg-surface px-6 py-3 font-semibold text-danger"
            onClick={onDelete}
          >
            {t("food.delete")}
          </button>
        )}
      </div>
      <h3 className="mt-6 text-title font-semibold">{t("details.facts")}</h3>
      <NutritionFacts values={n} units={units} />
    </form>
  );
}

function Picked({
  values,
  goals,
  settings,
  onDetails,
}: {
  values: Nutrients;
  goals: Record<Main, number>;
  settings: Settings;
  onDetails: () => void;
}) {
  return (
    <div>
      <button className="flex min-h-11 w-full items-center gap-1 text-left" onClick={onDetails}>
        <h2 className="flex-1 text-dim">{t("nutrients.title")}</h2>
        <span className="font-semibold">{t("details.title")}</span>
        <span className="text-dim">
          <Icon d="M9 6l6 6-6 6" size={16} />
        </span>
      </button>
      {settings.nutrients.length > 0 && (
        <div className="mt-2 grid gap-x-6 gap-y-4 wide:grid-cols-2">
          {shownExtras(settings).map((n) => (
            <NutrientBar key={n} n={n} value={values[n]} goals={goals} units={settings.units} />
          ))}
        </div>
      )}
    </div>
  );
}

function DayDetails({
  foods,
  eaten,
  goals,
  settings,
  meal,
  onMeal,
  onAdd,
}: {
  foods: EntryDoc<"food">[];
  eaten: Nutrients;
  goals: Record<Main, number>;
  settings: Settings;
  meal: string;
  onMeal: (meal: string) => void;
  onAdd: () => void;
}) {
  const { units } = settings;
  const split = macroSplit(eaten);
  const target = macroSplit(goals);
  const heading = (key: Key) => <h3 className="mt-10 mb-4 text-title font-semibold">{t(key)}</h3>;
  const bars = (values: Nutrients) => (
    <div className="flex flex-col gap-4">
      {main.map((n) => (
        <NutrientBar key={n} n={n} value={values[n]} goals={goals} units={units} />
      ))}
    </div>
  );
  return (
    <div className="-mt-8">
      {heading("details.day")}
      {bars(eaten)}
      {heading("details.meals")}
      <Segmented
        options={settings.meals.filter((m) => !m.removed).map(({ id }) => id)}
        cols={2}
        value={meal}
        label={(id) => mealName(t, settings, id)}
        onPick={onMeal}
      />
      <div className="mt-4">{bars(total(foods.filter((doc) => doc.data.meal === meal)))}</div>
      {heading("details.split")}
      {(
        [
          ["details.eaten", eaten],
          ["details.goal", goals],
        ] as const
      ).map(([key, values]) => (
        <div key={key} className="mb-3 flex items-center gap-3">
          <span className="w-20 text-caption text-dim">{t(key)}</span>
          <span className="flex-1 -mt-1.5">
            {macroSplit(values) ? (
              <MacroSplit values={values} wide />
            ) : (
              <span className="text-caption text-dim">–</span>
            )}
          </span>
        </div>
      ))}
      <div className="mt-1 grid grid-cols-3 gap-4">
        {macros.map((m) => (
          <p key={m} className="flex gap-1.5">
            <i
              className="mt-1.5 size-2 shrink-0 rounded-full"
              style={{ background: `var(--${m})` }}
            />
            <span>
              <span className="block text-caption text-dim">{t(`macro.${m}`)}</span>
              {split ? `${Math.round(split[m] * 100)} %` : "–"}
              <small className="text-caption text-dim">
                {" "}
                / {target ? Math.round(target[m] * 100) : 0} %
              </small>
            </span>
          </p>
        ))}
      </div>
      {heading("details.facts")}
      <NutritionFacts values={eaten} units={units} />
      <p className="mt-6 text-caption text-dim">{t("nutrients.reference")}</p>
      <div className="sticky bottom-4 mt-6 flex justify-center">
        <button className={`${primary} shadow-lg`} onClick={onAdd}>
          + {t("meal.add", { meal: mealName(t, settings, meal) })}
        </button>
      </div>
    </div>
  );
}

function NutritionFacts({ values, units }: { values: Nutrients; units: Units }) {
  return (
    <dl>
      {(
        [
          ["kcal", [], unitText(language, units, "energy", values.kcal)],
          ["protein", [], nutrientText(language, "protein", values.protein)],
          ...nutrientGroups.map(
            ([group, items]) =>
              [
                group,
                items,
                group === "carbs" || group === "fat"
                  ? nutrientText(language, group, values[group])
                  : "",
              ] as const,
          ),
        ] as const
      ).map(([group, items, value]) => (
        <div key={group}>
          <div className="flex justify-between gap-3 border-t border-line py-2 font-semibold">
            <dt>
              {t(
                group === "kcal"
                  ? "nutrient.kcal"
                  : group === "protein" || group === "carbs" || group === "fat"
                    ? `macro.${group}`
                    : `details.${group}`,
              )}
            </dt>
            <dd>{value}</dd>
          </div>
          {items.map((n) => (
            <div key={n} className="flex justify-between gap-3 py-2 pl-4">
              <dt className="text-dim">{t(`nutrient.${n}`)}</dt>
              <dd>{nutrientText(language, n, values[n])}</dd>
            </div>
          ))}
        </div>
      ))}
    </dl>
  );
}

function NutrientBar({
  n,
  value,
  goals,
  units,
}: {
  n: Nutrient;
  value: number | undefined;
  goals: Record<Main, number>;
  units: Units;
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
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate">
          {name}
          {limit && <span className="text-caption text-dim"> {t("nutrients.limit")}</span>}
        </span>
        <span className="shrink-0 text-caption text-dim select-text">
          {n === "kcal"
            ? unitText(language, units, "energy", value ?? 0)
            : nutrientText(language, n, value ?? 0)}
        </span>
        <span className="w-11 shrink-0 text-right text-caption tabular-nums select-text">
          {Math.round(share * 100)} %
        </span>
      </div>
      <Bar
        value={share}
        color={
          limit
            ? share > 1
              ? "var(--danger)"
              : "var(--dim)"
            : n === "protein" || n === "carbs" || n === "fat"
              ? `var(--${n})`
              : "var(--accent)"
        }
      />
    </div>
  );
}

const MacroSplit = ({ values, wide }: { values: Nutrients; wide?: boolean }) => {
  const split = macroSplit(values);
  return (
    split && (
      <span
        className={`mt-1.5 flex gap-0.5 overflow-hidden rounded-full ${wide ? "h-2 w-full" : "h-1.5 w-24"}`}
        aria-hidden
      >
        {macros
          .filter((m) => split[m] > 0.005)
          .map((m) => (
            <i
              key={m}
              className="h-full"
              style={{ width: `${split[m] * 100}%`, background: `var(--${m})` }}
            />
          ))}
      </span>
    )
  );
};

function Weight({ docs, start, units }: { docs: Doc<Data>[]; start: string; units: Units }) {
  const [day, setDay] = useState(start);
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[0]);
  const shown = chart(weighIns(docs), day, range[1], units);
  const trend = weekTrend(docs, day);
  const target = targetKg(profileOf(docs));
  return (
    <>
      <div className="mb-8">
        <WeightValue {...trend} units={units} />
        <p className="mt-1 text-caption text-dim">{t("weight.trend")}</p>
        {target !== undefined && trend.kg !== undefined && (
          <p className="mt-1 text-dim">
            {t("weight.target", {
              target: unitText(language, units, "weight", target),
              left: unitText(language, units, "weight", Math.abs(trend.kg - target)),
            })}
          </p>
        )}
      </div>
      <WeighInForm key={day} docs={docs} day={day} units={units} />
      <div className="mt-8">
        <Segmented
          options={ranges}
          value={range}
          label={(r) => t(`weight.${r[0]}`)}
          onPick={setRange}
        />
      </div>
      {shown ? (
        <>
          <div className="relative mt-6 mr-10 h-40 border-y border-line">
            <span className="absolute -top-2.5 -right-10 text-caption text-dim">{shown.hi}</span>
            <span className="absolute -right-10 -bottom-2.5 text-caption text-dim">{shown.lo}</span>
            <Line points={shown.points} />
            {shown.points.map((p) => (
              <i
                key={p.day}
                className="absolute size-2 -translate-1/2 rounded-full bg-accent"
                style={{ left: `${p.x * 100}%`, top: `${(1 - p.y) * 100}%` }}
              />
            ))}
          </div>
          <p className="mt-1 mr-10 flex justify-between text-caption text-dim">
            <span>{date(shiftDay(day, -range[1]))}</span>
            <span>{date(day)}</span>
          </p>
          <ul className="mt-6">
            {shown.points.toReversed().map((p) => (
              <li key={p.day}>
                <button
                  className={`flex w-full items-baseline gap-3 border-b border-line py-3 text-left ${p.day === day ? "font-semibold" : ""}`}
                  aria-pressed={p.day === day}
                  onClick={() => setDay(p.day)}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    {date(p.day)}
                    {(p.weighIn.time || p.weighIn.fasted) && (
                      <small className="truncate text-caption font-normal text-dim">
                        {[hhmm(p.weighIn.time), p.weighIn.fasted && t("weight.fasted")]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    )}
                  </span>
                  {unitText(language, units, "weight", p.kg)}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-6 text-dim">{t("weight.empty")}</p>
      )}
      <ProgressPhotos docs={docs} day={day} units={units} />
    </>
  );
}

const compressPhoto = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.addEventListener("load", () => {
      const maxDim = 1080;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("no canvas"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    });
    img.addEventListener("error", () => {
      URL.revokeObjectURL(url);
      reject(new Error("image load failed"));
    });
    img.src = url;
  });

function ProgressPhotos({ docs, day, units }: { docs: Doc<Data>[]; day: string; units: Units }) {
  const [angle, setAngle] = useState<PhotoAngle>("front");
  const list = photosOf(docs, angle);
  const listKey = list.map((p) => p.id).join(",");
  const pair = defaultComparePair(list);
  const [beforeId, setBeforeId] = useState<string>();
  const [afterId, setAfterId] = useState<string>();
  const [urls, setUrls] = useState<Record<string, string>>({});

  const before = list.find((p) => p.id === beforeId) ?? pair?.before;
  const after = list.find((p) => p.id === afterId) ?? pair?.after;
  const cmp = before && after ? photoComparison(docs, before.data, after.data) : null;

  useEffect(() => {
    let active = true;
    const ids = listKey ? listKey.split(",") : [];
    void Promise.all(ids.map(async (id) => [id, await photoStore.get(id)] as const)).then(
      (rows) => {
        if (!active) return;
        const next: Record<string, string> = {};
        for (const [id, dataUrl] of rows) if (dataUrl) next[id] = dataUrl;
        setUrls(next);
      },
    );
    return () => {
      active = false;
    };
  }, [listKey]);

  const addPhoto = async (file: File) => {
    try {
      const dataUrl = await compressPhoto(file);
      const id = `photo:${newId()}`;
      await photoStore.put(id, dataUrl);
      const kg = latestWeight(docs, day)?.kg;
      await store.put({ kind: "photo", day, angle, ...(kg !== undefined ? { kg } : {}) }, id);
      setUrls((prev) => ({ ...prev, [id]: dataUrl }));
    } catch {}
  };

  return (
    <section className="mt-8 flex flex-col gap-4 border-t border-line pt-6">
      <div>
        <h3 className="text-dim">{t("photos.title")}</h3>
        <p className="mt-0.5 text-caption text-dim">{t("photos.hint")}</p>
      </div>
      <Segmented
        options={photoAngles}
        value={angle}
        cols={3}
        name={t("photos.title")}
        label={(a) => t(`photos.angle.${a}`)}
        onPick={(next) => {
          setAngle(next);
          setBeforeId(undefined);
          setAfterId(undefined);
        }}
      />
      <div>
        <label className={`${secondary} inline-flex cursor-pointer has-focus-visible:outline-2`}>
          + {t("photos.add")}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void addPhoto(file);
            }}
          />
        </label>
      </div>
      {before && after && cmp && (
        <div className="flex flex-col gap-3 rounded-2xl border border-line p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold">{t("photos.compare")}</p>
            <p className="text-caption text-dim">
              {t("photos.daysApart", { days: Math.abs(cmp.days) })}
              {cmp.kgDelta !== undefined
                ? ` · ${cmp.kgDelta > 0 ? "+" : ""}${unitText(language, units, "weight", cmp.kgDelta)}`
                : ""}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: t("photos.before"), item: before, set: setBeforeId },
              { label: t("photos.after"), item: after, set: setAfterId },
            ].map(({ label, item, set }) => {
              const kg = photoKg(docs, item.data);
              return (
                <div key={label} className="flex flex-col gap-1.5">
                  <select
                    aria-label={label}
                    className={`${field} py-2 text-caption`}
                    value={item.id}
                    onChange={(event) => set(event.target.value)}
                  >
                    {list.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {date(opt.data.day)}
                      </option>
                    ))}
                  </select>
                  {urls[item.id] ? (
                    <button
                      type="button"
                      className="block w-full"
                      aria-label={t("photos.view")}
                      onClick={() =>
                        openImageViewer({
                          uri: urls[item.id]!,
                          title: `${label} · ${t(`photos.angle.${item.data.angle}`)}`,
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
                      <img
                        src={urls[item.id]}
                        alt={`${label} ${item.data.day}`}
                        className="aspect-3/4 w-full rounded-xl object-cover"
                      />
                    </button>
                  ) : (
                    <div className="grid aspect-3/4 w-full place-items-center rounded-xl bg-surface text-caption text-dim">
                      –
                    </div>
                  )}
                  <p className="text-caption text-dim">
                    {label} · {date(item.data.day)}
                    {kg !== undefined ? ` · ${unitText(language, units, "weight", kg)}` : ""}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {list.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3">
          {list.map((item) => {
            const kg = photoKg(docs, item.data);
            return (
              <li key={item.id} className="flex flex-col gap-1">
                <div className="relative">
                  {urls[item.id] ? (
                    <button
                      type="button"
                      className="block w-full"
                      aria-label={t("photos.view")}
                      onClick={() =>
                        openImageViewer({
                          uri: urls[item.id]!,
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
                      <img
                        src={urls[item.id]}
                        alt={item.data.day}
                        className="aspect-3/4 w-full rounded-xl object-cover"
                      />
                    </button>
                  ) : (
                    <div className="grid aspect-3/4 w-full place-items-center rounded-xl bg-surface text-caption text-dim">
                      –
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label={t("photos.remove")}
                    className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-bg/80 text-ink"
                    onClick={() => {
                      void photoStore.remove(item.id);
                      void store.remove({ id: item.id });
                    }}
                  >
                    <Icon d="M6 6l12 12M18 6 6 18" size={14} />
                  </button>
                </div>
                <span className="truncate text-caption text-dim">
                  {date(item.data.day)}
                  {kg !== undefined ? ` · ${unitText(language, units, "weight", kg)}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-caption text-dim">{t("photos.empty")}</p>
      )}
    </section>
  );
}

function WeighInForm({ docs, day, units }: { docs: Doc<Data>[]; day: string; units: Units }) {
  const entry = onDay(docs, day, "weight")[0];
  const saved = entry && unitInput(units, "weight", entry.data.kg);
  const [form, setForm] = useState(() => ({
    text: saved ?? "",
    time: entry?.data.time ?? clockOn(day, new Date()) ?? "",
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
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex w-full flex-col gap-1 text-caption text-dim">
        {t("weight.in", { unit: units.weight, day: date(day) })}
        <input
          autoFocus
          inputMode="decimal"
          className={`${field} text-body text-ink`}
          placeholder={latest && unitNumber(language, units, "weight", latest.kg)}
          value={form.text}
          onChange={(event) => change({ text: event.target.value })}
        />
      </label>
      <label className="flex w-36 flex-col gap-1 text-caption text-dim">
        {t("weight.time")}
        <input
          type="time"
          className={`${field} text-body text-ink tabular-nums aria-invalid:text-danger`}
          aria-invalid={!!form.time && !parseClock(form.time)}
          value={form.time}
          onChange={(event) => change({ time: event.target.value })}
        />
      </label>
      <button
        type="button"
        className="min-h-11 rounded-full bg-surface px-4 text-dim aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-white"
        aria-pressed={form.fasted}
        onClick={() => change({ fasted: !form.fasted })}
      >
        {t("weight.fasted")}
      </button>
      <p className="w-full text-caption text-dim">{t("weight.flags")}</p>
      <div className="flex w-full flex-col gap-1 text-caption text-dim">
        {t("stomach.title")}
        <Segmented
          options={stomachs}
          value={form.stomach}
          name={t("stomach.title")}
          label={(s) => t(`stomach.${s}`)}
          onPick={(s) => change({ stomach: form.stomach === s ? undefined : s })}
        />
      </div>
      {entry && (
        <button
          type="button"
          className="rounded-full bg-surface px-6 py-3 font-semibold text-danger"
          onClick={() => {
            undo.change(entry);
            setForm({ ...form, text: "" });
          }}
        >
          {t("food.delete")}
        </button>
      )}
    </div>
  );
}

const WeightValue = ({
  kg,
  delta,
  units,
}: {
  kg: number | undefined;
  delta: number | undefined;
  units: Units;
}) => (
  <p className="truncate text-number font-semibold">
    <span className="select-text">
      {kg === undefined ? "–" : unitNumber(language, units, "weight", kg)}
    </span>{" "}
    <span className="text-body font-normal text-dim">{units.weight}</span>
    {delta !== undefined && (
      <span className="ml-1 text-caption font-normal text-dim select-text">
        {t("weight.vsWeek", {
          delta: unitNumber(language, units, "weight", delta, { signDisplay: "exceptZero" }),
        })}
      </span>
    )}
  </p>
);

const Line = ({ points }: { points: { x: number; y: number }[] }) => (
  <svg
    viewBox="0 0 1 1"
    preserveAspectRatio="none"
    className="absolute inset-0 size-full overflow-visible"
  >
    <polyline
      points={points.map((p) => `${p.x},${1 - p.y}`).join(" ")}
      fill="none"
      stroke="var(--accent)"
      strokeWidth="2"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

function Goals({
  docs,
  day,
  units,
  onWeight,
}: {
  docs: Doc<Data>[];
  day: string;
  units: Units;
  onWeight: () => void;
}) {
  const { profile, suggested, own, personal } = goalsOf(docs, day);
  const put = (patch: Partial<Profile>) => void store.put({ ...profile, ...patch }, profileId);
  return (
    <>
      <h3 className="mb-3 text-dim">{t("body.title")}</h3>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          label={t("body.height", { unit: units.height })}
          units={units}
          dimension="height"
          value={profile.height}
          onChange={(height) => put({ height })}
        />
        <NumberField
          label={t("body.born")}
          units={units}
          value={profile.born}
          onChange={(born) => put({ born })}
        />
      </div>
      <div className="mt-3">
        <TextField
          label={t("body.birthday")}
          placeholder={birthdayText(language, "1990-12-31")}
          value={profile.birthday && birthdayText(language, profile.birthday)}
          parse={(text) => parseBirthday(text, dayOf(new Date()))}
          onChange={(birthday) => void store.put(withBirthday(profile, birthday), profileId)}
        />
      </div>
      <div className="mt-3">
        <Segmented
          options={sexes}
          value={profile.sex}
          label={(sex) => t(`sex.${sex}`)}
          onPick={(sex) => put({ sex })}
        />
      </div>
      <h3 className="mt-8 mb-3 text-dim">{t("activity.title")}</h3>
      <Segmented
        options={activities}
        value={profile.activity}
        label={(activity) => t(`activity.${activity}`)}
        onPick={(activity) => put({ activity })}
      />
      <p className="mt-2 text-caption text-dim">{t(`activity.${profile.activity}Hint`)}</p>
      <h3 className="mt-8 mb-3 text-dim">{t("aim.title")}</h3>
      <Segmented
        options={aims}
        value={profile.aim}
        label={(aim) => t(`aim.${aim}`)}
        onPick={(aim) => put(withAim(profile, aim, dayOf(new Date())))}
      />
      {profile.aim !== "keep" && (
        <div className="mt-3">
          <NumberField
            label={t("profile.targetWeight", { unit: units.weight })}
            units={units}
            dimension="weight"
            value={profile.targetWeight}
            onChange={(targetWeight) => put({ targetWeight })}
          />
        </div>
      )}
      <h3 className="mt-8 mb-1 text-dim">{t("goals.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t(personal ? "goals.hint" : "goals.missing")}</p>
      {!personal && (
        <button className={`${secondary} mb-3`} onClick={onWeight}>
          {t("goals.logWeight")}
        </button>
      )}
      <div className="grid grid-cols-2 gap-3">
        {targets.map((key) => (
          <NumberField
            key={key}
            label={t(`goals.${key}`, targetDimension[key] && { unit: units[targetDimension[key]] })}
            units={units}
            dimension={targetDimension[key]}
            value={own[key]}
            placeholder={suggested[key]}
            onChange={(value) => void setTarget(store, key, value)}
          />
        ))}
      </div>
      {overridesFrom(docs, day).length > 0 && (
        <>
          <h3 className="mt-8 mb-1 text-dim">{t("change.title")}</h3>
          {overridesFrom(docs, day).map(({ id, data }) => (
            <div key={id} className="flex items-center gap-3 border-b border-line py-3">
              <div className="min-w-0 flex-1">
                <p>
                  {actionText(
                    { type: "goal", target: data.target, value: data.value, until: data.until },
                    settingsOf(docs),
                    language,
                  )}
                </p>
                {data.reason && <p className="truncate text-caption text-dim">{data.reason}</p>}
              </div>
              <button
                className="rounded-full bg-surface px-4 py-2"
                onClick={() => undo.change({ id, data })}
              >
                {t("change.undo")}
              </button>
            </div>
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
  onChange,
}: {
  label: string;
  zero?: boolean;
  units: Units;
  dimension?: Dimension | undefined;
  value: number | undefined;
  placeholder?: number;
  onChange: (value: number | undefined) => void;
}) {
  const [text, setText] = useState(
    value === undefined ? "" : dimension ? unitInput(units, dimension, value) : String(value),
  );
  return (
    <label className="flex flex-col gap-1 text-caption text-dim">
      {label}
      <input
        inputMode="decimal"
        className={`${field} text-body text-ink`}
        placeholder={
          placeholder === undefined
            ? undefined
            : t("number.auto", {
                value: dimension
                  ? unitNumber(language, units, dimension, placeholder)
                  : placeholder.toLocaleString(language),
              })
        }
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          const amount = parseAmount(event.target.value);
          const parsed = amount === 0 && !zero ? undefined : amount;
          onChange(parsed !== undefined && dimension ? fromUnit(units, dimension, parsed) : parsed);
        }}
      />
    </label>
  );
}

export function Segmented<T>({
  options,
  value,
  label,
  onPick,
  cols = Math.min(options.length, 4),
  name,
}: {
  options: readonly T[];
  value: T | undefined;
  label: (option: T) => string;
  onPick: (option: T) => void;
  cols?: number;
  name?: string;
}) {
  return (
    <div
      role="group"
      aria-label={name}
      className={`grid bg-surface p-1 text-body text-ink ${cols < options.length ? "rounded-3xl" : "rounded-full"}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {options.map((option) => (
        <button
          key={label(option)}
          type="button"
          className={`min-h-11 rounded-full px-2 py-2 ${cols === 1 ? "px-4 text-left" : ""} ${value === option ? "bg-bg font-semibold shadow-sm" : "text-dim"}`}
          aria-pressed={value === option}
          onClick={() => onPick(option)}
        >
          {label(option)}
        </button>
      ))}
    </div>
  );
}
const suggestions = [
  "coach.suggestDinner",
  "coach.suggestTired",
  "coach.suggestWeek",
  "coach.suggestGoals",
] as const;

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  addEventListener(
    type: "result",
    listener: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void,
  ): void;
  addEventListener(type: "error", listener: (event: { error: string }) => void): void;
  addEventListener(type: "end", listener: () => void): void;
};
declare global {
  var SpeechRecognition: (new () => Recognition) | undefined;
  var webkitSpeechRecognition: (new () => Recognition) | undefined;
}
const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;

const joined = (before: string, said: string) =>
  [before.trim(), said.trim()].filter(Boolean).join(" ");

const aiTargets: AiTarget[] = ["server", "custom"];

function AiSettings({
  config,
  serverInfo,
  signedIn,
  onChange,
}: {
  config: AiConfig;
  serverInfo: ServerAiInfo;
  signedIn: boolean;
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
    <section className="flex flex-col gap-3">
      <h3 className="text-dim">{t("ai.title")}</h3>
      <div className="rounded-2xl border border-line p-4">
        <p className="font-medium">{statusLine}</p>
        {dataLine && <p className="mt-1 text-caption text-dim">{dataLine}</p>}
      </div>
      <Segmented
        options={aiTargets}
        value={config.target}
        label={(target) => t(`ai.${target}`)}
        onPick={(target) => onChange({ ...config, target })}
      />
      {config.target === "server" && !serverInfo.available && (
        <p className="text-caption text-dim">
          {t(configured && !signedIn ? "ai.serverSignIn" : "ai.serverUnavailable")}
        </p>
      )}
      {config.target === "custom" && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (candidate) onChange({ target: "custom", custom: candidate });
          }}
        >
          <label className="flex flex-col gap-1 text-caption text-dim">
            {t("ai.url")}
            <input
              type="url"
              className={`${field} text-body text-ink`}
              placeholder={t("ai.urlHint")}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-caption text-dim">
            {t("ai.model")}
            <input
              className={`${field} text-body text-ink`}
              placeholder={t("ai.modelHint")}
              value={model}
              onChange={(event) => setModel(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-caption text-dim">
            {t("ai.key")}
            <input
              type="password"
              autoComplete="off"
              className={`${field} text-body text-ink`}
              placeholder={t("ai.keyHint")}
              value={key}
              onChange={(event) => setKey(event.target.value)}
            />
          </label>
          {(url.trim() || model.trim()) && !candidate && (
            <p className="text-caption text-danger">{t("ai.invalid")}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={primary}
              disabled={!candidate || (!dirty && active.kind === "custom")}
            >
              {t("ai.save")}
            </button>
            {config.custom && (
              <button
                type="button"
                className={secondary}
                onClick={() => {
                  setUrl("");
                  setModel("");
                  setKey("");
                  onChange({ target: "server" });
                }}
              >
                {t("ai.clear")}
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

function WeatherSettings({
  location,
  weather,
  units,
  onPick,
}: {
  location?: WeatherLocation | undefined;
  weather: WeatherSnapshot | null;
  units: Units;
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
  const locate = () => {
    if (!("geolocation" in navigator)) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        onPick(deviceLocation(coords.latitude, coords.longitude));
      },
      () => setBusy(false),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };
  return (
    <section className="mt-8 flex flex-col gap-3">
      <h3 className="text-dim">{t("weather.title")}</h3>
      <p className="text-caption text-dim">{t("weather.hint")}</p>
      <div className="rounded-2xl border border-line p-4">
        <p className="font-medium">{location ? placeName(t, location.name) : t("weather.none")}</p>
        {location && weather && (
          <p className="mt-1 text-caption text-dim">
            {weatherSummaryLine(t, language, units, weather)}
          </p>
        )}
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void search();
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-caption text-dim">{t("weather.city")}</span>
          <input
            className={field}
            placeholder={t("weather.cityPlaceholder")}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearched(false);
            }}
          />
        </label>
        <button type="submit" className={secondary} disabled={busy || query.trim().length < 2}>
          {t("weather.search")}
        </button>
      </form>
      <div className="flex flex-wrap gap-3">
        {"geolocation" in navigator && (
          <button type="button" className={secondary} disabled={busy} onClick={locate}>
            {t("weather.useLocation")}
          </button>
        )}
        {location && (
          <button
            type="button"
            className={secondary}
            onClick={() => {
              setHits([]);
              setSearched(false);
              onPick(undefined);
            }}
          >
            {t("weather.clear")}
          </button>
        )}
      </div>
      {hits.length > 0 && (
        <ul>
          {hits.map((city) => (
            <li key={city.name}>
              <button
                type="button"
                className="flex w-full items-center justify-between border-b border-line py-3 text-left"
                onClick={() => {
                  onPick(city);
                  setQuery("");
                  setHits([]);
                  setSearched(false);
                }}
              >
                <span>{city.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {searched && hits.length === 0 && (
        <p className="text-caption text-dim">{t("weather.noMatch")}</p>
      )}
    </section>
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
  onProfile,
  onSettings,
}: {
  coach: typeof coaching;
  docs: Doc<Data>[];
  settings: Settings;
  signedIn: boolean;
  active: Extract<ReturnType<typeof activeAi>, { ready: true }>;
  serverInfo: ServerAiInfo;
  config: AiConfig;
  onConfig: (next: AiConfig) => void;
  onProfile: () => void;
  onSettings: () => void;
}) {
  const state = useSyncExternalStore(coach.subscribe, coach.state);
  const sessions = sessionsOf(docs);
  const [picked, setPicked] = useState<string>();
  const session = picked ?? sessions[0]?.id ?? firstSession;
  const named = sessions.find(({ id }) => id === session)?.title || t("coach.newSession");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [open, setOpen] = useState<"sessions" | "model">();
  const [notice, setNotice] = useState<Key>();
  const [listening, setListening] = useState<Recognition>();
  const messages = messagesOf(docs, session);
  const canSend = !state.pending && (!!text.trim() || files.length > 0);
  const ask = (question: string) => {
    setText("");
    setFiles([]);
    void coach.ask(question, session, files);
  };
  const start = (id: string) => {
    setPicked(id);
    setText("");
    setFiles([]);
    setOpen(undefined);
  };
  const addFiles = async (list: FileList) => {
    const read = await Promise.all(
      [...list].map(async (file) =>
        file.type.startsWith("image/")
          ? { name: file.name, text: "", image: await shrinkPhoto(file).catch(() => "") }
          : { name: file.name, text: await file.text().catch(() => "") },
      ),
    );
    const added = attach(files, read);
    setNotice(added.notice);
    setFiles(added.files);
  };
  const dictate = () => {
    if (!Speech) return;
    const recognition = new Speech();
    recognition.lang = language === "de" ? "de-DE" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.addEventListener("result", ({ results }) =>
      setText((before) => joined(before, results[results.length - 1]?.[0]?.transcript ?? "")),
    );
    recognition.addEventListener("error", ({ error }) => {
      if (error !== "aborted" && error !== "no-speech") setNotice("coach.dictationFailed");
    });
    recognition.addEventListener("end", () => setListening(undefined));
    setNotice(undefined);
    recognition.start();
    setListening(recognition);
  };

  if (active.kind === "server" && !signedIn)
    return (
      <>
        <p className="text-dim">{t("coach.signIn")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={primary} onClick={onProfile}>
            {t("profile.title")}
          </button>
          <button className={secondary} onClick={onSettings}>
            {t("coach.configureModel")}
          </button>
        </div>
      </>
    );
  const list = (
    <nav aria-label={t("coach.sessions")} className="flex flex-col gap-0.5">
      {sessions.map(({ id, title, at }) => (
        <button
          key={id}
          className="rounded-xl px-3 py-2.5 text-left aria-[current]:bg-bg aria-[current]:font-semibold narrow:aria-[current]:bg-surface"
          aria-current={id === session ? "true" : undefined}
          onClick={() => start(id)}
        >
          <span className="block truncate">{title || t("coach.newSession")}</span>
          {at > 0 && (
            <span className="block text-caption font-normal text-dim">
              {longDate(dayOf(new Date(at)))}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
  return (
    <div className="flex flex-1 gap-10 wide:min-h-0">
      <aside className="w-72 shrink-0 self-stretch rounded-3xl bg-surface p-3 narrow:hidden">
        <div className="mb-2 flex h-10 items-center justify-between pl-3">
          <h2 className="text-title font-semibold">{t("coach.sessions")}</h2>
          <button
            className="grid size-10 place-items-center rounded-full bg-bg"
            aria-label={t("coach.newSession")}
            onClick={() => start(newId())}
          >
            <Icon d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </button>
        </div>
        {list}
      </aside>
      <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4">
        <div className="flex h-10 items-center gap-2">
          <input
            key={`${session}:${named}`}
            className="min-w-0 flex-1 truncate rounded-lg bg-transparent text-title font-semibold outline-accent"
            aria-label={t("coach.sessionName")}
            defaultValue={named}
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== named) void coach.rename(session, title);
            }}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
          <button
            className="grid size-10 shrink-0 place-items-center rounded-full bg-surface wide:hidden"
            aria-label={t("coach.sessions")}
            onClick={() => setOpen("sessions")}
          >
            <Icon d="M4 7h16M4 12h16M4 17h10" />
          </button>
          <button
            className="grid size-10 shrink-0 place-items-center rounded-full bg-surface wide:hidden"
            aria-label={t("coach.newSession")}
            onClick={() => start(newId())}
          >
            <Icon d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </button>
          {messages.length > 0 && (
            <button
              className="grid size-10 shrink-0 place-items-center rounded-full text-dim"
              aria-label={t("coach.deleteSession")}
              onClick={() => {
                void coach.clear(session);
                setPicked(undefined);
              }}
            >
              <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </button>
          )}
        </div>
        {messages.length === 0 && (
          <>
            <p className="text-dim">{t("coach.intro")}</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((key) => (
                <button
                  key={key}
                  className="rounded-full bg-surface px-4 py-2"
                  disabled={state.pending}
                  onClick={() => ask(t(key))}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </>
        )}
        {messages.map(({ id, data }) =>
          data.role === "user" ? (
            <div
              key={id}
              className="flex max-w-[85%] flex-col items-end gap-2 self-end rounded-2xl bg-surface px-4 py-2"
            >
              {data.files?.map(({ name }) => (
                <span key={name} className="rounded-lg bg-bg px-2.5 py-1 text-caption">
                  {name}
                </span>
              ))}
              {data.text && <p className="whitespace-pre-wrap select-text">{data.text}</p>}
            </div>
          ) : (
            <div key={id} className="flex flex-col items-start gap-2">
              {data.text && <p className="whitespace-pre-wrap select-text">{data.text}</p>}
              {data.actions?.map((action, i) =>
                data.done?.includes(i) ? (
                  <p key={JSON.stringify(action)} className="flex items-center gap-1 text-dim">
                    <Icon d="M5 12l5 5L20 7" size={16} />
                    {t(actionVerb(action, true))} · {actionText(action, settings, language)}
                    {data.logged?.[i] && (
                      <button
                        className="ml-2 font-semibold text-accent"
                        onClick={() => void coach.undo(id, i)}
                      >
                        {t("undo.undo")}
                      </button>
                    )}
                  </p>
                ) : (
                  <button
                    key={JSON.stringify(action)}
                    className="rounded-2xl bg-surface px-4 py-2 text-left"
                    onClick={() => void coach.confirm(id, i)}
                  >
                    <span className="font-semibold text-accent">
                      {t(actionVerb(action, false))}
                    </span>{" "}
                    · {actionText(action, settings, language)}
                  </button>
                ),
              )}
            </div>
          ),
        )}
        {state.pending && (
          <p role="status" className="animate-pulse text-dim">
            {t("coach.pending")}
          </p>
        )}
        {!state.pending && messages.at(-1)?.data.role === "user" && (
          <div className="flex flex-wrap items-center gap-3">
            {state.error && <ServiceWarning text={t(state.error)} />}
            <button
              className="rounded-full bg-surface px-4 py-2"
              onClick={() => void coach.retry(session)}
            >
              {t("coach.retry")}
            </button>
          </div>
        )}
        <div className="flex-1" />
        <form
          className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] rounded-[1.75rem] bg-surface p-3 wide:bottom-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSend) ask(text);
          }}
        >
          {files.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {files.map(({ name }) => (
                <span
                  key={name}
                  className="flex items-center gap-1 rounded-lg bg-bg py-1 pr-1 pl-2.5 text-caption"
                >
                  {name}
                  <button
                    type="button"
                    className="grid size-6 place-items-center rounded-full text-dim"
                    aria-label={t("coach.removeFile", { name })}
                    onClick={() => setFiles(files.filter((file) => file.name !== name))}
                  >
                    <Icon d="M6 6l12 12M18 6 6 18" size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <input
            className="w-full bg-transparent px-2 py-2 outline-none"
            aria-label={t("coach.placeholder")}
            placeholder={t("coach.placeholder")}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="mt-1 flex items-center gap-2">
            <label
              className="relative grid size-9 cursor-pointer place-items-center rounded-full bg-bg has-focus-visible:outline-2"
              title={t("coach.files")}
            >
              <Icon d="M12 5v14M5 12h14" size={18} />
              <input
                type="file"
                multiple
                accept=".txt,.md,.csv,.json,text/*,application/json,image/*"
                className="sr-only"
                aria-label={t("coach.files")}
                onChange={(event) => {
                  if (event.target.files) void addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <div className="relative">
              <button
                type="button"
                className="flex h-9 max-w-44 items-center gap-1 rounded-full px-2 text-caption font-semibold"
                aria-label={`${t("coach.model")}: ${active.model ?? t("coach.modelTrackio")}`}
                aria-expanded={open === "model"}
                onClick={() => setOpen(open === "model" ? undefined : "model")}
              >
                <span className="truncate">{active.model ?? t("coach.modelTrackio")}</span>
                <Icon d="M6 9l6 6 6-6" size={14} />
              </button>
              {open === "model" && (
                <div className="absolute bottom-11 left-0 z-10 w-[min(20rem,calc(100vw-7rem))] rounded-2xl border border-line bg-bg p-2 shadow-lg">
                  <p className="px-3 py-2 text-caption text-dim">{t("coach.model")}</p>
                  {serverInfo.available && (
                    <button
                      type="button"
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${active.kind === "server" ? "bg-surface" : ""}`}
                      onClick={() => {
                        onConfig({ ...config, target: "server" });
                        setOpen(undefined);
                      }}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {serverInfo.model ?? t("coach.modelTrackio")}
                        </span>
                        <span className="block truncate text-caption text-dim">
                          {serverInfo.host ?? t("coach.modelTrackioHint")}
                        </span>
                      </span>
                      {active.kind === "server" && (
                        <span className="text-accent">
                          <Icon d="M5 12l5 5L20 7" />
                        </span>
                      )}
                    </button>
                  )}
                  {config.custom ? (
                    <button
                      type="button"
                      className={`mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${active.kind === "custom" ? "bg-surface" : ""}`}
                      onClick={() => {
                        onConfig({ ...config, target: "custom" });
                        setOpen(undefined);
                      }}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{config.custom.model}</span>
                        <span className="block truncate text-caption text-dim">
                          {hostOf(config.custom.url) ?? config.custom.url}
                        </span>
                      </span>
                      {active.kind === "custom" && (
                        <span className="text-accent">
                          <Icon d="M5 12l5 5L20 7" />
                        </span>
                      )}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-dim"
                    onClick={() => {
                      setOpen(undefined);
                      onSettings();
                    }}
                  >
                    <span className="flex-1">
                      <span className="block text-ink">{t("coach.configureModel")}</span>
                      <span className="block text-caption">{t("coach.modelOwnHint")}</span>
                    </span>
                    <Icon d="M9 6l6 6-6 6" size={16} />
                  </button>
                </div>
              )}
            </div>
            <span className="flex-1" />
            {text.trim() && (
              <button
                type="button"
                className="grid size-9 place-items-center rounded-full"
                aria-label={t("notes.save")}
                title={t("notes.save")}
                onClick={() => {
                  void store.put({ kind: "note", text: text.trim() }, `note:${newId()}`);
                  setText("");
                  setNotice("notes.saved");
                }}
              >
                <Icon d="M6 4h12v16l-6-4-6 4Z" size={18} />
              </button>
            )}
            {Speech && (
              <button
                type="button"
                className={`grid size-9 place-items-center rounded-full ${listening ? "bg-accent text-white" : ""}`}
                aria-label={t(listening ? "coach.stopDictation" : "coach.dictate")}
                onClick={() => (listening ? listening.stop() : dictate())}
              >
                <Icon
                  d={
                    listening
                      ? "M7 7h10v10H7Z"
                      : "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3"
                  }
                  size={18}
                />
              </button>
            )}
            <button
              className="grid size-9 place-items-center rounded-full bg-accent text-white disabled:opacity-40"
              aria-label={t("coach.send")}
              disabled={!canSend}
            >
              <Icon d="M12 19V5M5 12l7-7 7 7" size={18} />
            </button>
          </div>
          {notice && <p className="mt-2 px-2 text-caption text-dim">{t(notice)}</p>}
        </form>
        <div
          key={`${session}${messages.length}${state.pending}`}
          ref={(node) => node?.scrollIntoView({ block: "end" })}
        />
      </div>
      {open === "sessions" && (
        <Sheet title={t("coach.sessions")} onClose={() => setOpen(undefined)}>
          <button className={`${secondary} mb-4`} onClick={() => start(newId())}>
            + {t("coach.newSession")}
          </button>
          {list}
        </Sheet>
      )}
    </div>
  );
}

function MemorySection({ docs }: { docs: Doc<Data>[] }) {
  const memories = memoriesOf(docs);
  return (
    <>
      <h3 className="mt-8 mb-1 text-dim">{t("memory.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("memory.hint")}</p>
      {memories.length ? (
        <ul>
          {memories.map(({ id, data }) => (
            <li key={id} className="flex items-center gap-2 border-b border-line py-1">
              <span className="min-w-0 flex-1 select-text">{data.text}</span>
              <button
                className="grid size-10 shrink-0 place-items-center text-dim"
                aria-label={t("memory.remove")}
                onClick={() => undo.change({ id, data })}
              >
                <Icon d="M6 6l12 12M18 6 6 18" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-dim">{t("memory.empty")}</p>
      )}
      {memories.length > 0 && (
        <button
          className="mt-3 rounded-full bg-surface px-6 py-3 font-semibold text-danger"
          onClick={() => void clearMemory(store)}
        >
          {t("memory.clear")}
        </button>
      )}
    </>
  );
}

function Notes({ docs, day }: { docs: Doc<Data>[]; day: string }) {
  const [text, setText] = useState("");
  const [span, setSpan] = useState<(typeof spans)[number]>("always");
  const add = () => {
    const until = untilOf(span, day);
    void store.put({ kind: "note", text: text.trim(), ...(until && { until }) }, `note:${newId()}`);
    setText("");
  };
  return (
    <>
      <h3 className="mt-8 mb-1 text-dim">{t("notes.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("notes.hint")}</p>
      {notesOf(docs).map(({ id, data }) => (
        <div key={id} className="flex items-center gap-2 py-1">
          <div className="min-w-0 flex-1">
            <input
              className={field}
              aria-label={t("notes.title")}
              defaultValue={data.text}
              onBlur={(event) => {
                const next = event.target.value.trim();
                if (next === data.text) return;
                if (next) void store.put({ ...data, text: next }, id);
                else undo.change({ id, data });
              }}
            />
            {data.until && (
              <p className="mt-1 text-caption text-dim">
                {t(data.until < day ? "notes.ended" : "notes.until", { date: date(data.until) })}
              </p>
            )}
          </div>
          <button
            className="grid size-10 shrink-0 place-items-center text-dim"
            aria-label={t("notes.remove")}
            onClick={() => undo.change({ id, data })}
          >
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
      ))}
      <div className="mt-3 flex flex-col gap-3">
        <input
          className={field}
          aria-label={t("notes.new")}
          placeholder={t("notes.new")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && text.trim() && add()}
        />
        <Segmented options={spans} value={span} label={(s) => t(`notes.${s}`)} onPick={setSpan} />
        <button className={`${secondary} self-start`} disabled={!text.trim()} onClick={add}>
          {t("notes.add")}
        </button>
      </div>
    </>
  );
}

function Wrapped({ docs, today, units }: { docs: Doc<Data>[]; today: string; units: Units }) {
  const w = wrapped(docs, `${today.slice(0, 4)}-01-01`, today);
  if (!w.daysLogged && !w.workouts) return <p className="text-dim">{t("wrapped.empty")}</p>;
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
    <>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-surface p-4">
            <p className="text-title font-semibold select-text">{value}</p>
            <p className="text-caption text-dim">{t(label)}</p>
          </div>
        ))}
      </div>
      {w.topFoods.length > 0 && (
        <>
          <h3 className="mt-8 mb-2 text-dim">{t("wrapped.topFoods")}</h3>
          <ol>
            {w.topFoods.map(({ name, count }, i) => (
              <li key={name} className="flex items-baseline gap-3 border-b border-line py-2">
                <span className="w-5 text-dim">{i + 1}</span>
                <span className="flex-1">{name}</span>
                <span className="text-dim">{count}×</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

function Summary({ today }: { today: string }) {
  const [note, setNote] = useState<{ text: string; failed?: true }>();
  const copy = async (format: "Markdown" | "JSON") => {
    const data = summary(store.docs(), today, new Date(), weatherCache.get());
    try {
      await navigator.clipboard.writeText(
        format === "JSON" ? JSON.stringify(data, null, 2) : summaryMarkdown(data),
      );
      setNote({ text: t("summary.copied") });
    } catch {
      setNote({ text: t("summary.failed"), failed: true });
    }
  };
  return (
    <>
      <h3 className="mt-8 mb-1 text-dim">{t("summary.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("summary.copyHint")}</p>
      <div className="flex flex-wrap gap-3">
        {(["Markdown", "JSON"] as const).map((format) => (
          <button key={format} className={secondary} onClick={() => void copy(format)}>
            {format}
          </button>
        ))}
      </div>
      {note && (
        <p role="status" className={`mt-3 ${note.failed ? "text-danger" : "text-dim"}`}>
          {note.text}
        </p>
      )}
    </>
  );
}

const toggled = <T,>(list: readonly T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

const check = (label: string, checked: boolean, onPress: () => void) => (
  <button
    key={label}
    className="flex w-full items-center gap-3 border-b border-line py-3 text-left"
    aria-pressed={checked}
    onClick={onPress}
  >
    <span className="min-w-0 flex-1 truncate">{label}</span>
    <span className="text-accent">{checked && <Icon d="M5 12l5 5L20 7" />}</span>
  </button>
);

function Export({ docs, today }: { docs: Doc<Data>[]; today: string }) {
  const [picked, setPicked] = useState<readonly ExportGroup[]>(exportGroups);
  const [journalFiles, setJournalFiles] = useState(true);
  const [format, setFormat] = useState<(typeof formats)[number]>("md");
  const [range, setRange] = useState<"all" | "last" | "since">("all");
  const [count, setCount] = useState("30");
  const [period, setPeriod] = useState<(typeof periods)[number]>("days");
  const [phase, setPhase] = useState(profileOf(docs).aim);
  const span = exportRange(docs, today, { range, count: Number(count), period, aim: phase });
  const ready = picked.length > 0 && (range !== "since" || !!span.from);
  const download = async () => {
    const exported = exportOf(store.docs(), picked, span);
    const files =
      format === "json"
        ? await filesFor(
            exported.flatMap((group) => group.docs),
            { journalMedia: journalFiles },
          )
        : {};
    const file = exportFile(exported, format, span, today, t, files);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([file.text], { type: file.mimeType }));
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  };
  return (
    <>
      <h3 className="mb-2 text-dim">{t("export.what")}</h3>
      {check(t("export.allGroups"), picked.length === exportGroups.length, () =>
        setPicked(picked.length === exportGroups.length ? [] : exportGroups),
      )}
      {exportGroups.map((group) =>
        check(t(`export.group.${group}`), picked.includes(group), () =>
          setPicked(toggled(picked, group)),
        ),
      )}
      <h3 className="mt-8 mb-3 text-dim">{t("export.format")}</h3>
      <Segmented
        options={formats}
        value={format}
        label={(f) => t(`export.${f}`)}
        onPick={setFormat}
      />
      <p className="mt-2 text-caption text-dim">{t("export.filesJsonOnly")}</p>
      {picked.includes("journal") && format === "json" && (
        <div className="mt-2">
          {check(t("export.journalFiles"), journalFiles, () => setJournalFiles((v) => !v))}
        </div>
      )}
      <h3 className="mt-8 mb-3 text-dim">{t("export.range")}</h3>
      <Segmented
        options={["all", "last", "since"] as const}
        value={range}
        label={(r) => t(`export.${r}`)}
        onPick={setRange}
      />
      {range === "last" && (
        <div className="mt-3 flex items-center gap-2">
          <input
            inputMode="numeric"
            className={`${field} w-20! shrink-0 text-center`}
            aria-label={t("export.last")}
            value={count}
            onChange={(event) => setCount(event.target.value)}
          />
          <div className="min-w-0 flex-1">
            <Segmented
              options={periods}
              value={period}
              label={(p) => t(`export.${p}`)}
              onPick={setPeriod}
            />
          </div>
        </div>
      )}
      {range === "since" && (
        <div className="mt-3">
          <Segmented
            options={aims}
            value={phase}
            cols={1}
            label={(aim) => {
              const start = phaseStart(docs, aim);
              return `${t(`export.phase.${aim}`)} · ${start ? t("export.phaseFrom", { date: longDate(start) }) : t("export.noPhase")}`;
            }}
            onPick={setPhase}
          />
        </div>
      )}
      <div className="sticky bottom-4 mt-8 flex justify-center">
        <button
          className={`${primary} shadow-lg`}
          disabled={!ready}
          onClick={() => void download()}
        >
          {t("export.share")}
        </button>
      </div>
    </>
  );
}

const crashKey = "trackio.crash";
const device = () => `web · ${navigator.userAgent}`;
const saveCrash = (error: unknown) => {
  try {
    localStorage.setItem(crashKey, crashText(error));
  } catch {}
};
window.addEventListener("error", (event) => saveCrash(event.error ?? event.message));
const savedCrash = () => {
  try {
    return localStorage.getItem(crashKey) ?? undefined;
  } catch {
    return undefined;
  }
};

function CrashReport({ crash, onDone }: { crash: string; onDone: () => void }) {
  return (
    <Sheet title={t("crash.title")} onClose={onDone}>
      <p className="text-dim">{t("crash.hint")}</p>
      <pre className="mt-4 max-h-60 overflow-auto rounded-2xl bg-surface p-3 text-caption whitespace-pre-wrap select-text">
        {crash}
      </pre>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          className={primary}
          href={issueUrl({ description: "", crash, device: device() })}
          target="_blank"
          rel="noreferrer"
          onClick={onDone}
        >
          {t("crash.report")}
        </a>
        <button className={secondary} onClick={onDone}>
          {t("crash.dismiss")}
        </button>
      </div>
    </Sheet>
  );
}

function BugReport() {
  const [text, setText] = useState("");
  return (
    <>
      <h3 className="mt-8 mb-1 text-dim">{t("bug.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("bug.hint")}</p>
      <textarea
        className={`${field} min-h-24 w-full`}
        aria-label={t("bug.title")}
        placeholder={t("bug.placeholder")}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <a
        className={`mt-3 inline-flex ${secondary} ${text.trim() ? "" : "pointer-events-none opacity-50"}`}
        aria-disabled={!text.trim()}
        href={issueUrl({ description: text, device: device() })}
        target="_blank"
        rel="noreferrer"
      >
        {t("bug.open")}
      </a>
    </>
  );
}

const trackerSourceName = (source: HealthSource) =>
  source === "apple_health"
    ? t("healthImport.apple")
    : source === "health_connect"
      ? t("healthImport.android")
      : source[0]!.toUpperCase() + source.slice(1);

function TrackerSettings({ docs, settings }: { docs: Doc<Data>[]; settings: Settings }) {
  const conn = settings.tracker;
  const disconnect = (removeData: boolean) => {
    if (removeData && conn) {
      const { healthUpdates, workoutRemovals } = removeImportedHealthData(docs, conn.source);
      for (const item of healthUpdates) void store.put(item.data, item.id);
      for (const id of workoutRemovals) void store.remove({ id });
    }
    const { tracker: _drop, ...rest } = settings;
    void store.put(rest, settingsId);
  };
  return (
    <section className="mt-8">
      <h3 className="mb-1 text-dim">{t("tracker.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("tracker.hint")}</p>
      {conn ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-line p-4">
          <p className="font-semibold">
            {t("tracker.connected", { source: trackerSourceName(conn.source) })}
          </p>
          {conn.lastSyncAt && (
            <p className="text-caption text-dim">
              {t("tracker.lastSync", { time: stamp.format(conn.lastSyncAt) })}
            </p>
          )}
          <p className="text-caption text-dim">
            {t("tracker.reads", { metrics: conn.metrics.join(", ") })}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => disconnect(false)}>
              {t("tracker.disconnect")}
            </button>
            <button
              type="button"
              className="rounded-full bg-surface px-4 py-2 text-caption font-semibold text-danger"
              onClick={() => disconnect(true)}
            >
              {t("tracker.disconnectRemove")}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-caption text-dim">{t("tracker.none")}</p>
      )}
    </section>
  );
}

function Backup({ onExport }: { onExport: () => void }) {
  const [note, setNote] = useState<{ text: string; failed?: true }>();
  const upload = async (file: File) => {
    try {
      const text = await file.text();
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
        await Promise.all(
          Object.entries(files).map(([id, dataUrl]) => photoStore.put(id, dataUrl)),
        );
        setNote({ text: t("data.imported", { count }) });
      }
    } catch {
      setNote({ text: t("data.invalid"), failed: true });
    }
  };

  return (
    <>
      <h3 className="mt-8 mb-1 text-dim">{t("data.title")}</h3>
      <p className="mb-3 text-caption text-dim">{t("data.hint")}</p>
      <div className="flex flex-wrap gap-3">
        <button className={secondary} onClick={onExport}>
          {t("data.export")}
        </button>
        <button
          className={secondary}
          onClick={async () => {
            const blob = new Blob([toJson(store.all(), await filesFor(store.docs()))], {
              type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `trackio-backup-${dayOf(new Date())}.json`;
            link.click();
            URL.revokeObjectURL(url);
          }}
        >
          {t("data.fullBackup")}
        </button>
        <label className={`${secondary} relative cursor-pointer has-focus-visible:outline-2`}>
          {t("data.import")}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
      </div>
      {note && (
        <p role="status" className={`mt-3 ${note.failed ? "text-danger" : "text-dim"}`}>
          {note.text}
        </p>
      )}
    </>
  );
}

function Account({ account, today }: { account: NonNullable<typeof configured>; today: string }) {
  const state = useSyncExternalStore(account.subscribe, account.state);
  const activeServer = account.server();
  const [serverDraft, setServerDraft] = useState(activeServer ?? "");
  const [passphrase, setPassphrase] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetting, setResetting] = useState(() =>
    new URLSearchParams(location.search).has("token"),
  );
  const [resetCode, setResetCode] = useState(
    () => new URLSearchParams(location.search).get("token") ?? "",
  );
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
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
    const refresh = () => {
      if (done) return;
      void account.emailVerified().then((ok) => {
        if (!active || ok === undefined) return;
        setVerifiedFor({ email: emailNow, ok });
        if (ok) stop();
      });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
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

  return (
    <section className="mb-8">
      <h3 className="mb-3 text-dim">{t("account.title")}</h3>
      <div className="mb-4 flex flex-col gap-2">
        <p className="text-caption text-dim">
          {t("account.server")}:{" "}
          <span className="text-ink break-all">{activeServer ?? t("account.serverNone")}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="url"
            className={`${field} min-w-52 flex-1`}
            aria-label={t("account.server")}
            placeholder={t("account.serverPlaceholder")}
            value={serverDraft}
            onChange={(event) => setServerDraft(event.target.value)}
          />
          <button
            type="button"
            className={secondary}
            disabled={busy || !serverDraft.trim()}
            onClick={act(async () => {
              try {
                await account.setServer(serverDraft);
                setServerDraft(account.server() ?? "");
              } catch {
                setFailed("account.serverInvalid");
              }
            })}
          >
            {t("account.serverSave")}
          </button>
          {account.defaultServer && activeServer !== account.defaultServer && (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={act(async () => {
                await account.setServer(null);
                setServerDraft(account.server() ?? "");
              })}
            >
              {t("account.serverReset")}
            </button>
          )}
          {activeServer && (
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={act(async () => {
                await account.setServer("");
                setServerDraft("");
              })}
            >
              {t("account.serverLeave")}
            </button>
          )}
        </div>
      </div>
      {state.session ? (
        <div className="flex flex-col gap-3">
          <p>
            <span className="font-semibold break-all">{state.session.email}</span>
            {verified === true && (
              <span className="block text-caption text-dim">{t("account.verified")}</span>
            )}
            {state.syncedAt && (
              <span className="block text-dim">
                {t("account.synced", {
                  time: (dayOf(new Date(state.syncedAt)) === today ? clock : stamp).format(
                    state.syncedAt,
                  ),
                })}
              </span>
            )}
          </p>
          {verified === false && (
            <div className="flex flex-col gap-2 rounded-2xl border border-line p-3">
              <p className="text-caption text-dim">{t("account.unverified")}</p>
              <button
                type="button"
                className={`${secondary} self-start`}
                disabled={busy}
                onClick={act(async () => {
                  await account.sendVerificationEmail(state.session?.email, location.origin);
                  setNotice("account.verifySent");
                })}
              >
                {t("account.resendVerify")}
              </button>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <h4 className="text-caption text-dim">{t("vault.title")}</h4>
            {account.encrypted() ? (
              <>
                <p className="text-dim">{t("vault.on")}</p>
                <button
                  className={`${secondary} self-start`}
                  disabled={busy}
                  onClick={act(account.lock)}
                >
                  {t("vault.lock")}
                </button>
              </>
            ) : (
              <>
                <p className="text-caption text-dim">{t("vault.hint")}</p>
                <input
                  type="password"
                  className={field}
                  aria-label={t("vault.passphrase")}
                  placeholder={t("vault.passphrase")}
                  autoComplete="new-password"
                  value={passphrase}
                  onChange={(event) => setPassphrase(event.target.value)}
                />
                <button
                  className={`${secondary} self-start`}
                  disabled={busy || passphrase.length < 8}
                  onClick={act(async () => {
                    await account.unlock(passphrase);
                    setPassphrase("");
                  })}
                >
                  {t("vault.unlock")}
                </button>
              </>
            )}
          </div>
          {deleting ? (
            <>
              <p className="text-dim">{t("account.deleteConfirm")}</p>
              <input
                type="password"
                className={field}
                aria-label={t("account.password")}
                placeholder={t("account.password")}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <div className="flex flex-wrap gap-3">
                <button
                  className="rounded-full bg-danger px-6 py-3 font-semibold text-white disabled:opacity-50"
                  disabled={busy || !password}
                  onClick={act(() => account.deleteAccount(password))}
                >
                  {t("account.delete")}
                </button>
                <button className={secondary} disabled={busy} onClick={() => setDeleting(false)}>
                  {t("cancel")}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button className={secondary} disabled={busy} onClick={act(account.logOut)}>
                {t("account.logOut")}
              </button>
              <button
                className="rounded-full bg-surface px-6 py-3 font-semibold text-danger disabled:opacity-50"
                disabled={busy}
                onClick={() => setDeleting(true)}
              >
                {t("account.delete")}
              </button>
            </div>
          )}
        </div>
      ) : activeServer ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void act(() => account.logIn(email, password))();
          }}
        >
          <p className="text-dim">{t("account.intro")}</p>
          <input
            type="email"
            className={field}
            aria-label={t("account.email")}
            placeholder={t("account.email")}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <input
            type="password"
            className={field}
            aria-label={t("account.password")}
            placeholder={t("account.password")}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p className="text-caption text-dim">{t("account.rules")}</p>
          <div className="flex flex-wrap gap-3">
            <button className={primary} disabled={busy}>
              {t("account.logIn")}
            </button>
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={act(() => account.signUp(email, password))}
            >
              {t("account.signUp")}
            </button>
            <button
              type="button"
              className="self-center text-caption text-dim underline"
              onClick={() => {
                setResetting(!resetting);
                setNotice(undefined);
              }}
            >
              {t("account.forgot")}
            </button>
          </div>
          {resetting && (
            <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-line p-4">
              <button
                type="button"
                className={`${secondary} self-start`}
                disabled={busy || !email.trim()}
                onClick={act(async () => {
                  await account.requestPasswordReset(email, location.origin);
                  setNotice("account.resetSent");
                })}
              >
                {t("account.resetSend")}
              </button>
              <input
                type="text"
                className={field}
                aria-label={t("account.resetCode")}
                placeholder={t("account.resetCode")}
                value={resetCode}
                onChange={(event) => setResetCode(event.target.value)}
              />
              <input
                type="password"
                className={field}
                aria-label={t("account.newPassword")}
                placeholder={t("account.newPassword")}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <button
                type="button"
                className={`${primary} self-start`}
                disabled={busy || !resetCode.trim() || newPassword.length < 8}
                onClick={act(async () => {
                  await account.resetPassword(resetCode, newPassword);
                  setResetCode("");
                  setNewPassword("");
                  setResetting(false);
                  setNotice("account.resetDone");
                })}
              >
                {t("account.resetSubmit")}
              </button>
            </div>
          )}
        </form>
      ) : null}
      {notice && <p className="mt-3 text-caption text-dim">{t(notice)}</p>}
      {error && (
        <div className="mt-3">
          <ServiceWarning text={t(error)} />
        </div>
      )}
    </section>
  );
}

function UndoBar() {
  const pending = useSyncExternalStore(undo.subscribe, undo.pending);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-20 mx-auto max-w-sm wide:bottom-6"
    >
      {pending > 0 && (
        <p className="pointer-events-auto flex items-center justify-between gap-4 rounded-full bg-ink py-1.5 pr-1.5 pl-5 text-bg shadow-lg">
          {t(undo.label())}
          <button className="rounded-full px-4 py-2 font-semibold" onClick={undo.undo}>
            {t("undo.undo")}
          </button>
        </p>
      )}
    </div>
  );
}

function Sheet({
  title,
  back,
  side = "right",
  autosave,
  onBack,
  onClose,
  children,
}: {
  title: string;
  autosave?: boolean;
  back?: string | undefined;
  side?: "left" | "right";
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => document.activeElement);
  const [expanded, setExpanded] = useState(false);
  const dragY = useRef<number | null>(null);
  const dragged = useRef(false);

  const onGrabDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragY.current = event.clientY;
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onGrabMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragY.current === null) return;
    const dy = event.clientY - dragY.current;
    if (Math.abs(dy) > 10) dragged.current = true;
    if (dy < -40 && !expanded) {
      setExpanded(true);
      dragY.current = null;
    } else if (dy > 40 && expanded) {
      setExpanded(false);
      dragY.current = null;
    } else if (dy > 90 && !expanded) {
      dragY.current = null;
      onClose();
    }
  };
  const onGrabUp = () => {
    dragY.current = null;
  };

  useEffect(() => {
    const blocked: HTMLElement[] = [];
    if (narrow.matches)
      for (
        let node: HTMLElement | null = ref.current;
        node && node !== document.body;
        node = node.parentElement
      )
        for (const sibling of node.parentElement?.children ?? [])
          if (
            sibling !== node &&
            sibling instanceof HTMLElement &&
            !sibling.inert &&
            sibling.role !== "status"
          ) {
            sibling.inert = true;
            blocked.push(sibling);
          }
    const section = ref.current?.querySelector("section");
    if (!section?.contains(document.activeElement)) section?.focus();
    return () => {
      for (const element of blocked) element.inert = false;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [opener]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="backdrop fixed inset-0 z-10 flex items-end bg-black/30 wide:pointer-events-none wide:absolute wide:grid wide:grid-cols-(--split) wide:bg-transparent"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal={narrow.matches}
        aria-label={title}
        tabIndex={-1}
        className={`sheet ${side === "left" ? "wide:col-start-1" : "pane wide:col-start-2"} relative mx-auto w-full max-w-xl overflow-auto bg-bg p-6 pb-12 transition-[height,max-height,border-radius] duration-200 wide:pointer-events-auto wide:row-start-1 wide:mx-0 wide:h-full wide:max-h-none wide:max-w-none wide:rounded-none wide:p-16 ${back ? "narrow:h-dvh narrow:max-h-none narrow:rounded-none narrow:px-4" : expanded ? "narrow:h-dvh narrow:max-h-none narrow:rounded-none" : "max-h-[60dvh] rounded-t-3xl"}`}
        onClick={(event) => event.stopPropagation()}
      >
        {!back && (
          <button
            type="button"
            aria-label={title}
            aria-expanded={expanded}
            onPointerDown={onGrabDown}
            onPointerMove={onGrabMove}
            onPointerUp={onGrabUp}
            onPointerCancel={onGrabUp}
            onClick={() => {
              if (!dragged.current) setExpanded((v) => !v);
            }}
            className="-mt-3 mb-2 flex h-7 w-full touch-none items-center justify-center wide:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-line" />
          </button>
        )}
        {back && (
          <button
            className={`-ml-1 mb-4 flex max-w-full items-center text-accent ${onBack ? "" : "wide:hidden"}`}
            onClick={onBack ?? onClose}
          >
            <Icon d="M15 5l-7 7 7 7" />
            <span className="truncate">{back}</span>
          </button>
        )}
        <header className="mb-6 flex items-center justify-between gap-4">
          <h2
            className={`line-clamp-2 min-w-0 font-semibold break-words ${back ? "text-number font-bold tracking-[-0.02em]" : "text-heading"}`}
          >
            {title}
          </h2>
          <button
            className={`grid size-10 shrink-0 place-items-center rounded-full bg-surface text-dim ${back && !onBack ? "narrow:hidden" : ""}`}
            aria-label={t("close")}
            onClick={onClose}
          >
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </header>
        {autosave && <p className="-mt-4 mb-6 text-caption text-dim">{t("autosave")}</p>}
        {children}
      </section>
    </div>
  );
}

const weatherTried = new Set<string>();

const dataUrlOf = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () =>
      resolve(typeof reader.result === "string" ? reader.result : ""),
    );
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });

const filesFor = async (docs: Doc<Data>[], options?: { journalMedia?: boolean }): Promise<Files> =>
  Object.fromEntries(
    (
      await Promise.all(
        localFiles(docs, options).map(async ({ id }) => [id, await photoStore.get(id)] as const),
      )
    ).flatMap(([id, dataUrl]) => (dataUrl ? [[id, dataUrl]] : [])),
  );

const forgetFileLater = (id: string) =>
  setTimeout(() => {
    if (!localFiles(store.docs()).some((file) => file.id === id)) void photoStore.remove(id);
  }, 6000);

function JournalMedia({ docs, day }: { docs: Doc<Data>[]; day: string }) {
  const entry = journalOn(docs, day);
  const media = entry?.data.media ?? [];
  const ids = media.map(({ id }) => id).join(",");
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const [note, setNote] = useState<string>();
  const [recording, setRecording] = useState<MediaRecorder>();
  useEffect(() => {
    let active = true;
    void Promise.all(
      (ids ? ids.split(",") : []).map(
        async (id) => [id, (await photoStore.get(id)) ?? null] as const,
      ),
    ).then((rows) => active && setUrls(Object.fromEntries(rows)));
    return () => {
      active = false;
    };
  }, [ids]);
  const addMedia = async (blob: Blob, seconds?: number) => {
    const kind = mediaKindOf(blob.type);
    if (!kind) return;
    if (blob.size > maxMediaBytes) {
      setNote(t("journal.mediaTooBig"));
      return;
    }
    const dataUrl = kind === "image" ? await compressPhoto(blob) : await dataUrlOf(blob);
    const id = `media:${newId()}`;
    await photoStore.put(id, dataUrl);
    setUrls((old) => ({ ...old, [id]: dataUrl }));
    const mime = kind === "image" ? "image/jpeg" : (blob.type.split(";")[0] ?? blob.type);
    await store.put(
      withMedia(journalOn(store.docs(), day)?.data, day, {
        id,
        kind,
        mime,
        at: Date.now(),
        ...(seconds !== undefined && { seconds }),
      }),
      journalId(day),
    );
  };
  const record = async () => {
    setNote(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const started = Date.now();
      recorder.addEventListener("dataavailable", (event) => chunks.push(event.data));
      recorder.addEventListener("stop", () => {
        for (const track of stream.getTracks()) track.stop();
        setRecording(undefined);
        void addMedia(
          new Blob(chunks, { type: recorder.mimeType.split(";")[0] ?? "" }),
          Math.round((Date.now() - started) / 1000),
        );
      });
      recorder.start();
      setRecording(recorder);
    } catch {
      setNote(t("journal.micDenied"));
    }
  };
  const remove = (id: string) => {
    if (!entry) return;
    undo.change(entry, withoutMedia(entry.data, id));
    forgetFileLater(id);
  };
  return (
    <section className="mt-6">
      {media.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-2">
          {media.map(({ id, kind, seconds, at }) => {
            const url = urls[id];
            return (
              <li key={id} className={`relative ${kind === "image" ? "" : "col-span-2"}`}>
                {url === null ? (
                  <p className="rounded-xl bg-surface p-3 text-caption text-dim">
                    {t("journal.mediaMissing")}
                  </p>
                ) : !url ? (
                  <div className="aspect-square rounded-xl bg-surface" />
                ) : kind === "image" ? (
                  <button
                    type="button"
                    className="block w-full"
                    aria-label={t("photos.view")}
                    onClick={() =>
                      openImageViewer({
                        uri: url,
                        title: t("journal.title"),
                        meta: [longDate(day), formatTime(at)].filter(Boolean).join(" · "),
                      })
                    }
                  >
                    <img
                      src={url}
                      alt=""
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                  </button>
                ) : kind === "video" ? (
                  <video src={url} controls playsInline className="w-full rounded-xl bg-black" />
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-surface p-2 pr-12">
                    <audio src={url} controls className="h-10 min-w-0 flex-1" />
                    {seconds !== undefined && (
                      <span className="shrink-0 text-caption text-dim tabular-nums">
                        {formatClock(seconds)}
                      </span>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  aria-label={t("journal.removeMedia")}
                  className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-bg/80 text-ink"
                  onClick={() => remove(id)}
                >
                  <Icon d="M6 6l12 12M18 6 6 18" size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={`${chip(false)} relative cursor-pointer has-focus-visible:outline-2`}>
          + {t("journal.addMedia")}
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            className="sr-only"
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              setNote(undefined);
              void files.reduce((done, file) => done.then(() => addMedia(file)), Promise.resolve());
            }}
          />
        </label>
        {recording ? (
          <button className={chip(true)} onClick={() => recording.stop()}>
            ■ {t("journal.stop")}
          </button>
        ) : (
          <button className={chip(false)} onClick={() => void record()}>
            + {t("journal.record")}
          </button>
        )}
      </div>
      <p className="mt-2 text-caption text-dim">{note ?? t("journal.mediaLocal")}</p>
    </section>
  );
}
const pencilIcon = "M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4Z";

const fullDate = dayFormat(language, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function JournalCard({
  docs,
  day,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  onOpen: () => void;
}) {
  const entry = journalOn(docs, day);
  const { opening, moments } = dayStory(t, language, docs, day);
  const mediaCount = entry?.data.media?.length ?? 0;
  const text = entry?.data.text?.trim();
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <button className="flex w-full items-center justify-between gap-2 text-left" onClick={onOpen}>
        <span className="inline-flex items-center gap-2 text-caption font-semibold text-accent">
          <i className="size-2 rounded-full bg-accent" />
          {t("journal.title")}
        </span>
        <span className="inline-flex items-center gap-1 text-caption font-medium text-dim">
          {t("journal.openEntry")}
          <Icon d="M9 6l6 6-6 6" size={14} />
        </span>
      </button>
      <button className="mt-2 block w-full text-left" onClick={onOpen}>
        <p className="text-title font-semibold text-ink">{entry?.data.intro ?? opening}</p>
        <p className="mt-1 line-clamp-2 text-body text-dim">{text || t("journal.write")}</p>
      </button>
      <div className="mt-3">
        <Segmented
          options={moods}
          value={entry?.data.mood}
          label={(mood) => moodFaces[mood]}
          cols={moods.length}
          name={t("journal.mood")}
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
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          className="min-h-9 rounded-full bg-accent px-3.5 text-caption font-semibold text-white"
          onClick={onOpen}
        >
          {t(text ? "journal.openEntry" : "journal.write")}
        </button>
        {mediaCount > 0 && (
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-bg px-3 text-caption font-medium text-ink"
            onClick={onOpen}
          >
            <Icon d={cameraIcon} size={14} />
            <span>{mediaCount}</span>
          </button>
        )}
        {moments.length > 0 && (
          <span className="ml-auto text-caption text-dim">
            {t("journal.momentsCount", { count: moments.length })}
          </span>
        )}
      </div>
    </div>
  );
}

function Journal({
  docs,
  day,
  today,
  setDay,
  onOpen,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  setDay: (day: string) => void;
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
  if (picking)
    return (
      <Calendar
        docs={docs}
        day={day}
        today={today}
        onPick={(d) => {
          setDay(d);
          setPicking(false);
        }}
      />
    );
  const round = "grid size-11 shrink-0 place-items-center rounded-full bg-surface";
  const heading = "mt-8 mb-3 text-dim";
  return (
    <>
      <div className="flex items-center justify-end gap-2">
        {([-1, 1] as const).map((by) => (
          <button
            key={by}
            className={round}
            aria-label={t(by < 0 ? "day.previous" : "day.next")}
            onClick={() => setDay(shiftDay(day, by))}
          >
            <Icon d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </button>
        ))}
      </div>
      <button
        className="mt-4 flex min-h-11 max-w-full items-center gap-2 text-left text-dim"
        aria-label={`${fullDate(day)}, ${t("day.calendar")}`}
        onClick={() => setPicking(true)}
      >
        <span className="truncate">{fullDate(day)}</span>
        <Icon d={calendarIcon} />
      </button>
      {editing ? (
        <>
          <textarea
            key={day}
            className={`${field} mt-2 min-h-24 text-title text-ink`}
            aria-label={t("journal.introEdit")}
            defaultValue={entry?.data.intro ?? opening}
            onChange={(event) =>
              put({ intro: event.target.value.trim() ? event.target.value : undefined })
            }
          />
          <div className="mt-2 flex gap-2">
            <button
              className={chip(false)}
              onClick={() => {
                put({ intro: undefined });
                setEditing(false);
              }}
            >
              {t("journal.introAuto")}
            </button>
            <button className={chip(true)} onClick={() => setEditing(false)}>
              {t("journal.introDone")}
            </button>
          </div>
        </>
      ) : (
        <button
          className="mt-1 block text-left text-title"
          aria-label={`${entry?.data.intro ?? opening}, ${t("journal.introEdit")}`}
          onClick={() => setEditing(true)}
        >
          {entry?.data.intro ?? opening}{" "}
          <span className="inline-block align-middle text-dim">
            <Icon d={pencilIcon} size={16} />
          </span>
        </button>
      )}
      {!profileOf(docs).birthday && (
        <button className="mt-2 text-left text-accent" onClick={() => onOpen("profile")}>
          {t("journal.birthday")}
        </button>
      )}
      <h3 className={heading}>{t("journal.mood")}</h3>
      <Segmented
        options={moods}
        value={entry?.data.mood}
        label={(mood) => moodFaces[mood]}
        cols={moods.length}
        name={t("journal.mood")}
        onPick={(mood) => put({ mood: mood === entry?.data.mood ? undefined : mood })}
      />
      <textarea
        key={day}
        className={`${field} mt-3 min-h-32 text-body text-ink`}
        aria-label={t("journal.text")}
        placeholder={t("journal.text")}
        defaultValue={entry?.data.text}
        onChange={(event) => put({ text: event.target.value || undefined })}
      />
      {edited && (
        <p className="mt-2 text-caption text-dim">
          {t("journal.edited", { date: longDate(dayOf(new Date(edited))) })}
        </p>
      )}
      <JournalMedia docs={docs} day={day} />
      {!moments.length && !meals.length && !facts.length && (
        <p className="mt-8 text-dim">{t("journal.empty")}</p>
      )}
      {moments.length > 0 && (
        <>
          <h3 className={heading}>{t("journal.moments")}</h3>
          <ol>
            {moments.map(({ time, text, detail, panel }) => (
              <li key={`${time}:${text}`}>
                <button
                  className="flex w-full items-baseline gap-3 py-2 text-left disabled:cursor-default"
                  disabled={!panel}
                  onClick={() => panel && onOpen(panel)}
                >
                  <span className="w-12 shrink-0 text-caption text-dim tabular-nums">
                    {time && hhmm(time)}
                  </span>
                  <span className="min-w-0 flex-1">
                    {text}
                    {detail && <span className="block text-caption text-dim">{detail}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      {meals.length > 0 && (
        <>
          <h3 className={heading}>{t("journal.eaten")}</h3>
          {meals.map(({ text, detail, panel }) => (
            <button
              key={text}
              className="block w-full py-2 text-left"
              onClick={() => onOpen(panel)}
            >
              {text}
              <span className="block text-caption text-dim">{detail}</span>
            </button>
          ))}
        </>
      )}
      {facts.length > 0 && (
        <>
          <h3 className={heading}>{t("journal.also")}</h3>
          <div className="flex flex-wrap gap-2">
            {facts.map(({ text, panel }) => (
              <button key={text} className={chip(false)} onClick={() => panel && onOpen(panel)}>
                {text}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Calendar({
  docs,
  day,
  today,
  onPick,
}: {
  docs: Doc<Data>[];
  day: string;
  today: string;
  onPick: (day: string) => void;
}) {
  const [month, setMonth] = useState(shiftMonth(day, 0));
  const [pickingYear, setPickingYear] = useState(false);
  const [pickedYear, setPickedYear] = useState(() => Number(month.slice(0, 4)));
  const grid = monthGrid(month);
  const shortMonth = dayFormat(language, { month: "short" });
  const toggleYearPicker = () => {
    setPickedYear(Number(month.slice(0, 4)));
    setPickingYear((v) => !v);
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <button
          className="grid size-10 place-items-center rounded-full bg-surface text-dim"
          aria-label={t("month.previous")}
          onClick={() =>
            pickingYear ? setPickedYear((y) => y - 1) : setMonth(shiftMonth(month, -1))
          }
        >
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <button
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-4 font-semibold text-ink"
          aria-expanded={pickingYear}
          onClick={toggleYearPicker}
        >
          <span>{pickingYear ? pickedYear : monthName(month)}</span>
          <Icon d={pickingYear ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} size={14} />
        </button>
        <button
          className="grid size-10 place-items-center rounded-full bg-surface text-dim"
          aria-label={t("month.next")}
          onClick={() =>
            pickingYear ? setPickedYear((y) => y + 1) : setMonth(shiftMonth(month, 1))
          }
        >
          <Icon d="M9 5l7 7-7 7" />
        </button>
      </div>
      {pickingYear ? (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 12 }, (_, m) => {
            const target = `${pickedYear}-${String(m + 1).padStart(2, "0")}-01`;
            const active = target.slice(0, 7) === month.slice(0, 7);
            return (
              <button
                key={target}
                className={`min-h-11 rounded-2xl px-3 py-2 font-medium ${
                  active ? "bg-accent text-white" : "bg-surface text-ink"
                }`}
                onClick={() => {
                  setMonth(target);
                  setPickingYear(false);
                }}
              >
                {shortMonth(target)}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 text-center">
          {grid.slice(0, 7).map((d) => (
            <span key={d} className="text-caption text-dim">
              {short(d)}
            </span>
          ))}
          {kcalOn(docs, grid).map(({ day: d, kcal, goal }) => (
            <button
              key={d}
              className={`flex flex-col items-center gap-1 py-1 disabled:opacity-30 ${d.slice(0, 7) === month.slice(0, 7) ? "" : "text-dim opacity-50"}`}
              aria-current={d === day ? "date" : undefined}
              onClick={() => onPick(d)}
            >
              <Ring size={40} stroke={3} value={kcal / goal}>
                <span
                  className={`grid size-7 place-items-center rounded-full ${d === day ? "bg-accent font-semibold text-white" : ""}`}
                >
                  {Number(d.slice(8))}
                </span>
              </Ring>
              <Today on={d === today} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Ring({
  size,
  stroke,
  value,
  children,
}: {
  size: number;
  stroke: number;
  value: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gradient = useId().replace(/\W/g, "");
  const arcs: [string, number][] = [
    [`url(#${gradient})`, Math.min(value, 1)],
    ["var(--danger)", Math.min(Math.max(value - 1, 0), 1)],
  ];
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 size-full -rotate-90">
        <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent-soft)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        {arcs.map(([color, share]) => (
          <circle
            key={color}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            className="ring"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${share * c} ${c}`}
            opacity={share > 0 ? 1 : 0}
          />
        ))}
      </svg>
      {children && (
        <div className="relative flex flex-col items-center text-center">{children}</div>
      )}
    </div>
  );
}

const Today = ({ on }: { on: boolean }) => (
  <i className={`size-1 rounded-full ${on ? "bg-accent" : ""}`} />
);

const Bar = ({ value, color }: { value: number; color: string }) => (
  <div className="relative h-2 rounded-sm bg-line">
    <div
      className="grow h-full rounded-sm"
      style={{ width: `${Math.min(value, 1) * 100}%`, background: color }}
    />
    <div
      className="grow absolute inset-y-0 left-0 rounded-sm bg-danger"
      style={{ width: `${Math.min(Math.max(value - 1, 0), 1) * 100}%` }}
    />
  </div>
);

const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg
    style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

createRoot(document.getElementById("root")!, {
  onUncaughtError: (error) => {
    saveCrash(error);
    console.error(error);
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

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
  children,
}: {
  people: Friend[];
  caption?: string | undefined;
  details?: Record<string, string>;
  open?: string | null;
  onOpen?: (friend: Friend) => void;
  below?: ReactNode;
  children?: (friend: Friend) => ReactNode;
}) {
  return (
    <ul className="flex flex-col">
      {people.map((friend) => (
        <li key={friend.id} className="border-b border-line py-2">
          <div className="flex min-h-11 items-center gap-3">
            {onOpen ? (
              <button
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left font-semibold"
                aria-expanded={open === undefined ? undefined : open === friend.id}
                onClick={() => onOpen(friend)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{friend.name}</span>
                  {details?.[friend.id] && (
                    <span className="truncate text-caption font-normal text-dim">
                      {details[friend.id]}
                    </span>
                  )}
                </span>
                <span className="ml-auto text-dim">
                  <Icon d={open === friend.id ? "M6 15l6-6 6 6" : "M9 6l6 6-6 6"} size={16} />
                </span>
              </button>
            ) : (
              <span className="min-w-0 flex-1 truncate font-semibold">{friend.name}</span>
            )}
            {caption && <span className="text-caption text-dim">{caption}</span>}
            {children?.(friend)}
          </div>
          {open === friend.id && below}
        </li>
      ))}
    </ul>
  );
}

function ShareChips({
  value,
  same,
  encrypted,
  onPick,
  onSame,
}: {
  value: Category[];
  same?: boolean;
  encrypted: boolean;
  onPick: (value: Category[]) => void;
  onSame?: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {onSame && (
        <button type="button" className={chip(!!same)} aria-pressed={same} onClick={onSame}>
          {t("share.default")}
        </button>
      )}
      {shareable.map((category) => {
        const locked = isEncryptedCategory(category) && !encrypted;
        return (
          <button
            key={category}
            type="button"
            className={`${chip(value.includes(category))} disabled:opacity-45`}
            aria-pressed={value.includes(category)}
            disabled={locked}
            onClick={() => onPick(toggleShare(value, category))}
          >
            {t(`share.${category}`)}
          </button>
        );
      })}
    </div>
  );
}

function FriendDayView({
  account,
  friend,
  today,
  start,
  units,
}: {
  account: NonNullable<typeof configured>;
  friend: Friend;
  today: string;
  start: string;
  units: Units;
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
  const empty = <p className="text-dim">{t("share.empty")}</p>;
  const encryptedFallback = !unlocked ? (
    <p className="text-dim">{t("share.unlockToView")}</p>
  ) : !hasOwnerKey ? (
    <p className="text-dim">{t("share.waitingKey", { name: friend.name })}</p>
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
          view.foods.length > 0 ? (
            <ul>
              {view.foods.map((food) => (
                <li key={food.id} className="flex gap-3">
                  <span className="min-w-0 flex-1 truncate">{food.name}</span>
                  <span className="text-dim tabular-nums">
                    {unitText(language, units, "energy", food.kcal)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            empty
          ),
        water: view.water ? <p>{unitText(language, units, "volume", view.water)}</p> : empty,
        weight:
          view.weight === undefined ? (
            empty
          ) : (
            <p>{unitText(language, units, "weight", view.weight)}</p>
          ),
        supplements: view.supplements.length > 0 ? <p>{view.supplements.join(", ")}</p> : empty,
        workouts:
          view.workouts.length > 0 ? (
            <ul>
              {view.workouts.map((workout) => (
                <li key={workout.id}>{t("share.minutes", workout)}</li>
              ))}
            </ul>
          ) : (
            empty
          ),
        alcohol: view.drinks ? <p>{t("share.drinks", { drinks: decimal(view.drinks) })}</p> : empty,
        health:
          encryptedFallback ?? (healthParts.length > 0 ? <p>{healthParts.join(" · ")}</p> : empty),
        habits:
          encryptedFallback ??
          (view.habits.length > 0 ? (
            <ul>
              {view.habits.map((habit) => (
                <li key={habit.id}>
                  {habit.count > 1 ? `${habit.name} (${habit.count}×)` : habit.name}
                </li>
              ))}
            </ul>
          ) : (
            empty
          )),
        digestion:
          encryptedFallback ??
          (view.bowels.length > 0 ? (
            <ul>
              {view.bowels.map((bowel) => (
                <li key={bowel.id}>
                  {[
                    bowel.time,
                    t(`bowel.${bowel.consistency}`),
                    bowel.bristol !== undefined && t("bowel.bristolType", { type: bowel.bristol }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </li>
              ))}
            </ul>
          ) : (
            empty
          )),
        urine:
          encryptedFallback ??
          (view.urines.length > 0 ? (
            <ul>
              {view.urines.map((urine) => (
                <li key={urine.id}>
                  {[urine.time, t(`urine.${urine.amount}`), t(`urine.${urine.color}`)]
                    .filter(Boolean)
                    .join(" · ")}
                </li>
              ))}
            </ul>
          ) : (
            empty
          )),
        blood:
          encryptedFallback ??
          (view.bloods.length > 0 ? (
            <div className="flex flex-col gap-2">
              {view.bloods.map((blood) => (
                <div key={blood.id}>
                  {blood.lab && <p className="text-caption text-dim">{blood.lab}</p>}
                  <ul>
                    {blood.results.map((result) => (
                      <li key={`${blood.id}-${result.marker}`} className="flex gap-3">
                        <span className="min-w-0 flex-1 truncate">
                          {markerName(language, result.marker)}
                        </span>
                        <span className="text-dim tabular-nums">
                          {result.value !== undefined
                            ? `${result.value.toLocaleString(language)} ${result.unit}`
                            : "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            empty
          )),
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
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <span className="mr-auto text-title text-dim">{date(day)}</span>
        {([-1, 1] as const).map((by) => (
          <button
            key={by}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-dim disabled:opacity-40"
            aria-label={t(by < 0 ? "day.previous" : "day.next")}
            disabled={by > 0 && day >= today}
            onClick={() => setDay((d) => shiftDay(d, by))}
          >
            <Icon d={by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </button>
        ))}
      </div>
      {got?.day === day && got.failed && <p className="text-danger">{t(got.failed)}</p>}
      {view?.shared.length === 0 && (
        <p className="text-dim">{t("share.nothing", { name: friend.name })}</p>
      )}
      {view?.shared.map((category) => (
        <section key={category}>
          <h3 className="mb-1 text-dim">
            {category === "meals" && view.foods.length > 0
              ? `${t("share.meals")} · ${unitText(language, units, "energy", view.kcal)}`
              : t(`share.${category}`)}
          </h3>
          {lines[category]}
        </section>
      ))}
      <FriendNotes key={day} account={account} friend={friend} day={day} />
    </div>
  );
}

function FriendNotes({
  account,
  friend,
  day,
}: {
  account: NonNullable<typeof configured>;
  friend: Friend;
  day: string;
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
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-dim">{t("comment.title")}</h3>
      {notes?.length === 0 && <p className="text-dim">{t("comment.empty")}</p>}
      {notes && notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start gap-2">
              <p className="min-w-0 flex-1 break-words">
                <b>{note.from === friend.id ? friend.name : t("comment.you")}</b>{" "}
                {note.cheer ? t(`cheer.${note.cheer}`) : note.text}
              </p>
              {note.from !== friend.id && (
                <button
                  className="grid size-11 shrink-0 place-items-center rounded-full text-dim"
                  aria-label={t("comment.delete")}
                  onClick={() => void remove(note.id)}
                >
                  <Icon d="M6 6l12 12M18 6L6 18" size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {cheers.map((cheer) => (
          <button
            key={cheer}
            type="button"
            className={chip(false)}
            disabled={busy}
            onClick={() => void send({ cheer })}
          >
            {t(`cheer.${cheer}`)}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) void send({ text });
        }}
      >
        <input
          className={field}
          aria-label={t("comment.placeholder")}
          placeholder={t("comment.placeholder")}
          maxLength={maxNoteLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button className={`${primary} shrink-0`} disabled={busy || !text.trim()}>
          {t("comment.send")}
        </button>
      </form>
      {failed && <p className="text-danger">{t(failed)}</p>}
    </section>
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
  prefill,
  onAdded,
  onOpen,
  onSettings,
}: {
  account: NonNullable<typeof configured>;
  today: string;
  units: Units;
  prefill: string;
  onAdded: () => void;
  onOpen: (friend: Friend, day?: string) => void;
  onSettings: () => void;
}) {
  const { friends, busy, failed, run } = useFriends(account);
  const [text, setText] = useState(prefill);
  const details = useFeed(account, today, units, friends?.friends.length);
  const inbox = useInbox(account);
  const target = friendTarget(text);
  if (!friends) return failed ? <p className="text-danger">{t(failed)}</p> : null;
  if (friends.name === null)
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-dim">{t("friends.needName")}</p>
        <button className={primary} onClick={onSettings}>
          {t("friends.settings")}
        </button>
      </div>
    );
  return (
    <div className="flex flex-col gap-8">
      {inbox.length > 0 && (
        <section>
          <h3 className="mb-1 text-dim">{t("comment.inbox")}</h3>
          <ul className="flex flex-col">
            {inbox.slice(0, 10).map((note) => (
              <li key={note.id} className="border-b border-line">
                <button
                  className="flex min-h-14 w-full flex-col justify-center py-2 text-left"
                  onClick={() => onOpen({ id: note.from, name: note.name }, note.day)}
                >
                  <span className="truncate">
                    {note.cheer ? t(`cheer.${note.cheer}`) : note.text}
                  </span>
                  <span className="text-caption text-dim">
                    {note.name} · {date(note.day)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {friends.incoming.length > 0 && (
        <section>
          <h3 className="mb-1 text-dim">{t("friends.requests")}</h3>
          <FriendRows people={friends.incoming}>
            {({ id }) => (
              <>
                <button
                  className="rounded-full px-3 py-2 font-semibold text-dim disabled:opacity-50"
                  disabled={busy}
                  onClick={() => void run("remove", { id })}
                >
                  {t("friends.decline")}
                </button>
                <button
                  className="rounded-full bg-accent px-4 py-2 font-semibold text-white disabled:opacity-50"
                  disabled={busy}
                  onClick={() => void run("accept", { id })}
                >
                  {t("friends.accept")}
                </button>
              </>
            )}
          </FriendRows>
        </section>
      )}
      <section>
        {friends.friends.length + friends.outgoing.length === 0 ? (
          <p className="text-dim">{t("friends.empty")}</p>
        ) : (
          <>
            <FriendRows people={friends.friends} details={details} onOpen={onOpen} />
            <FriendRows people={friends.outgoing} caption={t("friends.requested")} />
          </>
        )}
      </section>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (target)
            void run("add", target).then((added) => {
              if (!added) return;
              setText("");
              onAdded();
            });
        }}
      >
        <div className="flex gap-2">
          <input
            className={field}
            aria-label={t("friends.add")}
            placeholder={t("friends.add")}
            autoCapitalize="none"
            autoCorrect="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button className={`${primary} shrink-0`} disabled={busy || !target}>
            {t("friends.addButton")}
          </button>
        </div>
        {failed && <p className="text-danger">{t(failed)}</p>}
      </form>
      <button className={`${secondary} self-start`} onClick={onSettings}>
        {t("friends.settings")}
      </button>
    </div>
  );
}

function FriendSettings({
  account,
  docs,
}: {
  account: NonNullable<typeof configured>;
  docs: Doc<Data>[];
}) {
  const { friends, busy, failed, run } = useFriends(account);
  const [name, setName] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  if (!friends) return null;
  const sharing = sharingOf(docs.find((doc) => doc.data.kind === "sharing")?.data);
  const share = (next: Partial<Sharing>) => void store.put({ ...sharing, ...next }, sharingId);
  const shareWith = (id: string, list?: Category[]) => {
    const { [id]: _, ...others } = sharing.friends;
    share({ friends: list ? { ...others, [id]: list } : others });
  };
  const shown = name ?? friends.name ?? "";
  const link = inviteLink(location.origin, friends.invite);
  return (
    <section className="mb-8 flex flex-col gap-3">
      <h3 className="text-dim">{t("friends.title")}</h3>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void run("name", { name: shown.trim().toLowerCase() }).then(
            (saved) => saved && setName(undefined),
          );
        }}
      >
        <label className="text-caption text-dim" htmlFor="friend-name">
          {t("friends.name")}
        </label>
        <div className="flex gap-2">
          <input
            id="friend-name"
            className={field}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            value={shown}
            onChange={(event) => setName(event.target.value)}
          />
          <button
            className={`${secondary} shrink-0`}
            disabled={busy || shown.trim().toLowerCase() === friends.name}
          >
            {t("friends.saveName")}
          </button>
        </div>
        <p className="text-caption text-dim">{t("friends.nameHint")}</p>
        {failed && <p className="text-danger">{t(failed)}</p>}
      </form>
      {friends.name !== null && (
        <div className="flex flex-col gap-2">
          <h4 className="text-caption text-dim">{t("friends.invite")}</h4>
          <p className="rounded-xl bg-surface px-4 py-3 break-all select-all">{link}</p>
          <p className="text-caption text-dim">{t("friends.inviteHint")}</p>
          <div className="flex flex-wrap gap-3">
            <button
              className={secondary}
              onClick={() =>
                void navigator.clipboard.writeText(link).then(
                  () => setCopied(true),
                  () => {},
                )
              }
            >
              {t(copied ? "friends.copied" : "friends.copy")}
            </button>
            <button
              className={secondary}
              disabled={busy}
              onClick={() => void run("invite").then(() => setCopied(false))}
            >
              {t("friends.newInvite")}
            </button>
          </div>
        </div>
      )}
      {friends.name !== null && (
        <div className="flex flex-col gap-2">
          <h4 className="text-caption text-dim">{t("share.title")}</h4>
          <ShareChips
            value={sharing.all}
            encrypted={account.encrypted()}
            onPick={(all) => share({ all })}
          />
          <p className="text-caption text-dim">{t("share.hint")}</p>
          <p className="text-caption text-dim">
            {t(account.encrypted() ? "share.encryptedOn" : "share.encrypted")}
          </p>
        </div>
      )}
      {friends.name !== null && <PushSettings account={account} />}
      {(["friends", "outgoing"] as const).map((kind) => (
        <FriendRows
          key={kind}
          people={friends[kind]}
          caption={kind === "outgoing" ? t("friends.requested") : undefined}
          open={open}
          {...(kind === "friends" && {
            onOpen: ({ id }: Friend) => setOpen(open === id ? null : id),
            below: open && (
              <div className="pt-2 pb-2">
                <ShareChips
                  value={sharedWith(sharing, open)}
                  same={!sharing.friends[open]}
                  encrypted={account.encrypted()}
                  onSame={() => shareWith(open)}
                  onPick={(list) => shareWith(open, list)}
                />
              </div>
            ),
          })}
        >
          {({ id }) => (
            <button
              className="rounded-full bg-surface px-4 py-2 font-semibold text-danger disabled:opacity-50"
              disabled={busy}
              onClick={() => void run("remove", { id })}
            >
              {t("friends.remove")}
            </button>
          )}
        </FriendRows>
      ))}
    </section>
  );
}

function useUnread(signedIn: boolean, open: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!configured || !signedIn) return undefined;
    const account = configured;
    let active = true;
    const poll = () => {
      if (document.visibilityState !== "visible") return;
      account.friends(open ? "seen" : undefined).then(
        (got) => active && setCount(got.unread + got.incoming.length),
        () => {},
      );
    };
    poll();
    const timer = setInterval(poll, 120_000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [signedIn, open]);
  return signedIn ? count : 0;
}

const pushable =
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const keyBytes = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function PushSettings({ account }: { account: NonNullable<typeof configured> }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Key>();
  useEffect(() => {
    if (!pushable) return undefined;
    let active = true;
    navigator.serviceWorker
      .getRegistration("/")
      .then(async (registration) => !!(await registration?.pushManager.getSubscription()))
      .then(
        (subscribed) => active && setOn(subscribed),
        () => {},
      );
    return () => {
      active = false;
    };
  }, []);
  const toggle = async () => {
    setBusy(true);
    setFailed(undefined);
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      if (on && existing) {
        await account.push("unsubscribe", { endpoint: existing.endpoint });
        await existing.unsubscribe();
        setOn(false);
      } else if ((await Notification.requestPermission()) !== "granted") setFailed("push.denied");
      else {
        const subscription =
          existing ??
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes(await account.pushKey()),
          }));
        const { keys } = subscription.toJSON();
        await account.push("subscribe", {
          endpoint: subscription.endpoint,
          p256dh: keys?.p256dh ?? "",
          auth: keys?.auth ?? "",
          language,
        });
        setOn(true);
      }
    } catch (error) {
      setFailed(errorKey(error, { 400: "push.service" }));
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-caption text-dim">{t("push.title")}</h4>
      {pushable ? (
        <>
          <p className="text-caption text-dim">{t("push.hint")}</p>
          <button
            className={`${secondary} self-start`}
            disabled={busy}
            onClick={() => void toggle()}
          >
            {t(on ? "push.off" : "push.on")}
          </button>
        </>
      ) : (
        <p className="text-caption text-dim">{t("push.unsupported")}</p>
      )}
      {failed && <p className="text-danger">{t(failed)}</p>}
    </div>
  );
}
