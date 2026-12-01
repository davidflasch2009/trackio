import { StrictMode, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  dayOf,
  monthGrid,
  onDay,
  shiftDay,
  shiftMonth,
  waterMl,
  weekOf,
} from "@trackio/core/diary";
import { goals } from "@trackio/core/goals";
import { dayFormat, pickLanguage, translator } from "@trackio/core/i18n";
import { schemeOf, settingsId, settingsOf, type Theme } from "@trackio/core/settings";
import { accents, colors, palettes, type } from "@trackio/core/theme";
import { store } from "./store.ts";
import "./index.css";

const language = pickLanguage(navigator.languages);
const t = translator(language);
const weekday = dayFormat(language, { weekday: "long" });
const date = dayFormat(language, { day: "numeric", month: "long" });
const short = dayFormat(language, { weekday: "short" });
const monthName = dayFormat(language, { month: "long", year: "numeric" });

const root = document.documentElement;
root.lang = language;
for (const [name, [size, line]] of Object.entries(type)) {
  root.style.setProperty(`--fs-${name}`, `${size}px`);
  root.style.setProperty(`--lh-${name}`, `${line}px`);
}

const dark = matchMedia("(prefers-color-scheme: dark)");
const subscribeDark = (onChange: () => void) => {
  dark.addEventListener("change", onChange);
  return () => dark.removeEventListener("change", onChange);
};

const meals = ["breakfast", "lunch", "dinner", "snacks"] as const;
const macros = ["protein", "carbs", "fat"] as const;
const themes: Theme[] = ["auto", "light", "dark"];
const eaten = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
const glass = 250;

type Panel = { meal: (typeof meals)[number] } | "calendar" | "profile" | null;

function App() {
  const docs = useSyncExternalStore(store.subscribe, store.docs);
  const systemDark = useSyncExternalStore(subscribeDark, () => dark.matches);
  const settings = settingsOf(docs);
  const scheme = schemeOf(settings.theme, systemDark);
  const [today] = useState(() => dayOf(new Date()));
  const [day, setDay] = useState(today);
  const [panel, setPanel] = useState<Panel>(null);
  const entries = onDay(docs, day);
  const last = entries.at(-1);
  const water = waterMl(entries);

  useEffect(() => {
    for (const [name, value] of Object.entries({ ...palettes[scheme], ...colors })) {
      root.style.setProperty(`--${name}`, value);
    }
    root.style.setProperty("--accent", settings.accent);
    root.style.colorScheme = scheme;
  }, [scheme, settings.accent]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
      if (panel || event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowLeft") setDay((d) => shiftDay(d, -1));
      if (event.key === "ArrowRight") setDay((d) => shiftDay(d, 1));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [panel]);

  const close = () => setPanel(null);
  const save = (patch: { theme?: Theme; accent?: string }) =>
    void store.put({ ...settings, ...patch }, settingsId);

  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-[1.618fr_1fr] lg:grid-rows-[auto_auto_1fr] lg:bg-[linear-gradient(to_right,var(--surface)_61.8%,var(--bg)_61.8%)]">
      <button
        className="absolute top-6 right-4 grid size-10 place-items-center rounded-full bg-surface text-dim lg:top-16 lg:right-16 lg:bg-bg"
        aria-label={t("profile.title")}
        onClick={() => setPanel("profile")}
      >
        <Icon d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 19.5c1.5-3.3 4-4.5 7-4.5s5.5 1.2 7 4.5" />
      </button>

      <header className="px-4 pt-6 lg:px-16 lg:pt-16">
        <div className="flex items-baseline gap-4">
          <h1 className="text-day font-bold tracking-[-0.03em]">{weekday(day)}</h1>
          {day !== today && (
            <button className="font-semibold text-accent" onClick={() => setDay(today)}>
              {t("day.today")}
            </button>
          )}
        </div>
        <p className="mt-1 text-title text-dim">{date(day)}</p>
        <nav className="-mx-3 mt-6 flex gap-1 sm:gap-2">
          {weekOf(day).map((d) => (
            <button
              key={d}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl whitespace-nowrap py-2 text-caption ${d === day ? "bg-surface font-semibold text-ink lg:bg-bg" : "text-dim"}`}
              aria-current={d === day ? "date" : undefined}
              onClick={() => setDay(d)}
            >
              <Ring size={32} stroke={4} value={0} />
              {short(d)} {Number(d.slice(8))}
            </button>
          ))}
          <button
            className="grid flex-1 place-items-center text-dim"
            aria-label={t("day.calendar")}
            onClick={() => setPanel("calendar")}
          >
            <Icon d="M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3ZM3.5 10h17M8 3v4M16 3v4" />
          </button>
        </nav>
      </header>

      <section className="mt-12 flex flex-col items-center gap-12 px-4 lg:mt-16 lg:flex-row lg:px-16">
        <Ring size={240} stroke={16} value={eaten.kcal / goals.kcal}>
          <span className="text-hero font-bold tracking-[-0.035em]">
            {(goals.kcal - eaten.kcal).toLocaleString(language)}
          </span>
          <span className="text-dim">
            {t("kcal.left", { goal: goals.kcal.toLocaleString(language) })}
          </span>
        </Ring>
        <div className="grid w-full flex-1 grid-cols-3 gap-6 lg:grid-cols-1">
          {macros.map((m) => (
            <div key={m}>
              <div className="mb-2 flex flex-col lg:flex-row lg:items-baseline lg:justify-between">
                <span>{t(`macro.${m}`)}</span>
                <span>
                  <b className="text-title font-semibold">{eaten[m]}</b>{" "}
                  <small className="text-caption text-dim">/ {goals[m]} g</small>
                </span>
              </div>
              <Bar value={eaten[m] / goals[m]} color={`var(--${m})`} />
            </div>
          ))}
        </div>
      </section>

      <main className="mt-16 flex flex-col gap-12 px-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:px-16 lg:pt-36">
        {meals.map((meal) => (
          <section key={meal}>
            <h2 className="mb-3 flex items-center gap-3 text-heading font-semibold tracking-[-0.015em]">
              {t(`meal.${meal}`)}
              <button
                className="ml-auto grid size-8 place-items-center rounded-full bg-ink text-title text-bg"
                aria-label={t("meal.add", { meal: t(`meal.${meal}`) })}
                onClick={() => setPanel({ meal })}
              >
                +
              </button>
            </h2>
            <button
              className="w-full rounded-xl border-[1.5px] border-dashed border-line px-4 py-3 text-left text-dim"
              onClick={() => setPanel({ meal })}
            >
              {t("meal.empty")}
            </button>
          </section>
        ))}
      </main>

      <footer className="mt-16 grid gap-12 px-4 pb-16 sm:grid-cols-3 lg:mt-16 lg:px-16">
        <div>
          <h3 className="mb-1 text-dim">{t("water.title")}</h3>
          <p className="text-number font-semibold tracking-[-0.02em]">
            {(water / 1000).toLocaleString(language)}{" "}
            <span className="text-body font-normal tracking-normal text-dim">
              {t("water.of", { l: goals.waterMl / 1000 })}
            </span>
          </p>
          <div
            className="mt-3 flex h-6 gap-1"
            role="img"
            aria-label={t("water.entries", { count: entries.length })}
          >
            {Array.from({ length: goals.waterMl / glass }, (_, i) => (
              <i
                key={i}
                className={`w-3 rounded-lg ${i < water / glass ? "bg-water" : "bg-line"}`}
              />
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              className="rounded-full bg-ink px-4 py-1 font-semibold text-bg"
              onClick={() => void store.put({ day, kind: "water", ml: glass })}
            >
              {t("water.add", { ml: glass })}
            </button>
            <button
              className="rounded-full px-4 py-1 text-dim disabled:opacity-40"
              disabled={!last}
              onClick={() => last && void store.remove(last)}
            >
              {t("water.undo")}
            </button>
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-dim">{t("weight.title")}</h3>
          <p className="text-number font-semibold">
            – <span className="text-body font-normal text-dim">kg</span>
          </p>
        </div>
        <div>
          <h3 className="mb-1 text-dim">{t("week.title", { kcal: 0 })}</h3>
          <div className="relative mt-3 flex h-18 items-end gap-1">
            <span className="absolute inset-x-0 top-0 border-t-[1.5px] border-dashed border-dim opacity-45" />
            {weekOf(day).map((d) => (
              <i
                key={d}
                className={`h-1 flex-1 rounded-xs ${d === day ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
        </div>
      </footer>

      {panel === "calendar" && (
        <Sheet title={t("day.calendar")} onClose={close}>
          <Calendar
            day={day}
            today={today}
            onPick={(d) => {
              setDay(d);
              close();
            }}
          />
        </Sheet>
      )}
      {panel === "profile" && (
        <Sheet title={t("profile.title")} onClose={close}>
          <h3 className="mb-3 text-dim">{t("theme.title")}</h3>
          <div className="flex rounded-full bg-surface p-1">
            {themes.map((theme) => (
              <button
                key={theme}
                className={`flex-1 rounded-full py-2 ${settings.theme === theme ? "bg-bg font-semibold shadow-sm" : "text-dim"}`}
                aria-pressed={settings.theme === theme}
                onClick={() => save({ theme })}
              >
                {t(`theme.${theme}`)}
              </button>
            ))}
          </div>
          <h3 className="mt-8 mb-3 text-dim">{t("accent.title")}</h3>
          <div className="flex flex-wrap gap-3">
            {accents.map((accent) => (
              <button
                key={accent}
                className="size-10 rounded-full outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-ink"
                style={{ background: accent }}
                aria-label={accent}
                aria-pressed={settings.accent === accent}
                onClick={() => save({ accent })}
              />
            ))}
            <input
              type="color"
              className="size-10 cursor-pointer rounded-full [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
              aria-label={t("accent.custom")}
              value={settings.accent}
              onChange={(event) => save({ accent: event.target.value })}
            />
          </div>
        </Sheet>
      )}
      {panel && typeof panel === "object" && (
        <Sheet title={t("meal.add", { meal: t(`meal.${panel.meal}`) })} onClose={close}>
          <input
            type="search"
            autoFocus
            className="w-full rounded-xl bg-surface px-4 py-3 outline-accent"
            placeholder={t("food.search")}
          />
          <p className="mt-6 text-dim">{t("food.recent")}</p>
        </Sheet>
      )}
    </div>
  );
}

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-10 flex items-end bg-black/30 lg:items-stretch lg:justify-end"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal
        aria-label={title}
        className="max-h-[85dvh] w-full overflow-auto rounded-t-3xl bg-bg p-6 pb-12 lg:max-h-none lg:w-[38.2%] lg:rounded-none lg:p-16"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mb-6 flex items-center justify-between">
          <h2 className="text-heading font-semibold">{title}</h2>
          <button
            className="grid size-10 place-items-center rounded-full bg-surface text-dim"
            aria-label={t("close")}
            onClick={onClose}
          >
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function Calendar({
  day,
  today,
  onPick,
}: {
  day: string;
  today: string;
  onPick: (day: string) => void;
}) {
  const [month, setMonth] = useState(shiftMonth(day, 0));
  const grid = monthGrid(month);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <button aria-label={t("month.previous")} onClick={() => setMonth(shiftMonth(month, -1))}>
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <span className="font-semibold">{monthName(month)}</span>
        <button aria-label={t("month.next")} onClick={() => setMonth(shiftMonth(month, 1))}>
          <Icon d="M9 5l7 7-7 7" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {grid.slice(0, 7).map((d) => (
          <span key={d} className="text-caption text-dim">
            {short(d)}
          </span>
        ))}
        {grid.map((d) => (
          <button
            key={d}
            className={`aspect-square rounded-full ${d === day ? "bg-accent font-semibold text-white" : d.slice(0, 7) === month.slice(0, 7) ? "" : "text-dim opacity-50"} ${d === today ? "font-bold" : ""}`}
            onClick={() => onPick(d)}
          >
            {Number(d.slice(8))}
          </button>
        ))}
      </div>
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
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        {value > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${Math.min(value, 1) * c} ${c}`}
          />
        )}
      </svg>
      {children && <div className="relative flex flex-col items-center">{children}</div>}
    </div>
  );
}

const Bar = ({ value, color }: { value: number; color: string }) => (
  <div className="h-2 rounded-sm bg-line">
    <div
      className="h-full rounded-sm"
      style={{ width: `${Math.min(value, 1) * 100}%`, background: color }}
    />
  </div>
);

const Icon = ({ d }: { d: string }) => (
  <svg
    width="20"
    height="20"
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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
